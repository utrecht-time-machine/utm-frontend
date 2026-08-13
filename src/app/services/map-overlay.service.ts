import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MapOverlayOption } from '../models/map-overlay-option';

@Injectable({
  providedIn: 'root',
})
export class MapOverlayService {
  readonly options: MapOverlayOption[] = [
    this.buildOption({
      id: 'poc-provinciekaart-1',
      title: 'Provinciekaart Utrecht #1',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1868',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/b60adc9df1d07791',
      center: [4.4769, 51.9174],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-provinciekaart-2',
      title: 'Provinciekaart Utrecht #2',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1905',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/220483467c5db09b',
      center: [4.4784, 51.9159],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-provinciekaart-3',
      title: 'Provinciekaart Utrecht #3',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1937',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/b60adc9df1d07791',
      center: [4.4769, 51.9174],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-1',
      title: 'Stadskaart Utrecht #1',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1832',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/220483467c5db09b',
      center: [4.4784, 51.9159],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-2',
      title: 'Stadskaart Utrecht #2',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1874',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/b60adc9df1d07791',
      center: [4.4769, 51.9174],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-3',
      title: 'Stadskaart Utrecht #3',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1898',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/220483467c5db09b',
      center: [4.4784, 51.9159],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-4',
      title: 'Stadskaart Utrecht #4',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1912',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/b60adc9df1d07791',
      center: [4.4769, 51.9174],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-5',
      title: 'Stadskaart Utrecht #5',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1929',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/220483467c5db09b',
      center: [4.4784, 51.9159],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-6',
      title: 'Stadskaart Utrecht #6',
      description:
        'Ipsum qui voluptate nostrud deserunt nulla quis aute veniam aliqua nulla ad anim esse in. Eu laboris nulla commodo occaecat fugiat non aliqua occaecat irure anim consectetur deserunt voluptate.',
      year: '1951',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/b60adc9df1d07791',
      center: [4.4769, 51.9174],
      zoom: 13,
    }),
    this.buildOption({
      id: 'poc-stadskaart-7',
      title: 'Stadskaart Utrecht #7',
      description:
        'Proident adipisicing reprehenderit sint adipisicing fugiat aliquip fugiat est aute veniam. Irure nostrud commodo elit anim nulla quis velit in sint quis.',
      year: '1968',
      source: 'Het Utrechts Archief',
      annotationUrl: 'https://annotations.allmaps.org/images/220483467c5db09b',
      center: [4.4784, 51.9159],
      zoom: 13,
    }),
  ];

  private buildOption(option: {
    id: string;
    title: string;
    description: string;
    year: string;
    source: string;
    annotationUrl: string;
    center: [number, number];
    zoom: number;
  }): MapOverlayOption {
    const { annotationUrl, ...rest } = option;
    const encodedAnnotationUrl = encodeURIComponent(annotationUrl);

    return {
      ...rest,
      tileUrlTemplate: `https://allmaps.xyz/{z}/{x}/{y}.png?url=${encodedAnnotationUrl}`,
      sourceUrl: `https://viewer.allmaps.org/?url=${encodedAnnotationUrl}`,
    };
  }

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
