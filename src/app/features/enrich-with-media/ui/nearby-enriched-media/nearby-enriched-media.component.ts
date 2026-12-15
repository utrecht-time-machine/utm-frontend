import { Component, DestroyRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { Observable, combineLatest, from, of, startWith, switchMap } from 'rxjs';
import { AnalyticsService } from '../../../../services/analytics.service';
import { PlatformService } from '../../../../services/platform.service';
import { CarouselComponent } from '../../../../components/carousel/carousel.component';
import { EnrichedMediaService } from '../../data/enriched-media.service';
import { EnrichedMediaRef, enrichedMediaKey } from '../../data/enriched-media.models';
import { EnrichedMediaLightboxService } from '../enriched-media-lightbox/enriched-media-lightbox.service';

const NEARBY_RADIUS_METERS = 150;
const NEARBY_LIMIT = 100;
const CAROUSEL_LIMIT = 24;

export interface NearbyMediaCard {
  key: string;
  ref: EnrichedMediaRef;
  title: string;
  year: string;
  thumbnailUrl: string;
}

interface NearbyMedia {
  refs: EnrichedMediaRef[];
  cards: NearbyMediaCard[];
  total: number;
  hasMore: boolean;
  loading: boolean;
}

const NO_MEDIA: NearbyMedia = { refs: [], cards: [], total: 0, hasMore: false, loading: false };
const LOADING: NearbyMedia = { ...NO_MEDIA, loading: true };

@Component({
  selector: 'app-nearby-enriched-media',
  templateUrl: './nearby-enriched-media.component.html',
  styleUrls: ['./nearby-enriched-media.component.scss'],
  standalone: false,
})
export class NearbyEnrichedMediaComponent {
  readonly coords = input<{ lat: number; lng: number } | undefined>();

  private readonly media = inject(EnrichedMediaService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platform = inject(PlatformService);
  private readonly lightbox = inject(EnrichedMediaLightboxService);
  private readonly analytics = inject(AnalyticsService);
  private readonly carousel = viewChild(CarouselComponent);
  private readonly failedThumbnails = signal<ReadonlySet<string>>(new Set());

  readonly nearby = toSignal(
    toObservable(this.coords).pipe(
      switchMap(coords =>
        combineLatest([
          this.media.yearRange$,
          this.translate.onLangChange.pipe(startWith(undefined)),
        ]).pipe(switchMap(() => this.load(coords))),
      ),
    ),
    { initialValue: NO_MEDIA },
  );
  readonly countText = computed(() => `${this.nearby().total}${this.nearby().hasMore ? '+' : ''}`);

  constructor() {
    this.destroyRef.onDestroy(() => this.lightbox.close());
  }

  open(index: number): void {
    const ref = this.nearby().refs[index];
    if (ref) {
      this.analytics.enrichedMediaOpened('nearby', enrichedMediaKey(ref));
    }
    this.lightbox
      .open(this.nearby().refs, index)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(lastIndex => {
        if (lastIndex !== undefined) {
          this.carousel()?.scrollToSlide(Math.min(lastIndex, this.nearby().cards.length - 1));
        }
      });
  }

  isThumbnailFailed(key: string): boolean {
    return this.failedThumbnails().has(key);
  }

  onThumbnailError(key: string): void {
    this.failedThumbnails.update(failed => new Set(failed).add(key));
  }

  typeKey({ type }: EnrichedMediaRef): string {
    return type === 'video' ? 'enrichedMediaVideo' : 'enrichedMediaPhoto';
  }

  private load(coords: { lat: number; lng: number } | undefined): Observable<NearbyMedia> {
    if (
      !this.platform.isBrowser() ||
      !coords ||
      !Number.isFinite(coords.lat) ||
      !Number.isFinite(coords.lng)
    ) {
      return of(NO_MEDIA);
    }
    this.lightbox.close();
    return from(this.fetch(coords.lat, coords.lng)).pipe(startWith(LOADING));
  }

  private async fetch(lat: number, lng: number): Promise<NearbyMedia> {
    try {
      const nearby = await this.media.getNearby(lat, lng, NEARBY_RADIUS_METERS, NEARBY_LIMIT + 1);
      const shown = nearby.slice(0, CAROUSEL_LIMIT);
      const summaries = await this.media.getSummaries(shown).catch(error => {
        console.error('Could not load enriched media summaries', error);
        return undefined;
      });
      return {
        total: Math.min(nearby.length, NEARBY_LIMIT),
        hasMore: nearby.length > NEARBY_LIMIT,
        loading: false,
        refs: nearby.slice(0, NEARBY_LIMIT),
        cards: shown.map(ref => {
          const key = enrichedMediaKey(ref);
          return {
            key,
            ref,
            title: summaries?.get(key)?.title ?? '',
            year: summaries?.get(key)?.year ?? '',
            thumbnailUrl: this.media.thumbnailUrl(ref),
          };
        }),
      };
    } catch (error) {
      console.error('Could not load nearby enriched media', error);
      return NO_MEDIA;
    }
  }
}
