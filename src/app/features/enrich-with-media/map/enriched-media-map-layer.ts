import mapboxgl from 'mapbox-gl';
import { EnrichedMediaLocation, EnrichedMediaRef } from '../data/enriched-media.models';
import { EnrichedMediaService } from '../data/enriched-media.service';
import { EnrichedMediaDotsLayer } from './enriched-media-dots-layer';
import { EnrichedMediaPreview, MarkerFactory } from './enriched-media-preview';
import { EnrichedMediaThumbnailsLayer } from './enriched-media-thumbnails-layer';
import { EnrichedMediaThumbnailLoader, ImageLoader } from './thumbnail-loader';

export interface EnrichedMediaMapLayerOptions {
  minThumbnailZoom: number;
  beforeLayerIds: readonly string[];
  avoidLayerIds: readonly string[];
  open: (location: EnrichedMediaLocation, shown?: EnrichedMediaRef) => void;
  loadImage?: ImageLoader;
  createMarker?: MarkerFactory;
}

type FeatureEvent = mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] };

export class EnrichedMediaMapLayer {
  private readonly canHover = window.matchMedia('(hover: hover)').matches;
  private readonly loader: EnrichedMediaThumbnailLoader;
  private readonly dots: EnrichedMediaDotsLayer;
  private readonly thumbnails: EnrichedMediaThumbnailsLayer;
  private readonly preview: EnrichedMediaPreview;
  private idlePending = false;

  constructor(
    private readonly map: mapboxgl.Map,
    private readonly locations: readonly EnrichedMediaLocation[],
    media: EnrichedMediaService,
    private readonly options: EnrichedMediaMapLayerOptions,
  ) {
    this.loader = new EnrichedMediaThumbnailLoader(media, options.loadImage);
    this.preview = new EnrichedMediaPreview(
      map,
      (location, thumbnail) => this.options.open(location, thumbnail.ref),
      options.createMarker,
    );
    this.dots = new EnrichedMediaDotsLayer(map, locations, options.beforeLayerIds);
    this.thumbnails = new EnrichedMediaThumbnailsLayer(map, locations, this.loader, {
      minZoom: options.minThumbnailZoom,
      avoidLayerIds: options.avoidLayerIds,
      onLoaded: (location, thumbnail) => this.preview.show(location, thumbnail),
    });
    map.on('click', this.onMapClick);
    map.on('moveend', this.onMoveEnd);
    map.on('idle', this.onIdle);
    map.on('click', this.dots.id, this.onDotClick);
    map.on('mouseenter', this.dots.id, this.onDotEnter);
    map.on('mouseleave', this.dots.id, this.onDotLeave);
    map.on('mouseenter', this.thumbnails.id, this.onThumbnailEnter);
    map.on('mouseleave', this.thumbnails.id, this.onThumbnailLeave);
  }

  restack(): void {
    if (this.map.getLayer(this.dots.id)) {
      this.map.moveLayer(
        this.dots.id,
        this.options.beforeLayerIds.find(id => this.map.getLayer(id)),
      );
    }
    if (this.map.getLayer(this.thumbnails.id)) {
      this.map.moveLayer(this.thumbnails.id);
    }
  }

  destroy(): void {
    const map = this.map;
    map.off('click', this.onMapClick);
    map.off('moveend', this.onMoveEnd);
    map.off('idle', this.onIdle);
    map.off('click', this.dots.id, this.onDotClick);
    map.off('mouseenter', this.dots.id, this.onDotEnter);
    map.off('mouseleave', this.dots.id, this.onDotLeave);
    map.off('mouseenter', this.thumbnails.id, this.onThumbnailEnter);
    map.off('mouseleave', this.thumbnails.id, this.onThumbnailLeave);
    map.getCanvas().style.cursor = '';
    this.preview.destroy();
    this.thumbnails.destroy();
    this.dots.destroy();
  }

  private pin(location: EnrichedMediaLocation, byHover: boolean): void {
    this.preview.pin(location, byHover, this.loader.get(location));
    this.thumbnails.request(location);
  }

  private location(event: FeatureEvent): EnrichedMediaLocation | undefined {
    const index = event.features?.[0]?.properties?.['index'];
    return index === undefined ? undefined : this.locations[index];
  }

  private openShown(location: EnrichedMediaLocation): void {
    this.options.open(location, this.loader.get(location)?.ref);
  }

  private readonly onMoveEnd = () => {
    this.idlePending = true;
    this.thumbnails.render();
  };

  private readonly onIdle = () => {
    if (this.idlePending || this.thumbnails.hasAvoidedFeaturesChanged()) {
      this.idlePending = false;
      this.thumbnails.render();
    }
  };

  private readonly onMapClick = (event: mapboxgl.MapMouseEvent) => {
    const index = this.thumbnails.indexAt(event.point);
    if (index === undefined) {
      this.preview.unpin();
    } else {
      this.openShown(this.locations[index]);
    }
  };

  private readonly onDotClick = (event: FeatureEvent) => {
    if (this.thumbnails.indexAt(event.point) !== undefined) {
      return;
    }
    const avoided = this.options.avoidLayerIds.filter(id => this.map.getLayer(id));
    if (avoided.length && this.map.queryRenderedFeatures(event.point, { layers: avoided }).length) {
      return;
    }
    const location = this.location(event);
    if (!location) {
      return;
    }
    if (this.canHover) {
      this.openShown(location);
    } else {
      this.pin(location, false);
    }
  };

  private readonly onDotEnter = (event: FeatureEvent) => {
    this.map.getCanvas().style.cursor = 'pointer';
    const location = this.location(event);
    if (this.canHover && location && !this.preview.pinnedByTap) {
      this.pin(location, true);
    }
  };

  private readonly onDotLeave = () => {
    this.map.getCanvas().style.cursor = '';
    this.preview.scheduleHide();
  };

  private readonly onThumbnailEnter = (event: FeatureEvent) => {
    this.map.getCanvas().style.cursor = 'pointer';
    const location = this.location(event);
    if (!location || !this.canHover || this.preview.isPointerOver) {
      return;
    }
    if (this.preview.pinned === location) {
      this.preview.cancelHide();
    } else if (!this.preview.pinnedByTap) {
      this.pin(location, true);
    }
  };

  private readonly onThumbnailLeave = () => {
    if (!this.preview.isPointerOver) {
      this.map.getCanvas().style.cursor = '';
    }
    this.preview.scheduleHide();
  };
}
