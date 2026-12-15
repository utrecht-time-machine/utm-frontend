export type EnrichedMediaType = 'photo' | 'video';

export interface YearRange {
  from?: number;
  to?: number;
}

export interface EnrichedMediaRef {
  id: string;
  type: EnrichedMediaType;
}

export interface EnrichedMediaLocation {
  lat: number;
  lon: number;
  count: number;
  counts: Record<EnrichedMediaType, number>;
  previewRef: EnrichedMediaRef;
}

export interface NearbyEnrichedMedia extends EnrichedMediaRef {
  distanceMeters: number;
}

export interface EnrichedMediaSummary {
  title: string;
  year: string;
}

export interface LocalizedEnrichedMediaSummary extends EnrichedMediaSummary {
  originalTitle: string;
}

export interface EnrichedMediaLicense {
  label: string;
  url: string;
}

export interface EnrichedMediaDetails {
  description: string;
  dateEdtf: string;
  creator: string;
  license?: EnrichedMediaLicense;
  startOffset?: number;
}

export const enrichedMediaKey = ({ type, id }: EnrichedMediaRef): string => `${type}:${id}`;

export const yearRangeKey = ({ from, to }: YearRange): string => `${from ?? ''}-${to ?? ''}`;
