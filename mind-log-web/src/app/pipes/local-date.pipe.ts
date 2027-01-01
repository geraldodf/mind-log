import { formatDate, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { ChangeDetectorRef, OnDestroy, Pipe, PipeTransform, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { I18nService } from '../services/i18n.service';

registerLocaleData(localePt);

export type DateFormat = 'date' | 'dateTime' | 'dateTimeDot' | 'dayTime' | 'monthYear';

/** O formato de cada idioma vem do i18n (`format.*`); os nomes dos meses, do locale do Angular. */
export function formatLocalDate(i18n: I18nService, value: string | number | Date, format: DateFormat): string {
  return formatDate(value, i18n.t(`format.${format}`), i18n.current === 'pt' ? 'pt' : 'en-US');
}

/**
 * A data no idioma do usuário, no lugar do pipe `date`, que só conhece o `LOCALE_ID` fixo.
 * Impura e inscrita em `lang$` como o `systemName`: a data muda quando o idioma muda.
 */
@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform, OnDestroy {
  private readonly i18n = inject(I18nService);
  private readonly cd = inject(ChangeDetectorRef);
  private readonly sub: Subscription;

  constructor() {
    this.sub = this.i18n.lang$.subscribe(() => this.cd.markForCheck());
  }

  transform(value: string | number | Date | null | undefined, format: DateFormat = 'date'): string | null {
    return value ? formatLocalDate(this.i18n, value, format) : null;
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
