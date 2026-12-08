import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { EnrichedMediaRef } from '../../data/enriched-media.models';
import {
  EnrichedMediaLightboxComponent,
  EnrichedMediaLightboxData,
} from './enriched-media-lightbox.component';

@Injectable({ providedIn: 'root' })
export class EnrichedMediaLightboxService {
  private readonly dialog = inject(Dialog);
  private readonly translate = inject(TranslateService);
  private ref?: DialogRef<number, EnrichedMediaLightboxComponent>;

  open(
    items: EnrichedMediaRef[],
    startIndex = 0,
    allItems?: Promise<EnrichedMediaRef[]>,
  ): Observable<number | undefined> {
    this.close();
    const ref = this.dialog.open<number, EnrichedMediaLightboxData, EnrichedMediaLightboxComponent>(
      EnrichedMediaLightboxComponent,
      {
        data: { items, startIndex, allItems },
        width: '100%',
        height: '100%',
        maxWidth: '100%',
        hasBackdrop: false,
        ariaModal: true,
        disableClose: true,
        autoFocus: '.lightbox-close',
        ariaLabel: this.translate.instant('enrichedMediaLightboxLabel'),
      },
    );
    this.ref = ref;
    ref.closed.subscribe(() => {
      if (this.ref === ref) {
        this.ref = undefined;
      }
    });
    return ref.closed;
  }

  close(): void {
    this.ref?.close();
    this.ref = undefined;
  }
}
