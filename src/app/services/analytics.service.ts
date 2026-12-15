import { Injectable, inject } from '@angular/core';
import { MatomoTracker } from 'ngx-matomo-client';

export type EnrichedMediaSource = 'map' | 'nearby';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly tracker = inject(MatomoTracker);

  enrichedMediaOpened(source: EnrichedMediaSource, key: string): void {
    this.tracker.trackEvent('Enriched media', `Open lightbox (${source})`, key);
  }

  enrichedMediaViewed(key: string): void {
    this.tracker.trackEvent('Enriched media', 'View item', key);
  }

  enrichedMediaLayerToggled(visible: boolean): void {
    this.tracker.trackEvent('Enriched media', 'Toggle layer', visible ? 'on' : 'off');
  }
}
