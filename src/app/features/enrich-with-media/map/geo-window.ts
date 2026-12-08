import type mapboxgl from 'mapbox-gl';

export interface GeoWindow {
  west: number;
  east: number;
  south: number;
  north: number;
}

export const viewWindow = (map: mapboxgl.Map): GeoWindow => {
  const bounds = map.getBounds();
  return {
    west: bounds.getWest(),
    east: bounds.getEast(),
    south: bounds.getSouth(),
    north: bounds.getNorth(),
  };
};

export const padWindow = (window: GeoWindow, padding: number): GeoWindow => {
  const lon = (window.east - window.west) * padding;
  const lat = (window.north - window.south) * padding;
  return {
    west: window.west - lon,
    east: window.east + lon,
    south: window.south - lat,
    north: window.north + lat,
  };
};

export const windowContainsPoint = (window: GeoWindow, lon: number, lat: number): boolean =>
  lon >= window.west && lon <= window.east && lat >= window.south && lat <= window.north;
