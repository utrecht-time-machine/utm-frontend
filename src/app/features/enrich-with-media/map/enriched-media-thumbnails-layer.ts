import mapboxgl from 'mapbox-gl';
import { EnrichedMediaLocation } from '../data/enriched-media.models';
import { padWindow, viewWindow, windowContainsPoint } from './geo-window';
import { THUMBNAIL_PIXEL_RATIO, drawThumbnail } from './thumbnail-canvas';
import { EnrichedMediaThumbnailLoader, LoadedThumbnail } from './thumbnail-loader';
import { Box, Placeable, THUMBNAIL_GAP, placeThumbnails } from './thumbnail-placement';

export const ENRICHED_MEDIA_THUMBNAILS_LAYER_ID = 'enriched-media-thumbnails';

const MAX_REGISTERED_IMAGES = 150;
const VIEWPORT_MARGIN = 120;
const VIEWPORT_PADDING = 0.3;
const AVOID_NEAR_PADDING = 120;

interface ScreenPoint {
  x: number;
  y: number;
}

export interface EnrichedMediaThumbnailsLayerOptions {
  minZoom: number;
  avoidLayerIds: readonly string[];
  onLoaded: (location: EnrichedMediaLocation, thumbnail: LoadedThumbnail) => void;
}

export class EnrichedMediaThumbnailsLayer {
  readonly id = ENRICHED_MEDIA_THUMBNAILS_LAYER_ID;
  private readonly indexOf = new Map<EnrichedMediaLocation, number>();
  private readonly registered = new Set<number>();
  private visible: EnrichedMediaLocation[] = [];
  private previouslyVisible = new Set<EnrichedMediaLocation>();
  private signature = '';
  private avoidedCount = 0;
  private destroyed = false;

  constructor(
    private readonly map: mapboxgl.Map,
    private readonly locations: readonly EnrichedMediaLocation[],
    private readonly loader: EnrichedMediaThumbnailLoader,
    private readonly options: EnrichedMediaThumbnailsLayerOptions,
  ) {
    locations.forEach((location, index) => this.indexOf.set(location, index));
    map.addSource(this.id, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addLayer({
      id: this.id,
      type: 'symbol',
      source: this.id,
      layout: {
        'icon-image': ['get', 'image'],
        'icon-anchor': 'bottom',
        'icon-offset': [0, -THUMBNAIL_GAP],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    });
    this.render();
  }

  render(): void {
    this.previouslyVisible = new Set(this.visible);
    this.visible = this.map.getZoom() >= this.options.minZoom ? this.pickVisible() : [];
    this.visible.forEach(location => this.request(location));
    this.update();
    this.prune();
  }

  hasAvoidedFeaturesChanged(): boolean {
    return this.avoidedFeatures().length !== this.avoidedCount;
  }

  request(location: EnrichedMediaLocation): void {
    void this.loader.request(location).then(thumbnail => {
      if (this.destroyed) {
        return;
      }
      if (thumbnail) {
        this.update();
        this.options.onLoaded(location, thumbnail);
      } else {
        this.render();
      }
    });
  }

  indexAt(point: mapboxgl.PointLike): number | undefined {
    return this.map.queryRenderedFeatures(point, { layers: [this.id] })[0]?.properties?.['index'];
  }

  destroy(): void {
    this.destroyed = true;
    if (this.map.getLayer(this.id)) {
      this.map.removeLayer(this.id);
    }
    if (this.map.getSource(this.id)) {
      this.map.removeSource(this.id);
    }
    this.registered.forEach(index => this.removeImage(this.imageId(index)));
    this.registered.clear();
  }

  private imageId(index: number): string {
    return `${this.id}-${index}`;
  }

  private removeImage(id: string): void {
    if (this.map.hasImage(id)) {
      this.map.removeImage(id);
    }
  }

  private update(): void {
    const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
    for (const location of this.visible) {
      const thumbnail = this.loader.get(location);
      const index = this.indexOf.get(location);
      if (!thumbnail || index === undefined) {
        continue;
      }
      const image = this.imageId(index);
      if (!this.map.hasImage(image)) {
        this.map.addImage(image, drawThumbnail(thumbnail.image, location.count), {
          pixelRatio: THUMBNAIL_PIXEL_RATIO,
        });
        this.registered.add(index);
      }
      features.push({
        type: 'Feature',
        properties: { index, image },
        geometry: { type: 'Point', coordinates: [location.lon, location.lat] },
      });
    }

    const signature = features.map(feature => feature.properties?.['index']).join(',');
    if (signature !== this.signature) {
      this.signature = signature;
      (this.map.getSource(this.id) as mapboxgl.GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features,
      });
    }
  }

  private prune(): void {
    if (this.registered.size <= MAX_REGISTERED_IMAGES) {
      return;
    }
    const keep = new Set([...this.visible, ...this.previouslyVisible]);
    for (const index of this.registered) {
      if (!keep.has(this.locations[index])) {
        this.removeImage(this.imageId(index));
        this.registered.delete(index);
      }
    }
  }

  private pickVisible(): EnrichedMediaLocation[] {
    const avoided = this.avoidedPoints();
    return placeThumbnails(this.candidates(), box => this.hitsAvoidedLayer(box, avoided));
  }

  private *candidates(): Generator<Placeable<EnrichedMediaLocation>> {
    const { clientWidth: width, clientHeight: height } = this.map.getContainer();
    const window = padWindow(viewWindow(this.map), VIEWPORT_PADDING);
    for (const location of this.locations) {
      if (
        this.loader.hasFailed(location) ||
        !windowContainsPoint(window, location.lon, location.lat)
      ) {
        continue;
      }
      const { x, y } = this.map.project([location.lon, location.lat]);
      if (
        x >= -VIEWPORT_MARGIN &&
        y >= -VIEWPORT_MARGIN &&
        x <= width + VIEWPORT_MARGIN &&
        y <= height + VIEWPORT_MARGIN
      ) {
        yield { item: location, x, y };
      }
    }
  }

  private avoidedLayers(): string[] {
    return this.options.avoidLayerIds.filter(id => this.map.getLayer(id));
  }

  private avoidedFeatures(): mapboxgl.MapboxGeoJSONFeature[] {
    const layers = this.avoidedLayers();
    return layers.length ? this.map.queryRenderedFeatures(undefined, { layers }) : [];
  }

  // One viewport query per render; per-candidate queries only run near one of these points.
  private avoidedPoints(): ScreenPoint[] | undefined {
    const features = this.avoidedFeatures();
    this.avoidedCount = features.length;
    const points: ScreenPoint[] = [];
    for (const { geometry } of features) {
      if (geometry.type !== 'Point') {
        return undefined;
      }
      const [lon, lat] = geometry.coordinates;
      points.push(this.map.project([lon, lat]));
    }
    return points;
  }

  private hitsAvoidedLayer(box: Box, avoided: ScreenPoint[] | undefined): boolean {
    const isNear = (point: ScreenPoint) =>
      point.x > box.left - AVOID_NEAR_PADDING &&
      point.x < box.right + AVOID_NEAR_PADDING &&
      point.y > box.top - AVOID_NEAR_PADDING &&
      point.y < box.bottom + AVOID_NEAR_PADDING;
    if (avoided && !avoided.some(isNear)) {
      return false;
    }
    const layers = this.avoidedLayers();
    return (
      layers.length > 0 &&
      this.map.queryRenderedFeatures(
        [
          [box.left, box.top],
          [box.right, box.bottom],
        ],
        { layers },
      ).length > 0
    );
  }
}
