export const MAP_MARKER_LAYER_IDS = [
  'stops-marker',
  'stops-marker-labels',
  'clusters',
  'cluster-count',
  'unclustered-point',
  'unclustered-point-label',
] as const;

export const MAP_CONTENT_LAYER_IDS = ['route_line', ...MAP_MARKER_LAYER_IDS] as const;
