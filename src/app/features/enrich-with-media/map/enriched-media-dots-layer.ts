import mapboxgl from 'mapbox-gl';
import { EnrichedMediaLocation } from '../data/enriched-media.models';
import { DOTS_MIN_ZOOM } from './zoom-levels';

export const ENRICHED_MEDIA_DOTS_LAYER_ID = 'enriched-media-dots';

const RADIUS = 3;
const STROKE_WIDTH = 2;

export class EnrichedMediaDotsLayer {
  readonly id = ENRICHED_MEDIA_DOTS_LAYER_ID;

  constructor(
    private readonly map: mapboxgl.Map,
    locations: readonly EnrichedMediaLocation[],
    beforeLayerIds: readonly string[],
  ) {
    map.addSource(this.id, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: locations.map(({ lon, lat }, index) => ({
          type: 'Feature',
          properties: { index },
          geometry: { type: 'Point', coordinates: [lon, lat] },
        })),
      },
    });
    map.addLayer(
      {
        id: this.id,
        type: 'circle',
        source: this.id,
        minzoom: DOTS_MIN_ZOOM,
        paint: {
          'circle-color': '#000',
          'circle-radius': RADIUS,
          'circle-stroke-color': '#fff',
          'circle-stroke-width': STROKE_WIDTH,
        },
      },
      beforeLayerIds.find(id => map.getLayer(id)),
    );
  }

  destroy(): void {
    if (this.map.getLayer(this.id)) {
      this.map.removeLayer(this.id);
    }
    if (this.map.getSource(this.id)) {
      this.map.removeSource(this.id);
    }
  }
}
