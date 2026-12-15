import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { formatEdtf, localeForLanguage } from '../../../../utils/date-format';
import { isSameText } from '../../../../utils/text';
import { EnrichedMediaService } from '../../data/enriched-media.service';
import {
  EnrichedMediaDetails,
  EnrichedMediaRef,
  LocalizedEnrichedMediaSummary,
} from '../../data/enriched-media.models';

const RENDER_DISTANCE = 2;
const FULL_IMAGE_DISTANCE = 1;

@Component({
  selector: 'app-enriched-media-slide',
  templateUrl: './enriched-media-slide.component.html',
  styleUrls: ['./enriched-media-slide.component.scss'],
  host: { '(scroll)': 'onScroll()', '[attr.inert]': 'active() ? null : ""' },
  standalone: false,
})
export class EnrichedMediaSlideComponent {
  readonly item = input.required<EnrichedMediaRef>();
  readonly summary = input<LocalizedEnrichedMediaSummary>();
  readonly details = input<EnrichedMediaDetails>();
  readonly loading = input(false);
  readonly distance = input(0);
  readonly scrollTop = input(0);
  readonly zoomedChange = output<boolean>();
  readonly scrolled = output<number>();

  private readonly media = inject(EnrichedMediaService);
  private readonly translate = inject(TranslateService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly thumbnailFailed = signal(false);
  readonly fullLoaded = signal(false);
  readonly fullFailed = signal(false);
  readonly videoUrl = signal<string | undefined>(undefined);
  readonly videoFailed = signal(false);

  readonly active = computed(() => this.distance() === 0);
  readonly isVideo = computed(() => this.item().type === 'video');
  readonly renderMedia = computed(() => this.distance() <= RENDER_DISTANCE);
  readonly showFull = computed(
    () => !this.isVideo() && this.distance() <= FULL_IMAGE_DISTANCE && !this.fullFailed(),
  );
  readonly thumbnailUrl = computed(() => this.media.thumbnailUrl(this.item()));
  readonly fullUrl = computed(() => this.media.fullUrl(this.item()));
  readonly permalink = computed(() => this.media.permalink(this.item()));
  readonly typeKey = computed(() => (this.isVideo() ? 'enrichedMediaVideo' : 'enrichedMediaPhoto'));
  readonly date = computed(() => {
    const edtf = this.details()?.dateEdtf;
    return edtf
      ? formatEdtf(
          edtf,
          localeForLanguage(this.translate.currentLang),
          this.translate.instant('enrichedMediaApproximatePrefix'),
        )
      : this.summary()?.year ?? '';
  });
  readonly showDescription = computed(() => {
    const description = this.details()?.description;
    return !!description && !isSameText(description, this.summary()?.originalTitle ?? '');
  });

  constructor() {
    effect(() => {
      if (!this.active()) {
        this.videoUrl.set(undefined);
      }
    });
    effect(() => {
      const scrollTop = this.scrollTop();
      if (untracked(() => !this.active()) && this.element.scrollTop !== scrollTop) {
        this.element.scrollTop = scrollTop;
      }
    });
  }

  play(): void {
    this.videoFailed.set(false);
    this.videoUrl.set(this.media.videoUrl(this.item(), this.details()?.startOffset));
  }

  onVideoError(): void {
    this.videoUrl.set(undefined);
    this.videoFailed.set(true);
  }

  onScroll(): void {
    if (this.active()) {
      this.scrolled.emit(this.element.scrollTop);
    }
  }
}
