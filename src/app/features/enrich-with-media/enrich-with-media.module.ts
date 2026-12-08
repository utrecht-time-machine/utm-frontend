import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { CarouselModule } from '../../components/carousel/carousel.module';
import { PluralKeyModule } from '../../pipes/plural-key.module';
import { EnrichedMediaPlaceholderComponent } from './ui/enriched-media-placeholder/enriched-media-placeholder.component';
import { NearbyEnrichedMediaComponent } from './ui/nearby-enriched-media/nearby-enriched-media.component';

@NgModule({
  declarations: [EnrichedMediaPlaceholderComponent, NearbyEnrichedMediaComponent],
  imports: [CommonModule, TranslateModule, CarouselModule, PluralKeyModule],
  exports: [NearbyEnrichedMediaComponent],
})
export class EnrichWithMediaModule {}
