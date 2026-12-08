import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PluralKeyPipe } from './plural-key.pipe';

@NgModule({
  declarations: [PluralKeyPipe],
  imports: [CommonModule],
  exports: [PluralKeyPipe],
})
export class PluralKeyModule {}
