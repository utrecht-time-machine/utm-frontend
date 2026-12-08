import {
  DestroyRef,
  Directive,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import {
  PinchStart,
  Point,
  Size,
  Transform,
  clampScale,
  clampTransform,
  distance,
  fitSize,
  midpoint,
  pinch,
  zoomAround,
} from './pan-zoom.math';

const IDENTITY: Transform = { scale: 1, x: 0, y: 0 };
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE_PX = 30;
const TAP_SLOP_PX = 10;
const SNAP_BACK_BELOW_SCALE = 1.02;
const WHEEL_ZOOM_SPEED = 0.01;
const ANIMATION = 'transform 200ms ease-out';

interface Tap {
  time: number;
  point: Point;
  moved: boolean;
}

// TODO: Consider replacing this with a library like https://www.npmjs.com/package/panzoom
@Directive({
  selector: '[appPanZoom]',
  standalone: false,
})
export class PanZoomDirective {
  readonly enabled = input(true, { alias: 'appPanZoom' });
  readonly zoomedChange = output<boolean>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pointers = new Map<number, Point>();
  private transform = IDENTITY;
  private pinchStart?: PinchStart;
  private tap?: Tap;
  private lastTap?: Pick<Tap, 'time' | 'point'>;
  private zoomed = false;

  constructor() {
    effect(() => {
      if (!this.enabled()) {
        this.reset(false);
      }
    });
    afterNextRender(() => this.zone.runOutsideAngular(() => this.listen()));
  }

  private listen(): void {
    const element = this.element;
    const listeners: [string, EventListener, AddEventListenerOptions?][] = [
      ['pointerdown', this.onPointerDown as EventListener],
      ['pointermove', this.onPointerMove as EventListener],
      ['pointerup', this.onPointerUp as EventListener],
      ['pointercancel', this.onPointerUp as EventListener],
      ['wheel', this.onWheel as EventListener, { passive: false }],
    ];
    element.style.touchAction = 'pan-y';
    for (const [type, listener, options] of listeners) {
      element.addEventListener(type, listener, options);
    }
    this.destroyRef.onDestroy(() => {
      for (const [type, listener] of listeners) {
        element.removeEventListener(type, listener);
      }
    });
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.enabled() || (event.pointerType === 'mouse' && event.button !== 0)) {
      return;
    }
    this.element.style.transition = '';
    this.element.setPointerCapture(event.pointerId);
    const point = this.local(event);
    this.pointers.set(event.pointerId, point);
    if (this.pointers.size === 1) {
      this.tap = { time: Date.now(), point, moved: false };
    } else {
      this.tap = undefined;
      this.startPinch();
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) {
      return;
    }
    const point = this.local(event);
    this.pointers.set(event.pointerId, point);
    if (this.tap && distance(point, this.tap.point) > TAP_SLOP_PX) {
      this.tap.moved = true;
    }

    if (this.pointers.size >= 2 && this.pinchStart) {
      const [a, b] = [...this.pointers.values()];
      this.apply(pinch(this.pinchStart, a, b));
    } else if (this.pointers.size === 1 && this.transform.scale > 1) {
      const { scale, x, y } = this.transform;
      this.apply({ scale, x: x + point.x - previous.x, y: y + point.y - previous.y });
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.pointers.delete(event.pointerId)) {
      return;
    }
    this.pinchStart = undefined;
    if (this.pointers.size > 0) {
      return;
    }

    const tap = this.tap;
    this.tap = undefined;
    if (event.type === 'pointerup' && tap && !tap.moved && Date.now() - tap.time < DOUBLE_TAP_MS) {
      this.onTap(tap.point);
    }
    if (this.transform.scale < SNAP_BACK_BELOW_SCALE) {
      this.reset(true);
    }
  };

  private readonly onWheel = (event: WheelEvent): void => {
    if (!this.enabled()) {
      return;
    }
    const { scale, x, y } = this.transform;
    if (event.ctrlKey) {
      event.preventDefault();
      const next = clampScale(scale * Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED), 1);
      this.apply(zoomAround(this.transform, this.local(event), next));
    } else if (scale > 1) {
      event.preventDefault();
      this.apply({ scale, x: x - event.deltaX, y: y - event.deltaY });
    }
  };

  private onTap(point: Point): void {
    const last = this.lastTap;
    const now = Date.now();
    if (
      last &&
      now - last.time < DOUBLE_TAP_MS &&
      distance(point, last.point) < DOUBLE_TAP_DISTANCE_PX
    ) {
      this.lastTap = undefined;
      const scale = this.transform.scale > 1 ? 1 : DOUBLE_TAP_SCALE;
      this.apply(zoomAround(this.transform, point, scale), true);
    } else {
      this.lastTap = { time: now, point };
    }
  }

  private startPinch(): void {
    const [a, b] = [...this.pointers.values()];
    this.pinchStart = {
      distance: Math.max(distance(a, b), 1),
      mid: midpoint(a, b),
      transform: this.transform,
    };
  }

  private reset(animate: boolean): void {
    if (this.transform === IDENTITY) {
      return;
    }
    this.pointers.clear();
    this.pinchStart = undefined;
    this.apply(IDENTITY, animate);
  }

  private apply(transform: Transform, animate = false): void {
    const box = { width: this.element.offsetWidth, height: this.element.offsetHeight };
    const { scale, x, y } = clampTransform(transform, box, this.contentSize(box));
    const isIdentity = scale === 1 && x === 0 && y === 0;
    this.transform = isIdentity ? IDENTITY : { scale, x, y };
    this.element.style.transition = animate ? ANIMATION : '';
    this.element.style.transform = isIdentity ? '' : `translate(${x}px, ${y}px) scale(${scale})`;
    this.setZoomed(scale > 1);
  }

  private setZoomed(zoomed: boolean): void {
    if (zoomed === this.zoomed) {
      return;
    }
    this.zoomed = zoomed;
    this.element.style.touchAction = zoomed ? 'none' : 'pan-y';
    this.zone.run(() => this.zoomedChange.emit(zoomed));
  }

  private contentSize(box: Size): Size {
    const loaded = Array.from(this.element.querySelectorAll('img')).filter(
      image => image.naturalWidth > 0,
    );
    const image = loaded.at(-1);
    return image ? fitSize(box, { width: image.naturalWidth, height: image.naturalHeight }) : box;
  }

  private local(event: MouseEvent): Point {
    const rect = this.element.parentElement?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
}
