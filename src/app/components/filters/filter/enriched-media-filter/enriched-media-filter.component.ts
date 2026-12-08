import { Component } from '@angular/core';
import { EnrichedMediaMapService } from '../../../../features/enrich-with-media/map/enriched-media-map.service';
import { FilterComponent } from '../filter.component';

@Component({
  selector: 'app-enriched-media-filter',
  templateUrl: './enriched-media-filter.component.html',
  styleUrls: ['./enriched-media-filter.component.scss'],
  standalone: false,
})
export class EnrichedMediaFilterComponent extends FilterComponent {
  constructor(public enrichedMediaMap: EnrichedMediaMapService) {
    super();
  }
}
