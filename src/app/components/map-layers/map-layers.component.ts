import { Component } from '@angular/core';
import { trigger, transition, style, animate, state } from '@angular/animations';
import { MapOverlayService } from '../../services/map-overlay.service';
import { MapOverlayOptionEntry } from '../../models/map-overlay-option';

@Component({
  selector: 'app-map-layers',
  templateUrl: './map-layers.component.html',
  styleUrls: ['./map-layers.component.scss'],
  animations: [
    trigger('expandCollapse', [
      state(
        'false',
        style({
          width: 0,
          height: 0,
          opacity: 0,
          overflow: 'hidden',
          visibility: 'hidden',
          pointerEvents: 'none',
        }),
      ),
      state(
        'true',
        style({
          width: '*',
          height: '*',
          opacity: 1,
          overflow: 'hidden',
          visibility: 'visible',
          pointerEvents: 'auto',
        }),
      ),
      transition('false <=> true', [animate('400ms ease-in-out')]),
    ]),
  ],
  standalone: false,
})
export class MapLayersComponent {
  constructor(public mapOverlay: MapOverlayService) {}

  onToggleClick() {
    this.mapOverlay.toggle();
  }

  onClose($event: MouseEvent) {
    $event.stopPropagation();
    this.mapOverlay.hide();
  }

  onSelect($event: MouseEvent, option: MapOverlayOptionEntry) {
    $event.stopPropagation();
    this.mapOverlay.select(option.id);
  }

  onClearSelection($event: MouseEvent) {
    $event.stopPropagation();
    this.mapOverlay.clearSelection();
  }

  onOpacityInput($event: Event) {
    const target = $event.target as HTMLInputElement | null;
    const value = Number(target?.value);
    if (!Number.isNaN(value)) {
      this.mapOverlay.setOpacity(value);
    }
  }
}
