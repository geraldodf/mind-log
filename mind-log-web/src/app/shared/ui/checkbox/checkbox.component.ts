import {ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, forwardRef, inject, Input, Output} from '@angular/core';
import { NgClass } from '@angular/common';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';
import {IconComponent} from '../icon/icon.component';

@Component({
  selector: 'app-checkbox',
  // O id vai para o controle interno; no host ele duplicaria o id e o <label for> apontaria para o host.
  host: {'[attr.id]': 'null'},
  imports: [IconComponent, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true,
    },
  ],
  template: `
    <div class="w-full">
      <label [for]="id" class="flex items-start gap-3 text-sm text-ink-muted select-none"
        [ngClass]="disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'">
        <span class="relative mt-1 flex h-5 w-5 flex-shrink-0">
          <input
            [id]="id"
            type="checkbox"
            class="peer absolute inset-0 z-10 h-5 w-5 m-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
            [checked]="checked"
            [indeterminate]="indeterminate"
            [disabled]="disabled"
            [required]="required"
            [attr.aria-invalid]="invalid"
            [attr.aria-describedby]="invalid && errorMessage ? id + '-error' : null"
            (change)="onToggle($any($event.target).checked)"
            (blur)="onTouched()"
            >
          <span
            class="flex h-5 w-5 items-center justify-center rounded-chip border text-ink-invert
                   transition-[background-color,border-color] duration-base ease-inout
                   peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500"
            [ngClass]="(checked || indeterminate)
              ? 'bg-primary-600 border-primary-600'
              : (invalid ? 'bg-surface-sunken border-danger-400' : 'bg-surface-sunken border-hairline-strong')"
            aria-hidden="true"
            >
            @if (indeterminate) {
              <app-icon name="minus" size="2xs"></app-icon>
            }
            @if (!indeterminate && checked) {
              <app-icon name="check" size="2xs"></app-icon>
            }
          </span>
        </span>
        @if (label) {
          <span>{{ label }}@if (required) {
            <span class="text-danger-700 dark:text-danger-400" aria-hidden="true">&nbsp;*</span>
          }</span>
        }
        <ng-content></ng-content>
      </label>
      @if (invalid && errorMessage) {
        <p [id]="id + '-error'" class="error-message" role="alert">
          <app-icon name="circle-exclamation"></app-icon>{{ errorMessage }}
        </p>
      }
    </div>
    `,
})
export class CheckboxComponent implements ControlValueAccessor {
  private static nextId = 0;

  @Input() id = `app-checkbox-${CheckboxComponent.nextId++}`;
  @Input() label = '';
  @Input() indeterminate = false;
  @Input() required = false;
  @Input() invalid = false;
  @Input() errorMessage = '';
  @Output() valueChange = new EventEmitter<boolean>();

  checked = false;
  disabled = false;

  private readonly cdr = inject(ChangeDetectorRef);

  private onChange: (value: boolean) => void = () => {};
  onTouched: () => void = () => {};

  onToggle(value: boolean): void {
    this.checked = value;
    this.indeterminate = false;
    this.onChange(value);
    this.onTouched();
    this.valueChange.emit(value);
  }

  writeValue(value: boolean): void {
    this.checked = !!value;
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }
}
