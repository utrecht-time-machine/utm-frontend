import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  Component,
  Injector,
  OnInit,
  inject,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import EmblaCarousel, { EmblaCarouselType } from 'embla-carousel';
import { filter } from 'rxjs';
import { AnalyticsService } from '../../../../services/analytics.service';
import { EnrichedMediaService } from '../../data/enriched-media.service';
import {
  EnrichedMediaDetails,
  EnrichedMediaRef,
  LocalizedEnrichedMediaSummary,
  enrichedMediaKey,
} from '../../data/enriched-media.models';

export interface EnrichedMediaLightboxData {
  items: EnrichedMediaRef[];
  startIndex: number;
  allItems?: Promise<EnrichedMediaRef[]>;
}

interface LightboxEntry {
  ref: EnrichedMediaRef;
  key: string;
  thumbnailUrl: string;
}

const CLOSE_ANIMATION_MS = 200;

@Component({
  selector: 'app-enriched-media-lightbox',
  templateUrl: './enriched-media-lightbox.component.html',
  styleUrls: ['./enriched-media-lightbox.component.scss'],
  host: { '[class.closing]': 'closing()' },
  standalone: false,
})
export class EnrichedMediaLightboxComponent implements OnInit {
  private readonly data = inject<EnrichedMediaLightboxData>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<number>>(DialogRef);
  private readonly media = inject(EnrichedMediaService);
  private readonly analytics = inject(AnalyticsService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly thumbnailStrip = viewChild.required<ElementRef<HTMLElement>>('thumbnailStrip');
  private readonly requestedDetails = new Set<string>();
  private readonly viewedKeys = new Set<string>();
  private embla?: EmblaCarouselType;
  private thumbnailsPositioned = false;
  private destroyed = false;

  readonly entries = signal<LightboxEntry[]>(this.data.items.map(ref => this.toEntry(ref)));
  readonly selectedIndex = signal(this.data.startIndex);
  readonly summaries = signal<ReadonlyMap<string, LocalizedEnrichedMediaSummary>>(new Map());
  readonly details = signal<ReadonlyMap<string, EnrichedMediaDetails>>(new Map());
  readonly settledDetails = signal<ReadonlySet<string>>(new Set());
  readonly settledSummaries = signal<ReadonlySet<string>>(new Set());
  readonly failedThumbnails = signal<ReadonlySet<string>>(new Set());
  readonly zoomed = signal(false);
  readonly slideScrollTop = signal(0);
  readonly closing = signal(false);

  constructor() {
    this.viewedKeys.add(enrichedMediaKey(this.data.items[this.data.startIndex]));
    afterNextRender(() => this.zone.runOutsideAngular(() => this.initCarousel()));
    this.dialogRef.keydownEvents
      .pipe(
        filter(event => event.key === 'Escape'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.close());
    this.dialogRef.keydownEvents
      .pipe(takeUntilDestroyed())
      .subscribe(event => this.onKeydown(event));
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.embla?.destroy();
    });
  }

  ngOnInit(): void {
    this.loadSummaries(this.data.items);
    this.data.allItems
      ?.then(items => this.showAllItems(items))
      .catch(error => console.error('Could not load enriched media items', error));
  }

  close(): void {
    if (this.closing()) {
      return;
    }
    this.closing.set(true);
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => this.dialogRef.close(this.selectedIndex()),
      reduceMotion ? 0 : CLOSE_ANIMATION_MS,
    );
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }

  distanceTo(index: number): number {
    return Math.abs(index - this.selectedIndex());
  }

  scrollTo(index: number): void {
    this.embla?.scrollTo(index);
  }

  scrollPrev(): void {
    this.embla?.scrollPrev();
  }

  scrollNext(): void {
    this.embla?.scrollNext();
  }

  onKeydown(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).tagName === 'VIDEO') {
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.scrollNext();
    }
  }

  onThumbnailsWheel(event: WheelEvent): void {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      this.thumbnailStrip().nativeElement.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  }

  onThumbnailError(key: string): void {
    this.failedThumbnails.update(failed => new Set(failed).add(key));
  }

  private toEntry(ref: EnrichedMediaRef): LightboxEntry {
    return { ref, key: enrichedMediaKey(ref), thumbnailUrl: this.media.thumbnailUrl(ref) };
  }

  isLoading(key: string): boolean {
    return !this.settledDetails().has(key) || !this.settledSummaries().has(key);
  }

  private markSettled(target: WritableSignal<ReadonlySet<string>>, keys: string[]): void {
    target.update(settled => new Set([...settled, ...keys]));
  }

  private loadSummaries(refs: EnrichedMediaRef[]): void {
    const keys = refs.map(enrichedMediaKey);
    this.media
      .getSummaries(refs)
      .then(loaded => this.summaries.update(summaries => new Map([...summaries, ...loaded])))
      .catch(error => console.error('Could not load enriched media summaries', error))
      .finally(() => this.markSettled(this.settledSummaries, keys));
  }

  private showAllItems(items: EnrichedMediaRef[]): void {
    if (this.destroyed) {
      return;
    }
    const current = this.entries()[this.selectedIndex()];
    const refs = items.some(ref => enrichedMediaKey(ref) === current.key)
      ? items
      : [current.ref, ...items];
    const startIndex = refs.findIndex(ref => enrichedMediaKey(ref) === current.key);
    this.entries.set(refs.map(ref => this.toEntry(ref)));
    this.selectedIndex.set(startIndex);
    this.loadSummaries(refs);
    afterNextRender(
      () => {
        this.embla?.reInit({ startIndex });
        this.onSelect();
      },
      { injector: this.injector },
    );
  }

  private initCarousel(): void {
    this.embla = EmblaCarousel(this.viewport().nativeElement, {
      startIndex: this.selectedIndex(),
      containScroll: false,
      watchDrag: (_, event) =>
        !this.zoomed() && !(event.target as Element | null)?.closest('video'),
    });
    this.embla.on('select', () => this.onSelect());
    this.onSelect();
  }

  private onSelect(): void {
    const index = this.embla?.selectedScrollSnap() ?? this.selectedIndex();
    this.selectedIndex.set(index);
    this.trackView(this.entries()[index]?.key);
    this.zoomed.set(false);
    this.centerThumbnail(index);
    [index, index + 1, index - 1].forEach(neighbour => this.loadDetails(neighbour));
  }

  private trackView(key: string | undefined): void {
    if (key && !this.viewedKeys.has(key)) {
      this.viewedKeys.add(key);
      this.analytics.enrichedMediaViewed(key);
    }
  }

  private centerThumbnail(index: number): void {
    const strip = this.thumbnailStrip().nativeElement;
    const thumbnail = strip.querySelectorAll<HTMLElement>('.lightbox-thumbnail')[index];
    if (thumbnail) {
      strip.scrollTo({
        left: thumbnail.offsetLeft - (strip.clientWidth - thumbnail.offsetWidth) / 2,
        behavior: this.thumbnailsPositioned ? 'smooth' : 'auto',
      });
      this.thumbnailsPositioned = true;
    }
  }

  private loadDetails(index: number): void {
    const entry = this.entries()[index];
    if (!entry || this.requestedDetails.has(entry.key)) {
      return;
    }
    this.requestedDetails.add(entry.key);
    this.media
      .getDetails(entry.ref)
      .then(details => {
        if (details) {
          this.details.update(loaded => new Map(loaded).set(entry.key, details));
        }
      })
      .catch(error => console.error('Could not load enriched media details', error))
      .finally(() => this.markSettled(this.settledDetails, [entry.key]));
  }
}
