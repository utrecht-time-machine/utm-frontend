import { ApplicationRef, ComponentRef, EnvironmentInjector, createComponent } from '@angular/core';
import type { IControl } from 'mapbox-gl';
import { EnrichedMediaLegendComponent } from '../ui/enriched-media-legend/enriched-media-legend.component';

export class EnrichedMediaLegendControl implements IControl {
  private container: HTMLDivElement | undefined;
  private componentRef: ComponentRef<EnrichedMediaLegendComponent> | undefined;

  constructor(
    private readonly environmentInjector: EnvironmentInjector,
    private readonly appRef: ApplicationRef,
  ) {}

  onAdd(): HTMLElement {
    this.container = document.createElement('div');
    this.container.className = 'mapboxgl-ctrl';
    this.container.style.pointerEvents = 'none';
    this.container.style.marginBottom = '20px';
    this.componentRef = createComponent(EnrichedMediaLegendComponent, {
      environmentInjector: this.environmentInjector,
    });
    this.appRef.attachView(this.componentRef.hostView);
    this.container.appendChild(this.componentRef.location.nativeElement);
    this.componentRef.changeDetectorRef.detectChanges();
    return this.container;
  }

  onRemove(): void {
    if (this.componentRef) {
      this.appRef.detachView(this.componentRef.hostView);
      this.componentRef.destroy();
      this.componentRef = undefined;
    }
    this.container?.remove();
    this.container = undefined;
  }

  getDefaultPosition(): string {
    return 'bottom-right';
  }
}
