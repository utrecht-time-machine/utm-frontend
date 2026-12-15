import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, combineLatest, debounce, defer, distinctUntilChanged, map, timer } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SparqlClient, SparqlRow } from '../../../services/sparql.client';
import { TimeService } from '../../../services/time.service';
import { UtmTranslateService } from '../../../services/utm-translate.service';
import { AsyncCache } from '../../../utils/async-cache';
import { chunk } from '../../../utils/array';
import {
  EnrichedMediaDetails,
  EnrichedMediaLocation,
  EnrichedMediaRef,
  EnrichedMediaSummary,
  EnrichedMediaType,
  LocalizedEnrichedMediaSummary,
  NearbyEnrichedMedia,
  YearRange,
  enrichedMediaKey,
  yearRangeKey,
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
const MAX_CACHED_LOCATION_SETS = 4;
const SUMMARY_BATCH_SIZE = 100;
const YEAR_RANGE_DEBOUNCE_MS = 700;
const EMPTY_SUMMARY: EnrichedMediaSummary = { title: '', year: '' };

const sparqlUrl = (type: EnrichedMediaType): string =>
  type === 'video' ? hua.filmSparqlUrl : hua.photoSparqlUrl;

@Injectable({
  providedIn: 'root',
})
export class EnrichedMediaService {
  private readonly locations = new AsyncCache<EnrichedMediaLocation[]>(MAX_CACHED_LOCATION_SETS);
  private readonly locationItems = new AsyncCache<EnrichedMediaRef[]>();
  private readonly nearby = new AsyncCache<NearbyEnrichedMedia[]>();
  private readonly summaries = new AsyncCache<EnrichedMediaSummary>();
  private readonly details = new AsyncCache<EnrichedMediaDetails | undefined>();
  private readonly translatedTitles = new AsyncCache<string>();

  readonly yearRange$: Observable<YearRange> = defer(() => {
    let first = true;
    return combineLatest([this.time.minYear, this.time.maxYear]).pipe(
      debounce(() => {
        const wait = first ? 0 : YEAR_RANGE_DEBOUNCE_MS;
        first = false;
        return timer(wait);
      }),
      map(() => this.currentYearRange()),
      distinctUntilChanged((a, b) => yearRangeKey(a) === yearRangeKey(b)),
    );
  });

  constructor(
    private sparql: SparqlClient,
    private time: TimeService,
    private translate: TranslateService,
    private utmTranslate: UtmTranslateService,
  ) {}

  getLocations(): Promise<EnrichedMediaLocation[]> {
    const years = this.currentYearRange();
    return this.locations.getOrLoad(yearRangeKey(years), async () =>
      mergeLocations(
        await this.selectPerType(TYPES, type => aggregatedLocationsQuery(type, years)),
      ),
    );
  }

  getLocationItems(
    location: EnrichedMediaLocation,
    limit = MAX_LOCATION_ITEMS,
  ): Promise<EnrichedMediaRef[]> {
    const years = this.currentYearRange();
    const key = `${location.lat},${location.lon},${limit},${yearRangeKey(years)}`;
    return this.locationItems.getOrLoad(key, async () => {
      const types = TYPES.filter(type => location.counts[type] > 0);
      const rows = await this.selectPerType(types, type =>
        locationItemsQuery(type, location.lat, location.lon, limit, years),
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
    const years = this.currentYearRange();
    const key = `${lat.toFixed(5)},${lon.toFixed(5)},${radiusMeters},${limit},${yearRangeKey(
      years,
    )}`;
    return this.nearby.getOrLoad(key, async () => {
      const rows = await this.selectPerType(TYPES, type =>
        nearbyQuery(type, lat, lon, radiusMeters, limit, years),
      );
      return TYPES.flatMap(type => toNearby(rows[type], type))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, limit);
    });
  }

  async getSummaries(
    refs: EnrichedMediaRef[],
  ): Promise<Map<string, LocalizedEnrichedMediaSummary>> {
    const missing = refs.filter(ref => !this.summaries.get(enrichedMediaKey(ref)));
    for (const type of TYPES) {
      const ofType = missing.filter(ref => ref.type === type);
      chunk(ofType, SUMMARY_BATCH_SIZE).forEach(batch => this.requestSummaries(type, batch));
    }
    const summaries = await Promise.all(
      refs.map(ref => this.summaries.get(enrichedMediaKey(ref))!),
    );
    const localized = await Promise.all(summaries.map(summary => this.localize(summary)));
    return new Map(refs.map((ref, index) => [enrichedMediaKey(ref), localized[index]]));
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

  private currentYearRange(): YearRange {
    const { minYear, maxYear, DEFAULT_MIN_YEAR, DEFAULT_MAX_YEAR } = this.time;
    const [from, to] = [Number(minYear.value), Number(maxYear.value)];
    return {
      from: from > DEFAULT_MIN_YEAR ? from : undefined,
      to: to < DEFAULT_MAX_YEAR ? to : undefined,
    };
  }

  private async localize(summary: EnrichedMediaSummary): Promise<LocalizedEnrichedMediaSummary> {
    const originalTitle = summary.title;
    const language = this.translate.currentLang;
    const title =
      !originalTitle || !language || language === 'nl'
        ? originalTitle
        : await this.translatedTitles
            .getOrLoad(`${language}:${originalTitle}`, () =>
              this.utmTranslate.translateString(originalTitle),
            )
            .catch(error => {
              console.error('Could not translate enriched media title', error);
              return originalTitle;
            });
    return { ...summary, title, originalTitle };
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
