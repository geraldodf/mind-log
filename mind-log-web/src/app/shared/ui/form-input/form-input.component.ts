import {ChangeDetectionStrategy, ChangeDetectorRef, Component, forwardRef, inject, Input} from '@angular/core';

import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';
import {IconBtnComponent} from '../icon-btn/icon-btn.component';
import {SpinnerComponent} from '../spinner/spinner.component';
import {TranslatePipe} from '../../../pipes/translate.pipe';
import {IconComponent, IconName} from '../icon/icon.component';

@Component({
  selector: 'app-form-input',
  // O id vai para o controle interno; no host ele duplicaria o id e o <label for> apontaria para o host.
  host: {'[attr.id]': 'null'},
  imports: [IconComponent, IconBtnComponent, SpinnerComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="w-full">
      @if (label) {
        <div class="flex items-baseline justify-between">
          <label [for]="id" class="ios-label">
            {{ label }}@if (required) {
            <span class="text-danger-700 dark:text-danger-400" aria-hidden="true">&nbsp;*</span>
          }
        </label>
        <ng-content select="[labelAction]"></ng-content>
      </div>
    }
    <div class="relative">
      @if (loading) {
        <span class="absolute left-4 top-1/2 -translate-y-1/2 flex">
          <app-spinner size="sm"></app-spinner>
        </span>
      }
      @if (icon && !loading) {
        <app-icon [name]="icon" size="sm" class="absolute left-4 top-1/2 -translate-y-1/2 text-ink-subtle"></app-icon>
      }
      <input
        [id]="id"
        [type]="passwordToggle && passwordVisible ? 'text' : type"
        [placeholder]="placeholder"
        [attr.autocomplete]="autocomplete || null"
        [attr.inputmode]="inputmode || null"
        [attr.min]="min"
        [attr.max]="max"
        [attr.required]="required || null"
        [attr.aria-label]="label ? null : (ariaLabel || null)"
        [attr.aria-invalid]="invalid"
        [attr.aria-describedby]="describedBy"
        [attr.spellcheck]="autocomplete === 'off' ? 'false' : null"
        class="ios-input"
        [class.ios-input-sm]="size === 'sm'"
        [class.input-pad-icon-left]="icon || loading"
        [class.input-pad-icon-right]="clearable || passwordToggle"
        [class.is-invalid]="invalid"
        [disabled]="disabled"
        [value]="value"
        (input)="onInput($event)"
        (blur)="onBlur()"
        >
      @if (clearable && value !== '') {
        <app-icon-btn
          class="absolute right-1 top-1/2 -translate-y-1/2"
          size="sm"
          icon="xmark"
          [ariaLabel]="'common.clear' | translate"
          (click)="clear()"
        ></app-icon-btn>
      }
      @if (passwordToggle) {
        <app-icon-btn
          class="absolute right-1 top-1/2 -translate-y-1/2"
          size="sm"
          [icon]="passwordVisible ? 'eye-slash' : 'eye-outline'"
          [ariaLabel]="'ui.togglePassword' | translate"
          (click)="passwordVisible = !passwordVisible"
        ></app-icon-btn>
      }
    </div>
    @if (hint && !invalid) {
      <p [id]="id + '-hint'" class="ios-hint">{{ hint }}</p>
    }
    @if (invalid && errorMessage) {
      <p [id]="id + '-error'" class="error-message" role="alert">
        <app-icon name="circle-exclamation"></app-icon>{{ errorMessage }}
      </p>
    }
    </div>
    `,
})
export class FormInputComponent implements ControlValueAccessor {
  private static nextId = 0;

  @Input() label = '';
  /** Nome acessível quando o campo não tem rótulo visível. */
  @Input() ariaLabel = '';
  @Input() placeholder = '';
  @Input() type = 'text';
  @Input() size: 'md' | 'sm' = 'md';
  @Input() icon?: IconName;
  @Input() hint?: string;
  @Input() required = false;
  @Input() invalid = false;
  @Input() errorMessage = '';
  // Gerado quando não vem de fora: com `id` vazio o `for` do <label> não
  // apontava para nada e o rótulo não chegava ao leitor de tela.
  @Input() id = `app-input-${FormInputComponent.nextId++}`;
  @Input() autocomplete?: string;
  /** Teclado do celular (`numeric`, `email`, `search`...). */
  @Input() inputmode?: string;
  @Input() min?: number;
  @Input() max?: number;
  /** Troca o ícone à esquerda por um spinner (ex.: busca em andamento). */
  @Input() loading = false;
  /** Mostra um botão para limpar o campo quando há texto. */
  @Input() clearable = false;
  /** Com `type="password"`, mostra o botão de alternar visibilidade. */
  @Input() passwordToggle = false;

  value: string | number = '';
  disabled = false;
  passwordVisible = false;

  get describedBy(): string | null {
    if (this.invalid && this.errorMessage) return `${this.id}-error`;
    if (this.hint) return `${this.id}-hint`;
    return null;
  }

  private readonly cdr = inject(ChangeDetectorRef);

  private onChange: (value: string | number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | number | null): void {
    this.value = value ?? '';
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: string | number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }

  onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.value = raw;
    // Campo numérico entrega número (ou null quando vazio), como o NumberValueAccessor.
    this.onChange(this.type === 'number' ? (raw === '' ? null : Number(raw)) : raw);
  }

  onBlur(): void {
    this.onTouched();
  }

  clear(): void {
    this.value = '';
    this.onChange('');
  }
}
