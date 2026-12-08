import { Pipe, PipeTransform } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
  name: 'pluralKey',
  pure: false,
  standalone: false,
})
export class PluralKeyPipe implements PipeTransform {
  private rules?: { lang: string; rules: Intl.PluralRules };

  constructor(private translate: TranslateService) {}

  transform(baseKey: string, count: number): string {
    return `${baseKey}${this.select(count) === 'one' ? 'One' : 'Other'}`;
  }

  private select(count: number): Intl.LDMLPluralRule {
    const lang = this.translate.currentLang || this.translate.defaultLang || 'nl';
    if (this.rules?.lang !== lang) {
      this.rules = { lang, rules: new Intl.PluralRules(lang) };
    }
    return this.rules.rules.select(count);
  }
}
