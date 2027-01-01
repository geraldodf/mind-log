import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { I18nService } from '../../../services/i18n.service';
import { DatePickerInputComponent } from './date-picker-input.component';

describe('DatePickerInputComponent', () => {
  let fixture: ComponentFixture<DatePickerInputComponent>;

  /** Mês e ano que o calendário aberto está mostrando. */
  const shown = () => Array.from(document.querySelectorAll<HTMLSelectElement>('.cdk-overlay-container select'))
    .map(select => Number(select.value));

  const open = () => {
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DatePickerInputComponent] });
    fixture = TestBed.createComponent(DatePickerInputComponent);
  });

  afterEach(() => fixture.destroy());

  it('opens on the month of the chosen date', fakeAsync(() => {
    fixture.componentInstance.writeValue('2019-03-15');
    fixture.detectChanges();
    open();
    expect(shown()).toEqual([3, 2019]);
    flush();
  }));

  it('writes the chosen date and the months in the language of the app', fakeAsync(() => {
    const i18n = TestBed.inject(I18nService);
    const savedLang = i18n.current;
    i18n.setLang('pt');
    fixture.componentInstance.writeValue('2019-03-15');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('15 mar. 2019');
    open();
    expect(document.querySelector('.cdk-overlay-container select')!.textContent).toContain('mar.');
    i18n.setLang(savedLang);
    flush();
  }));

  it('opens on the current month when there is no date', fakeAsync(() => {
    fixture.detectChanges();
    open();
    const today = new Date();
    expect(shown()).toEqual([today.getMonth() + 1, today.getFullYear()]);
    flush();
  }));
});
