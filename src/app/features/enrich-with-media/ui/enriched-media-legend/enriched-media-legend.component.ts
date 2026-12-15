import { Component, inject } from '@angular/core';
import { SelectedView } from '../../../../models/selected-view';
import { RoutingService } from '../../../../services/routing.service';
import { EnrichedMediaMapService } from '../../map/enriched-media-map.service';

@Component({
  selector: 'app-enriched-media-legend',
  templateUrl: './enriched-media-legend.component.html',
  styleUrls: ['./enriched-media-legend.component.scss'],
  standalone: false,
})
export class EnrichedMediaLegendComponent {
  private readonly enrichedMediaMap = inject(EnrichedMediaMapService);
  private readonly routing = inject(RoutingService);

  get isRouteView(): boolean {
    return this.routing.getSelectedView() === SelectedView.SelectedRoute;
  }

  get shown(): boolean {
    const view = this.routing.getSelectedView();
    return (
      this.enrichedMediaMap.visible() &&
      (view === SelectedView.Locations || view === SelectedView.Routes || view === SelectedView.SelectedRoute)
    );
  }
}
