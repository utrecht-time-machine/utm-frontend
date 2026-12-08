import { EnrichedMediaService } from '../data/enriched-media.service';
import { EnrichedMediaLocation, EnrichedMediaRef } from '../data/enriched-media.models';

export interface LoadedThumbnail {
  ref: EnrichedMediaRef;
  image: HTMLImageElement;
}

export type ImageLoader = (url: string) => Promise<HTMLImageElement>;

const MAX_ATTEMPTS = 8;

export const loadImage: ImageLoader = url =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });

export class EnrichedMediaThumbnailLoader {
  private readonly loaded = new Map<EnrichedMediaLocation, LoadedThumbnail>();
  private readonly pending = new Map<EnrichedMediaLocation, Promise<LoadedThumbnail | undefined>>();
  private readonly failed = new Set<EnrichedMediaLocation>();

  constructor(
    private readonly media: EnrichedMediaService,
    private readonly load: ImageLoader = loadImage,
  ) {}

  get(location: EnrichedMediaLocation): LoadedThumbnail | undefined {
    return this.loaded.get(location);
  }

  hasFailed(location: EnrichedMediaLocation): boolean {
    return this.failed.has(location);
  }

  request(location: EnrichedMediaLocation): Promise<LoadedThumbnail | undefined> {
    const cached = this.loaded.get(location);
    if (cached) {
      return Promise.resolve(cached);
    }
    if (this.failed.has(location)) {
      return Promise.resolve(undefined);
    }
    let pending = this.pending.get(location);
    if (!pending) {
      pending = this.loadFirstAvailable(location).then(thumbnail => {
        this.pending.delete(location);
        if (thumbnail) {
          this.loaded.set(location, thumbnail);
        } else {
          this.failed.add(location);
        }
        return thumbnail;
      });
      this.pending.set(location, pending);
    }
    return pending;
  }

  private async loadFirstAvailable(
    location: EnrichedMediaLocation,
  ): Promise<LoadedThumbnail | undefined> {
    let candidates = [location.previewRef];
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      if (attempt === 1) {
        candidates = await this.media.getLocationItems(location).catch(() => candidates);
      }
      const ref = candidates[attempt];
      if (!ref) {
        return undefined;
      }
      try {
        return { ref, image: await this.load(this.media.thumbnailUrl(ref)) };
      } catch {
        continue;
      }
    }
    return undefined;
  }
}
