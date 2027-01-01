import { formatDate } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { NgbDatepickerI18n, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { I18nService } from '../../../services/i18n.service';
// Traz o registro do locale pt junto.
import '../../../pipes/local-date.pipe';

/** Meses e dias do calendário no idioma do app, em vez do `LOCALE_ID` fixo do padrão do ng-bootstrap. */
@Injectable()
export class LocalDatepickerI18n extends NgbDatepickerI18n {
  private readonly i18n = inject(I18nService);

  /** `weekday` vai de 1 (segunda) a 7; 1/1/2024 foi uma segunda. */
  getWeekdayLabel(weekday: number): string {
    return this.format(new Date(2024, 0, weekday), 'EEEEE');
  }

  getMonthShortName(month: number): string {
    return this.format(new Date(2024, month - 1, 1), 'LLL');
  }

  getMonthFullName(month: number): string {
    return this.format(new Date(2024, month - 1, 1), 'LLLL');
  }

  getDayAriaLabel(date: NgbDateStruct): string {
    return this.format(new Date(date.year, date.month - 1, date.day), 'fullDate');
  }

  private format(date: Date, pattern: string): string {
    return formatDate(date, pattern, this.i18n.current === 'pt' ? 'pt' : 'en-US');
  }
}
