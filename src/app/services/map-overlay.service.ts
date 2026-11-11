import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MapOverlayEntry, MapOverlayOption } from '../models/map-overlay-option';

@Injectable({
  providedIn: 'root',
})
export class MapOverlayService {
  readonly entries: MapOverlayEntry[] = [
    {
      type: 'heading',
      title: 'cityMaps',
    },
    {
      type: 'option',
      id: 'trajectum',
      title: 'Trajectum, Georg Braun & Frans Hogenberg',
      description: '',
      year: '1572',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-357397?page=87',
      tileUrlTemplate: 'https://allmaps.xyz/images/4c4158e0a287a07a/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'utrecht-aertsbisdom',
      title: 'Utrecht Aertsbisdom, Adam van Vianen (editie 1621)',
      description: '',
      year: '1598',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/1874-348832?page=1',
      tileUrlTemplate: 'https://allmaps.xyz/images/687a8231a4bd377a/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'traiectum-uttrecht',
      title: 'Traiectum Uttrecht, Joan Blaeu',
      description: '',
      year: '1649',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-416655?page=301',
      tileUrlTemplate: 'https://allmaps.xyz/images/c86d23ed49b72cd0/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'urbis-traiecti-ad-rhenum',
      title: 'Urbis Traiecti ad Rhenum, C. Specht (editie ca. 1740)',
      description: '',
      year: '1695',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/1874-348748?page=1',
      tileUrlTemplate: 'https://allmaps.xyz/images/001017c57b327e03/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'platte-grond-der-stad-utrecht-raven',
      title: 'Platte grond der stad Utrecht, J.W. Raven',
      description: '',
      year: '1778',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-348831?page=1',
      tileUrlTemplate: 'https://allmaps.xyz/images/af7c07320a4a41ba/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'platte-grond-van-de-stad-utrecht-wijknummers',
      title: 'Platte grond van de stad Utrecht, ter aanwijzing van de wijknummers, anoniem',
      description: '',
      year: '1868',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-376913?page=5',
      tileUrlTemplate: 'https://allmaps.xyz/images/316fdb387373ccc5/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'option',
      id: 'platte-grond-der-stad-utrecht-diehl',
      title: 'Platte grond der stad Utrecht, P.J. Diehl',
      description: '',
      year: '1907',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-372936?page=1',
      tileUrlTemplate: 'https://allmaps.xyz/images/219cca178ccc47fd/{z}/{x}/{y}@2x.png',
      center: [5.1214, 52.0907],
      zoom: 14,
    },
    {
      type: 'heading',
      title: 'provinceMaps',
    },
    {
      type: 'option',
      id: 'ultraiectum-dominium',
      title: 'Ultraiectum Dominium, Pieter van den Keere',
      description: '',
      year: '1617',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-321194?lan=en&page=120',
      tileUrlTemplate: 'https://allmaps.xyz/images/9b77f5a8cee85f60/{z}/{x}/{y}@2x.png',
      center: [5.1174103, 52.0928699],
      zoom: 9,
    },
    {
      type: 'option',
      id: 'nieuwe-kaart-van-den-lande-van-utrecht',
      title: 'Nieuwe kaart van den Lande van Utrecht, Bernard de Roij (editie 1743)',
      description: '',
      year: '1696',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/20.500.14918-249182?lan=en&page=12',
      tileUrlTemplate: 'https://allmaps.xyz/images/4c6961fa80613241/{z}/{x}/{y}@2x.png',
      center: [5.1174103, 52.0928699],
      zoom: 9,
    },
    {
      type: 'option',
      id: 'kaart-van-de-provincie-utrecht-kips',
      title: 'Kaart van de provincie Utrecht, J.H. Kips',
      description: '',
      year: '1850',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/1874-20555?page=5',
      tileUrlTemplate: 'https://allmaps.xyz/images/ca82f860dab738e5/{z}/{x}/{y}@2x.png',
      center: [5.1174103, 52.0928699],
      zoom: 9,
    },
    {
      type: 'option',
      id: 'kaart-van-de-provincie-utrecht-van-druten',
      title: 'Kaart van de provincie Utrecht, J. van Druten',
      description: '',
      year: '1882',
      source: 'UB Utrecht',
      sourceUrl: 'https://objects.library.uu.nl/reader/1874-20556?page=5',
      tileUrlTemplate: 'https://allmaps.xyz/images/206a0100889e5733/{z}/{x}/{y}@2x.png',
      center: [5.1174103, 52.0928699],
      zoom: 9,
    },
    // TODO: Replace with another map
    // {
    //   type: 'option',
    //   id: 'sleeswijks-kaart-van-utrecht',
    //   title: "Sleeswijk's kaart van Utrecht, J. Smulders",
    //   description: '',
    //   year: '1920',
    //   source: 'UB Vrije Universiteit Amsterdam',
    //   sourceUrl: 'http://imagebase.ubvu.vu.nl/getobj.php?ppn=382037863',
    //   tileUrlTemplate: 'https://allmaps.xyz/images/df7e67fbbd7abb4c/{z}/{x}/{y}@2x.png',
    //   center: [5.1174103, 52.0928699],
    //   zoom: 9,
    // },
  ];

  get options(): MapOverlayOption[] {
    return this.entries.filter(
      (entry): entry is Extract<MapOverlayEntry, { type: 'option' }> => entry.type === 'option',
    );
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
