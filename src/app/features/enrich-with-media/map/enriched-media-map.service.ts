import { ApplicationRef, EnvironmentInjector, Injectable, signal } from '@angular/core';
import mapboxgl from 'mapbox-gl';
import { skip } from 'rxjs';
import { CITY_CENTER } from '../../../services/map-constants';
import { AnalyticsService } from '../../../services/analytics.service';
import { MAP_CONTENT_LAYER_IDS, MAP_MARKER_LAYER_IDS } from '../../../services/map-layer-ids';
import {
  EnrichedMediaLocation,
  EnrichedMediaRef,
  enrichedMediaKey,
} from '../data/enriched-media.models';
import { EnrichedMediaService } from '../data/enriched-media.service';
import { EnrichedMediaLightboxService } from '../ui/enriched-media-lightbox/enriched-media-lightbox.service';
import { EnrichedMediaLegendControl } from './enriched-media-legend.control';
import { EnrichedMediaMapLayer } from './enriched-media-map-layer';
import { DOTS_MIN_ZOOM, THUMBNAILS_MIN_ZOOM } from './zoom-levels';

@Injectable({ providedIn: 'root' })
export class EnrichedMediaMapService {
  private map?: mapboxgl.Map;
  private layer?: EnrichedMediaMapLayer;
  private legend?: EnrichedMediaLegendControl;
  readonly visible = signal(true);
  readonly loading = signal(false);
  private generation = 0;

  constructor(
    private readonly media: EnrichedMediaService,
    private readonly lightbox: EnrichedMediaLightboxService,
    private readonly environmentInjector: EnvironmentInjector,
    private readonly appRef: ApplicationRef,
    private readonly analytics: AnalyticsService,
  ) {
    this.media.yearRange$.pipe(skip(1)).subscribe(() => void this.refresh(true));
  }

  attach(map: mapboxgl.Map): void {
    this.removeLegend();
    this.map = map;
    this.legend = new EnrichedMediaLegendControl(this.environmentInjector, this.appRef);
    map.addControl(this.legend, 'bottom-right');
    void this.refresh();
  }

  detach(): void {
    this.removeLegend();
    this.map = undefined;
    void this.refresh();
  }

  restack(): void {
    this.layer?.restack();
  }

  setVisible(visible: boolean): void {
    if (visible !== this.visible()) {
      this.analytics.enrichedMediaLayerToggled(visible);
    }
    this.visible.set(visible);
    if (visible && this.map && this.map.getZoom() < DOTS_MIN_ZOOM) {
      this.map.easeTo({ center: CITY_CENTER, zoom: DOTS_MIN_ZOOM });
    }
    void this.refresh();
  }

  private removeLegend(): void {
    if (this.legend && this.map?.hasControl(this.legend)) {
      this.map.removeControl(this.legend);
    }
    this.legend = undefined;
  }

  private async refresh(keepLayerWhileLoading = false): Promise<void> {
    const generation = ++this.generation;
    const map = this.map;
    const shouldShow = map && this.visible();
    if (!shouldShow || !keepLayerWhileLoading) {
      this.layer?.destroy();
      this.layer = undefined;
    }
    this.loading.set(!!shouldShow);
    if (!shouldShow) {
      return;
    }
    const locations = await this.media.getLocations().catch(error => {
      console.error('Could not load enriched media locations', error);
      return undefined;
    });
    if (generation !== this.generation) {
      return;
    }
    this.loading.set(false);
    this.layer?.destroy();
    this.layer = undefined;
    if (locations) {
      this.layer = new EnrichedMediaMapLayer(map, locations, this.media, {
        minThumbnailZoom: THUMBNAILS_MIN_ZOOM,
        beforeLayerIds: MAP_CONTENT_LAYER_IDS,
        avoidLayerIds: MAP_MARKER_LAYER_IDS,
        open: (location, shown) => this.open(location, shown),
      });
    }
  }

  private open(location: EnrichedMediaLocation, shown?: EnrichedMediaRef): void {
    const ref = shown ?? location.previewRef;
    this.analytics.enrichedMediaOpened('map', enrichedMediaKey(ref));
    this.lightbox.open([ref], 0, this.media.getLocationItems(location));
  }
}
