import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { EnrichedMediaPlaceholderComponent } from './ui/enriched-media-placeholder/enriched-media-placeholder.component';

@NgModule({
  declarations: [EnrichedMediaPlaceholderComponent],
  imports: [CommonModule, TranslateModule],
  exports: [EnrichedMediaPlaceholderComponent],
})
export class EnrichWithMediaModule {}
