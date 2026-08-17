import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MapOverlayOption } from '../models/map-overlay-option';

@Injectable({
  providedIn: 'root',
})
export class MapOverlayService {
  readonly options: MapOverlayOption[] = [
    {
      id: 'plan-van-philippine',
      title: 'Plan van Philippine met het nieuwe project',
      description: '',
      year: '1751',
      source: 'UB Utrecht, Bijzondere Collecties',
      sourceUrl:
        'https://www.oldmapsonline.org/en/maps/249703db-7526-5e0c-9b7e-e74ad5ce255b?gid=bc927200-6326-5b6e-93d8-55e7ad9eb5ba&year=1751#position=14.7887/51.28046/3.75927',
      tileUrlTemplate:
        'https://wmts.oldmapsonline.org/maps/bc927200-6326-5b6e-93d8-55e7ad9eb5ba/2023-10-11T15:20:22.268Z/{z}/{x}/{y}.png?key=4O8GcdknuPBgjmpWUUOu',
      center: [3.75927, 51.28046],
      zoom: 16,
    },
    {
      id: 'plattegrond-rotterdam',
      title: 'Plattegrond van Rotterdam',
      description: '',
      year: '1920',
      source: 'Stadsarchief Rotterdam',
      sourceUrl: 'https://hdl.handle.net/21.12133/F2626C1B9B624E11A11196410967A03D',
      tileUrlTemplate: `https://allmaps.xyz/{z}/{x}/{y}.png?url=${encodeURIComponent(
        'https://annotations.allmaps.org/images/027f15a0b6eb4d28',
      )}`,
      center: [4.4784, 51.9159],
      zoom: 13,
    },
    {
      id: 'poc-provinciekaart-3',
      title: 'Provinciekaart Utrecht #3',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1937',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4769, 51.9174],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-1',
      title: 'Stadskaart Utrecht #1',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1832',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4784, 51.9159],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-2',
      title: 'Stadskaart Utrecht #2',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1874',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4769, 51.9174],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-3',
      title: 'Stadskaart Utrecht #3',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1898',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4784, 51.9159],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-4',
      title: 'Stadskaart Utrecht #4',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1912',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4769, 51.9174],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-5',
      title: 'Stadskaart Utrecht #5',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1929',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4784, 51.9159],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-6',
      title: 'Stadskaart Utrecht #6',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1951',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4769, 51.9174],
      zoom: 13,
    },
    {
      id: 'poc-stadskaart-7',
      title: 'Stadskaart Utrecht #7',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1968',
      source: 'Het Utrechts Archief',
      sourceUrl: 'TODO',
      tileUrlTemplate: 'TODO',
      center: [4.4784, 51.9159],
      zoom: 13,
    },
  ];

  private _isShowing = new BehaviorSubject<boolean>(false);
  isShowing = this._isShowing.asObservable();

  private _selectedId = new BehaviorSubject<string | undefined>(undefined);
  selectedId = this._selectedId.asObservable();

  private _opacity = new BehaviorSubject<number>(85);
  opacity = this._opacity.asObservable();

  show(): void {
    this._isShowing.next(true);
  }

  hide(): void {
    this._isShowing.next(false);
  }

  toggle(): void {
    this._isShowing.next(!this._isShowing.value);
  }

  get selectedOption(): MapOverlayOption | undefined {
    return this.options.find(option => option.id === this._selectedId.value);
  }

  get currentOpacity(): number {
    return this._opacity.value;
  }

  select(id: string): void {
    this._selectedId.next(this._selectedId.value === id ? undefined : id);
  }

  clearSelection(): void {
    this._selectedId.next(undefined);
  }

  setOpacity(opacity: number): void {
    this._opacity.next(Math.min(100, Math.max(0, opacity)));
  }

  isSelected(id: string): boolean {
    return this._selectedId.value === id;
  }
}
