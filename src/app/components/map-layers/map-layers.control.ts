import { ApplicationRef, ComponentRef, EnvironmentInjector, createComponent } from '@angular/core';
import type { IControl, Map as MapboxMap } from 'mapbox-gl';
import { Subscription } from 'rxjs';
import { MapLayersComponent } from './map-layers.component';
import { RoutingService } from '../../services/routing.service';
import { SelectedView } from '../../models/selected-view';

export class MapLayersControl implements IControl {
  private container: HTMLDivElement | undefined;
  private componentRef: ComponentRef<MapLayersComponent> | undefined;
  private viewSubscription: Subscription | undefined;

  constructor(
    private environmentInjector: EnvironmentInjector,
    private appRef: ApplicationRef,
    private routing: RoutingService,
  ) {}

  onAdd(_map: MapboxMap): HTMLElement {
    this.container = document.createElement('div');
    this.container.className = 'mapboxgl-ctrl map-layers-ctrl';

    this.componentRef = createComponent(MapLayersComponent, {
      environmentInjector: this.environmentInjector,
    });
    this.appRef.attachView(this.componentRef.hostView);
    this.container.appendChild(this.componentRef.location.nativeElement);
    this.componentRef.changeDetectorRef.detectChanges();

    // this.viewSubscription = this.routing.selectedView.subscribe(view => {
    //   if (this.container) {
    //     this.container.style.display = view === SelectedView.Locations ? '' : 'none';
    //   }
    // });

    return this.container;
  }

  onRemove(): void {
    this.viewSubscription?.unsubscribe();
    this.viewSubscription = undefined;

    if (this.componentRef) {
      this.appRef.detachView(this.componentRef.hostView);
      this.componentRef.destroy();
      this.componentRef = undefined;
    }

    this.container?.parentNode?.removeChild(this.container);
    this.container = undefined;
  }

  getDefaultPosition(): string {
    return 'bottom-left';
  }
}
