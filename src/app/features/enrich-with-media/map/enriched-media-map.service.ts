import { Injectable, signal } from '@angular/core';
import mapboxgl from 'mapbox-gl';
import { MAP_CONTENT_LAYER_IDS, MAP_MARKER_LAYER_IDS } from '../../../services/map-layer-ids';
import {
  EnrichedMediaLocation,
  EnrichedMediaRef,
  enrichedMediaKey,
} from '../data/enriched-media.models';
import { EnrichedMediaService } from '../data/enriched-media.service';
import { EnrichedMediaLightboxService } from '../ui/enriched-media-lightbox/enriched-media-lightbox.service';
import { EnrichedMediaMapLayer } from './enriched-media-map-layer';
import { THUMBNAILS_MIN_ZOOM } from './zoom-levels';


@Injectable({ providedIn: 'root' })
export class EnrichedMediaMapService {
  private map?: mapboxgl.Map;
  private layer?: EnrichedMediaMapLayer;
  readonly visible = signal(true);
  private generation = 0;

  constructor(
    private readonly media: EnrichedMediaService,
    private readonly lightbox: EnrichedMediaLightboxService,
  ) {}

  attach(map: mapboxgl.Map): void {
    this.map = map;
    void this.refresh();
  }

  detach(): void {
    this.map = undefined;
    void this.refresh();
  }

  restack(): void {
    this.layer?.restack();
  }

  setVisible(visible: boolean): void {
    this.visible.set(visible);
    void this.refresh();
  }

  private async refresh(): Promise<void> {
    const generation = ++this.generation;
    this.layer?.destroy();
    this.layer = undefined;
    const map = this.map;
    if (!map || !this.visible()) {
      return;
    }
    const locations = await this.media.getLocations().catch(error => {
      console.error('Could not load enriched media locations', error);
      return undefined;
    });
    if (locations && generation === this.generation) {
      this.layer = new EnrichedMediaMapLayer(map, locations, this.media, {
        minThumbnailZoom: THUMBNAILS_MIN_ZOOM,
        beforeLayerIds: MAP_CONTENT_LAYER_IDS,
        avoidLayerIds: MAP_MARKER_LAYER_IDS,
        open: (location, shown) => void this.open(location, shown),
      });
    }
  }

  private async open(location: EnrichedMediaLocation, shown?: EnrichedMediaRef): Promise<void> {
    try {
      const items = await this.media.getLocationItems(location);
      const shownKey = shown && enrichedMediaKey(shown);
      this.lightbox.open(
        items,
        Math.max(
          0,
          items.findIndex(item => enrichedMediaKey(item) === shownKey),
        ),
      );
    } catch (error) {
      console.error('Could not load enriched media items', error);
    }
  }
}
