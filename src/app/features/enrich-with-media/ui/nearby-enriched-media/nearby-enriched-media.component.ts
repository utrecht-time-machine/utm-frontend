import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, from, of, startWith, switchMap } from 'rxjs';
import { EnrichedMediaService } from '../../data/enriched-media.service';
import { EnrichedMediaRef, enrichedMediaKey } from '../../data/enriched-media.models';

const NEARBY_RADIUS_METERS = 150;
const NEARBY_LIMIT = 100;
const CAROUSEL_LIMIT = 24;

export interface NearbyMediaCard {
  key: string;
  ref: EnrichedMediaRef;
  title: string;
  year: string;
  thumbnailUrl: string;
  permalink: string;
}

interface NearbyMedia {
  cards: NearbyMediaCard[];
  total: number;
  hasMore: boolean;
}

const NO_MEDIA: NearbyMedia = { cards: [], total: 0, hasMore: false };

@Component({
  selector: 'app-nearby-enriched-media',
  templateUrl: './nearby-enriched-media.component.html',
  styleUrls: ['./nearby-enriched-media.component.scss'],
  standalone: false,
})
export class NearbyEnrichedMediaComponent {
  readonly coords = input<{ lat: number; lng: number } | undefined>();

  private readonly media = inject(EnrichedMediaService);
  private readonly failedThumbnails = signal<ReadonlySet<string>>(new Set());

  readonly nearby = toSignal(
    toObservable(this.coords).pipe(switchMap(coords => this.load(coords))),
    { initialValue: NO_MEDIA },
  );
  readonly countText = computed(() => `${this.nearby().total}${this.nearby().hasMore ? '+' : ''}`);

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
    if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
      return of(NO_MEDIA);
    }
    return from(this.fetch(coords.lat, coords.lng)).pipe(startWith(NO_MEDIA));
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
        cards: shown.map(ref => {
          const key = enrichedMediaKey(ref);
          return {
            key,
            ref,
            title: summaries?.get(key)?.title ?? '',
            year: summaries?.get(key)?.year ?? '',
            thumbnailUrl: this.media.thumbnailUrl(ref),
            permalink: this.media.permalink(ref),
          };
        }),
      };
    } catch (error) {
      console.error('Could not load nearby enriched media', error);
      return NO_MEDIA;
    }
  }
}
