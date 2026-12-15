import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { CarouselModule } from '../../components/carousel/carousel.module';
import { PluralKeyModule } from '../../pipes/plural-key.module';
import { EnrichedMediaLightboxComponent } from './ui/enriched-media-lightbox/enriched-media-lightbox.component';
import { EnrichedMediaLegendComponent } from './ui/enriched-media-legend/enriched-media-legend.component';
import { EnrichedMediaPlaceholderComponent } from './ui/enriched-media-placeholder/enriched-media-placeholder.component';
import { EnrichedMediaSlideComponent } from './ui/enriched-media-slide/enriched-media-slide.component';
import { NearbyEnrichedMediaComponent } from './ui/nearby-enriched-media/nearby-enriched-media.component';
import { PanZoomDirective } from './ui/pan-zoom/pan-zoom.directive';

@NgModule({
  declarations: [
    EnrichedMediaLegendComponent,
    EnrichedMediaLightboxComponent,
    EnrichedMediaPlaceholderComponent,
    EnrichedMediaSlideComponent,
    NearbyEnrichedMediaComponent,
    PanZoomDirective,
  ],
  imports: [CommonModule, TranslateModule, CarouselModule, PluralKeyModule],
  exports: [EnrichedMediaPlaceholderComponent, NearbyEnrichedMediaComponent],
})
export class EnrichWithMediaModule {}
