import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { TranslateModule } from '@ngx-translate/core';
import { FilterModule } from '../filter.module';
import { EnrichedMediaFilterComponent } from './enriched-media-filter.component';

@NgModule({
  declarations: [EnrichedMediaFilterComponent],
  imports: [CommonModule, FilterModule, MatCheckboxModule, TranslateModule],
  exports: [EnrichedMediaFilterComponent],
})
export class EnrichedMediaFilterModule {}
