import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  signal,
} from '@angular/core';
import EmblaCarousel, { EmblaCarouselType, EmblaOptionsType } from 'embla-carousel';
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
import { PlatformService } from '../../services/platform.service';

const DEFAULT_OPTIONS: EmblaOptionsType = {
  align: 'start',
  slidesToScroll: 'auto',
  containScroll: 'trimSnaps',
};

@Component({
  selector: 'app-carousel',
  templateUrl: './carousel.component.html',
  styleUrls: ['./carousel.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class CarouselComponent implements AfterViewInit, OnDestroy {
  @Input() label = '';
  @Input() options: EmblaOptionsType = {};
  @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLElement>;

  readonly snaps = signal<number[]>([]);
  readonly selectedIndex = signal(0);
  readonly canScrollPrev = signal(false);
  readonly canScrollNext = signal(false);

  private embla?: EmblaCarouselType;

  constructor(private zone: NgZone, private platform: PlatformService) {}

  ngAfterViewInit(): void {
    if (!this.platform.isBrowser()) {
      return;
    }
    this.zone.runOutsideAngular(() => {
      this.embla = EmblaCarousel(
        this.viewport.nativeElement,
        { ...DEFAULT_OPTIONS, ...this.options },
        [WheelGesturesPlugin()],
      );
      this.embla.on('reInit', () => this.sync()).on('select', () => this.sync());
    });
    this.sync();
  }

  ngOnDestroy(): void {
    this.embla?.destroy();
  }

  scrollPrev(): void {
    this.embla?.scrollPrev();
  }

  scrollNext(): void {
    this.embla?.scrollNext();
  }

  scrollTo(index: number): void {
    this.embla?.scrollTo(index);
  }

  scrollToSlide(index: number): void {
    const snap = this.embla
      ?.internalEngine()
      .slideRegistry.findIndex(slides => slides.includes(index));
    if (snap !== undefined && snap >= 0) {
      this.embla?.scrollTo(snap);
    }
  }

  private sync(): void {
    const embla = this.embla;
    if (embla) {
      this.snaps.set(embla.scrollSnapList());
      this.selectedIndex.set(embla.selectedScrollSnap());
      this.canScrollPrev.set(embla.canScrollPrev());
      this.canScrollNext.set(embla.canScrollNext());
    }
  }
}
