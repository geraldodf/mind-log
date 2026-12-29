import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { DatePickerInputComponent } from '../date-picker-input/date-picker-input.component';
import { SelectComponent } from '../select/select.component';
import { ModalComponent } from './modal.component';

@Component({
  imports: [ModalComponent, SelectComponent, AutocompleteComponent, DatePickerInputComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-modal [open]="true" (closed)="closed = true">
      <app-select [options]="options"></app-select>
      <app-autocomplete [options]="options"></app-autocomplete>
      <app-date-picker-input></app-date-picker-input>
    </app-modal>
  `,
})
class HostComponent {
  readonly options = [{ value: 1, label: 'One' }];
  closed = false;
}

describe('ModalComponent with something open inside', () => {
  let fixture: ComponentFixture<HostComponent>;

  const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);

  const escape = (target: Element) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    tick(200);
    fixture.detectChanges();
  };

  /** Fecha o que abriu com Esc e depois o diálogo, com um segundo Esc. */
  const expectOnlyTheInnerOneToClose = (focused: () => Element, opened: string) => {
    expect(find(opened)).not.toBeNull();
    escape(focused());
    expect(find(opened)).toBeNull();
    expect(fixture.componentInstance.closed).toBeFalse();
    escape(find('[role="dialog"]')!);
    expect(fixture.componentInstance.closed).toBeTrue();
    flush();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('closes only the select list on Esc', fakeAsync(() => {
    const trigger = find<HTMLButtonElement>('app-select button')!;
    trigger.click();
    fixture.detectChanges();
    expectOnlyTheInnerOneToClose(() => trigger, 'app-select [role="listbox"]');
  }));

  it('closes only the autocomplete list on Esc', fakeAsync(() => {
    const input = find<HTMLInputElement>('app-autocomplete input')!;
    input.value = 'One';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick(300);
    expectOnlyTheInnerOneToClose(() => input, 'app-autocomplete [role="listbox"]');
  }));

  it('opens the autocomplete list again when the field gets the focus back after Esc', fakeAsync(() => {
    const input = find<HTMLInputElement>('app-autocomplete input')!;
    input.focus();
    input.value = 'One';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick(300);
    escape(input);
    expect(find('app-autocomplete [role="listbox"]')).toBeNull();
    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(find('app-autocomplete [role="listbox"]')).not.toBeNull();
    flush();
  }));

  it('closes only the calendar on Esc', fakeAsync(() => {
    find<HTMLButtonElement>('app-date-picker-input button')!.click();
    fixture.detectChanges();
    tick();
    expectOnlyTheInnerOneToClose(() => find('.cdk-overlay-container ngb-datepicker')!,
      '.cdk-overlay-container ngb-datepicker');
  }));
});
