import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { SparqlClient, SparqlRow } from '../../../services/sparql.client';
import { AsyncCache } from '../../../utils/async-cache';
import { chunk } from '../../../utils/array';
import {
  EnrichedMediaDetails,
  EnrichedMediaLocation,
  EnrichedMediaRef,
  EnrichedMediaSummary,
  EnrichedMediaType,
  NearbyEnrichedMedia,
  enrichedMediaKey,
} from './enriched-media.models';
import {
  aggregatedLocationsQuery,
  detailsQuery,
  locationItemsQuery,
  nearbyQuery,
  summariesQuery,
} from './hua/hua.queries';
import { mergeLocations, toDetails, toNearby, toSummaries } from './hua/hua.mappers';

const hua = environment.enrichedMediaSources.hua;
const TYPES: readonly EnrichedMediaType[] = ['photo', 'video'];
const MAX_LOCATION_ITEMS = 100;
const SUMMARY_BATCH_SIZE = 100;
const EMPTY_SUMMARY: EnrichedMediaSummary = { title: '', year: '' };

const sparqlUrl = (type: EnrichedMediaType): string =>
  type === 'video' ? hua.filmSparqlUrl : hua.photoSparqlUrl;

@Injectable({
  providedIn: 'root',
})
export class EnrichedMediaService {
  private readonly locations = new AsyncCache<EnrichedMediaLocation[]>();
  private readonly locationItems = new AsyncCache<EnrichedMediaRef[]>();
  private readonly nearby = new AsyncCache<NearbyEnrichedMedia[]>();
  private readonly summaries = new AsyncCache<EnrichedMediaSummary>();
  private readonly details = new AsyncCache<EnrichedMediaDetails | undefined>();

  constructor(private sparql: SparqlClient) {}

  getLocations(): Promise<EnrichedMediaLocation[]> {
    return this.locations.getOrLoad('all', async () =>
      mergeLocations(await this.selectPerType(TYPES, type => aggregatedLocationsQuery(type))),
    );
  }

  getLocationItems(
    location: EnrichedMediaLocation,
    limit = MAX_LOCATION_ITEMS,
  ): Promise<EnrichedMediaRef[]> {
    return this.locationItems.getOrLoad(`${location.lat},${location.lon},${limit}`, async () => {
      const types = TYPES.filter(type => location.counts[type] > 0);
      const rows = await this.selectPerType(types, type =>
        locationItemsQuery(type, location.lat, location.lon, limit),
      );
      const others = types
        .flatMap(type => rows[type].map(row => ({ id: row['identifier'], type })))
        .filter(
          item => item.id && enrichedMediaKey(item) !== enrichedMediaKey(location.previewRef),
        );
      return [location.previewRef, ...others].slice(0, limit);
    });
  }

  getNearby(
    lat: number,
    lon: number,
    radiusMeters: number,
    limit: number,
  ): Promise<NearbyEnrichedMedia[]> {
    const key = `${lat.toFixed(5)},${lon.toFixed(5)},${radiusMeters},${limit}`;
    return this.nearby.getOrLoad(key, async () => {
      const rows = await this.selectPerType(TYPES, type =>
        nearbyQuery(type, lat, lon, radiusMeters, limit),
      );
      return TYPES.flatMap(type => toNearby(rows[type], type))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, limit);
    });
  }

  async getSummaries(refs: EnrichedMediaRef[]): Promise<Map<string, EnrichedMediaSummary>> {
    const missing = refs.filter(ref => !this.summaries.get(enrichedMediaKey(ref)));
    for (const type of TYPES) {
      const ofType = missing.filter(ref => ref.type === type);
      chunk(ofType, SUMMARY_BATCH_SIZE).forEach(batch => this.requestSummaries(type, batch));
    }
    const summaries = await Promise.all(
      refs.map(ref => this.summaries.get(enrichedMediaKey(ref))!),
    );
    return new Map(refs.map((ref, index) => [enrichedMediaKey(ref), summaries[index]]));
  }

  getDetails(ref: EnrichedMediaRef): Promise<EnrichedMediaDetails | undefined> {
    return this.details.getOrLoad(enrichedMediaKey(ref), async () => {
      const rows = await this.sparql.select(sparqlUrl(ref.type), detailsQuery(ref.type, ref.id));
      return toDetails(rows[0]);
    });
  }

  thumbnailUrl({ id }: EnrichedMediaRef): string {
    return hua.thumbnailBaseUrl + encodeURIComponent(id);
  }

  fullUrl({ id }: EnrichedMediaRef): string {
    return hua.downloadBaseUrl + encodeURIComponent(id);
  }

  videoUrl({ id }: EnrichedMediaRef, startOffset?: number): string {
    const url = hua.videoBaseUrl + encodeURIComponent(id);
    return startOffset ? `${url}#t=${startOffset}` : url;
  }

  permalink({ id }: EnrichedMediaRef): string {
    return hua.permalinkBaseUrl + encodeURIComponent(id);
  }

  private requestSummaries(type: EnrichedMediaType, batch: EnrichedMediaRef[]): void {
    const loaded = this.sparql
      .select(
        sparqlUrl(type),
        summariesQuery(
          type,
          batch.map(ref => ref.id),
        ),
      )
      .then(toSummaries);
    for (const ref of batch) {
      this.summaries.getOrLoad(
        enrichedMediaKey(ref),
        async () => (await loaded).get(ref.id) ?? EMPTY_SUMMARY,
      );
    }
  }

  private async selectPerType(
    types: readonly EnrichedMediaType[],
    buildQuery: (type: EnrichedMediaType) => string,
  ): Promise<Record<EnrichedMediaType, SparqlRow[]>> {
    const results = await Promise.allSettled(
      types.map(type => this.sparql.select(sparqlUrl(type), buildQuery(type))),
    );
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failure && results.every(result => result.status === 'rejected')) {
      throw failure.reason;
    }

    const rows: Record<EnrichedMediaType, SparqlRow[]> = { photo: [], video: [] };
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        rows[types[index]] = result.value;
      } else {
        console.error(`Could not load enriched media (${types[index]})`, result.reason);
      }
    });
    return rows;
  }
}
