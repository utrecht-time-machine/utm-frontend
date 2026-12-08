import {
  EnrichedMediaDetails,
  EnrichedMediaLocation,
  EnrichedMediaSummary,
  EnrichedMediaType,
  NearbyEnrichedMedia,
} from '../enriched-media.models';
import { SparqlRow } from '../../../../services/sparql.client';
import { formatYearRange } from '../../../../utils/date-format';
import { toLicense } from '../enriched-media.format';

const PARAGRAPH_BREAK = /(<ZR>\s*)+/g;

const cleanTitle = (title: string): string => title.replace(/<ZR>/g, ' ').trim();

const cleanDescription = (description: string): string =>
  description
    .replace(PARAGRAPH_BREAK, '\n\n')
    .replace(/<[^>]+>/g, '')
    .trim();

export const mergeLocations = (
  rowsByType: Record<EnrichedMediaType, readonly SparqlRow[]>,
): EnrichedMediaLocation[] => {
  const byCoordinate = new Map<string, EnrichedMediaLocation>();
  for (const type of ['photo', 'video'] as const) {
    for (const row of rowsByType[type]) {
      const [lat, lon, count] = [Number(row['lat']), Number(row['lon']), Number(row['count'])];
      const id = row['previewId'];
      if (!id || !Number.isFinite(lat) || !Number.isFinite(lon) || !(count > 0)) {
        continue;
      }
      const key = `${lat},${lon}`;
      const location = byCoordinate.get(key) ?? {
        lat,
        lon,
        count: 0,
        counts: { photo: 0, video: 0 },
        previewRef: { id, type },
      };
      location.count += count;
      location.counts[type] += count;
      byCoordinate.set(key, location);
    }
  }
  return [...byCoordinate.values()].sort((a, b) => b.count - a.count);
};

export const toNearby = (
  rows: readonly SparqlRow[],
  type: EnrichedMediaType,
): NearbyEnrichedMedia[] =>
  rows
    .filter(row => row['identifier'] && Number.isFinite(Number(row['squaredDistance'])))
    .map(row => ({
      id: row['identifier'],
      type,
      distanceMeters: Math.sqrt(Number(row['squaredDistance'])),
    }));

export const toSummaries = (rows: readonly SparqlRow[]): Map<string, EnrichedMediaSummary> => {
  const summaries = new Map<string, EnrichedMediaSummary>();
  for (const row of rows) {
    const id = row['identifier'];
    if (id && !summaries.has(id)) {
      summaries.set(id, {
        title: cleanTitle(row['title'] ?? ''),
        year: formatYearRange(row['yearEarliest'], row['yearLatest'] ?? row['yearEarliest']),
      });
    }
  }
  return summaries;
};

export const toDetails = (row: SparqlRow | undefined): EnrichedMediaDetails | undefined =>
  row && {
    description: cleanDescription(row['description'] ?? ''),
    dateEdtf: row['dateCreated'] ?? '',
    creator: row['creator'] ?? '',
    license: toLicense(row['rights'], row['license']),
    startOffset: Number(row['startOffset']) || undefined,
  };
