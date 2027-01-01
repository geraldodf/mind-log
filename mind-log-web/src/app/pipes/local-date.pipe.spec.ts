import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService } from '../services/i18n.service';
import { LocalDatePipe } from './local-date.pipe';

@Component({
  imports: [LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `{{ '2026-12-31' | localDate }}`,
})
class HostComponent {}

describe('LocalDatePipe', () => {
  let savedLang: string | null;

  beforeEach(() => savedLang = localStorage.getItem('lang'));

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('writes the date in the language of the app and follows the switch, page language included', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLang('pt');
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('31 dez. 2026');
    expect(document.documentElement.lang).toBe('pt-BR');

    i18n.setLang('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Dec 31, 2026');
    expect(document.documentElement.lang).toBe('en');
  });
});
