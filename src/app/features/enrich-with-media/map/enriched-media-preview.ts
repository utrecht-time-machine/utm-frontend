import mapboxgl from 'mapbox-gl';
import { EnrichedMediaLocation } from '../data/enriched-media.models';
import { LoadedThumbnail } from './thumbnail-loader';
import { THUMBNAIL_GAP, THUMBNAIL_HEIGHT, THUMBNAIL_WIDTH } from './thumbnail-placement';

export interface PreviewMarker {
  getElement(): HTMLElement;
  remove(): unknown;
}

export type MarkerFactory = (
  map: mapboxgl.Map,
  element: HTMLElement,
  lngLat: [number, number],
) => PreviewMarker;

export const createMapboxMarker: MarkerFactory = (map, element, lngLat) =>
  new mapboxgl.Marker({ element, anchor: 'center' }).setLngLat(lngLat).addTo(map);

const PREVIEW_WIDTH = 180;
const PREVIEW_HEIGHT = 135;
const ANIMATION_MS = 160;
const HIDE_DELAY_MS = 80;

export class EnrichedMediaPreview {
  private location?: EnrichedMediaLocation;
  private byHover = false;
  private shown?: EnrichedMediaLocation;
  private marker?: PreviewMarker;
  private overPreview = false;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private removeTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly map: mapboxgl.Map,
    private readonly onOpen: (location: EnrichedMediaLocation, thumbnail: LoadedThumbnail) => void,
    private readonly createMarker: MarkerFactory = createMapboxMarker,
  ) {}

  get pinned(): EnrichedMediaLocation | undefined {
    return this.location;
  }

  get pinnedByTap(): boolean {
    return !!this.location && !this.byHover;
  }

  get isPointerOver(): boolean {
    return this.overPreview;
  }

  pin(location: EnrichedMediaLocation, byHover: boolean, thumbnail?: LoadedThumbnail): void {
    this.cancelHide();
    this.location = location;
    this.byHover = byHover;
    if (thumbnail) {
      this.show(location, thumbnail);
    }
  }

  show(location: EnrichedMediaLocation, thumbnail: LoadedThumbnail): void {
    if (this.location !== location) {
      return;
    }
    if (this.marker && this.shown === location) {
      clearTimeout(this.removeTimer);
      this.size(this.thumbnailElement(), true);
      return;
    }
    this.removeMarker();
    this.shown = location;
    const element = this.createElement(location, thumbnail);
    this.marker = this.createMarker(this.map, element, [location.lon, location.lat]);
    const thumbnailElement = this.thumbnailElement();
    this.size(thumbnailElement, false);
    thumbnailElement.getBoundingClientRect();
    this.size(thumbnailElement, true);
  }

  unpin(): void {
    this.cancelHide();
    if (!this.location) {
      return;
    }
    this.location = undefined;
    if (this.marker) {
      this.size(this.thumbnailElement(), false);
      this.removeTimer = setTimeout(() => {
        if (!this.location) {
          this.removeMarker();
        }
      }, ANIMATION_MS);
    }
  }

  scheduleHide(): void {
    if (!this.byHover) {
      return;
    }
    this.cancelHide();
    this.hideTimer = setTimeout(() => {
      if (!this.overPreview) {
        this.unpin();
      }
    }, HIDE_DELAY_MS);
  }

  cancelHide(): void {
    clearTimeout(this.hideTimer);
  }

  destroy(): void {
    this.cancelHide();
    this.location = undefined;
    this.removeMarker();
  }

  private thumbnailElement(): HTMLElement {
    return this.marker?.getElement().firstElementChild as HTMLElement;
  }

  private removeMarker(): void {
    clearTimeout(this.removeTimer);
    this.marker?.remove();
    this.marker = undefined;
    this.shown = undefined;
    this.overPreview = false;
  }

  private size(element: HTMLElement, large: boolean): void {
    const [width, height] = large
      ? [PREVIEW_WIDTH, PREVIEW_HEIGHT]
      : [THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT];
    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
    element.style.left = `${-width / 2}px`;
    element.style.top = `${-height - THUMBNAIL_GAP}px`;
  }

  private createElement(location: EnrichedMediaLocation, thumbnail: LoadedThumbnail): HTMLElement {
    const root = document.createElement('div');
    root.className = 'enriched-media-preview';

    const element = document.createElement('div');
    element.className = 'enriched-media-preview-thumbnail';
    const image = thumbnail.image.cloneNode() as HTMLImageElement;
    image.className = 'enriched-media-preview-image';
    image.draggable = false;
    element.append(image);
    if (location.count > 1) {
      const badge = document.createElement('div');
      badge.className = 'enriched-media-preview-badge';
      badge.textContent = `${location.count}`;
      element.append(badge);
    }

    root.addEventListener('mouseenter', () => {
      this.overPreview = true;
      this.cancelHide();
    });
    root.addEventListener('mouseleave', () => {
      this.overPreview = false;
      this.scheduleHide();
    });
    root.addEventListener('click', event => {
      event.stopPropagation();
      this.onOpen(location, thumbnail);
    });
    root.append(element);
    return root;
  }
}
