import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatSliderModule } from '@angular/material/slider';
import { TranslateModule } from '@ngx-translate/core';
import { MapLayersComponent } from './map-layers.component';

@NgModule({
  declarations: [MapLayersComponent],
  imports: [CommonModule, MatSliderModule, TranslateModule],
  exports: [MapLayersComponent],
})
export class MapLayersModule {}
