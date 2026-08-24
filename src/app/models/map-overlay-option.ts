export interface MapOverlayOption {
  id: string;
  title: string;
  description: string;
  year: string;
  source: string;
  sourceUrl: string;
  tileUrlTemplate: string;
  center: [number, number];
  zoom: number;
}

export interface MapOverlayHeading {
  type: 'heading';
  title: string;
}

export interface MapOverlayOptionEntry extends MapOverlayOption {
  type: 'option';
}

export type MapOverlayEntry = MapOverlayHeading | MapOverlayOptionEntry;
