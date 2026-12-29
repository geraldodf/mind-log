import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  HostListener,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { NgClass } from '@angular/common';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';
import {TranslatePipe} from '../../../pipes/translate.pipe';
import {IconComponent, IconName} from '../icon/icon.component';

export interface SelectOption {
  value: any;
  label: string;
  icon?: IconName;
}

@Component({
  selector: 'app-select',
  imports: [IconComponent, NgClass, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host { display: block; position: relative; }'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true,
    },
  ],
  template: `
    @if (label) {
      <label class="ios-label" [id]="labelId" [attr.for]="null">
        {{ label }}@if (required) {
        <span class="text-danger-700 dark:text-danger-400" aria-hidden="true">&nbsp;*</span>
      }
    </label>
    }
    
    <button
      #trigger
      type="button"
      class="w-full flex items-center gap-2 bg-surface-sunken border rounded-control px-4 py-3 text-base sm:text-sm
             transition-[box-shadow,border-color] duration-base ease-inout cursor-pointer text-left
             disabled:opacity-40 disabled:cursor-not-allowed"
      [ngClass]="[
        showError ? 'border-danger-400' : (open ? 'border-primary-400 ring-2 ring-primary-400/20' : 'border-hairline hover:border-hairline-strong')
      ]"
      [disabled]="disabled"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
      [attr.aria-expanded]="open"
      [attr.aria-controls]="listboxId"
      [attr.aria-labelledby]="label ? labelId : null"
      [attr.aria-label]="label ? null : ariaLabel || null"
      [attr.aria-invalid]="showError"
      [attr.aria-describedby]="describedBy"
      [attr.aria-activedescendant]="open && activeIndex >= 0 ? optionId(activeIndex) : null"
      aria-haspopup="listbox"
      >
      @if (selectedOption?.icon) {
        <app-icon [name]="selectedOption!.icon!" size="xs" class="text-ink-subtle"></app-icon>
      }
      <span class="flex-1 truncate" [ngClass]="selectedOption ? 'text-ink' : 'text-ink-subtle'">
        {{ selectedOption ? selectedOption.label : (placeholder || ('ui.selectPlaceholder' | translate)) }}
      </span>
      <app-icon name="chevron-down" size="2xs" class="text-ink-subtle transition-transform duration-base ease-inout flex-shrink-0" [class.rotate-180]="open"></app-icon>
    </button>
    
    @if (open) {
      <div
        #listbox
      class="absolute z-50 mt-1 w-full bg-surface-raised border border-hairline rounded-control shadow-lg
             max-h-64 overflow-y-auto p-1 animate-scale-in"
        role="listbox"
        [id]="listboxId"
        [attr.aria-labelledby]="label ? labelId : null"
        >
        @for (option of options; track trackOption(i, option); let i = $index) {
          <div
            role="option"
            [id]="optionId(i)"
            [attr.aria-selected]="isSelected(option)"
        class="w-full flex items-center gap-2 px-3 py-2 rounded-chip text-sm text-left cursor-pointer
               transition-colors duration-fast ease-inout"
        [ngClass]="isSelected(option)
          ? 'bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold'
          : (i === activeIndex ? 'bg-surface-sunken text-ink' : 'text-ink-muted')"
            (click)="choose(option)"
            (mouseenter)="activeIndex = i"
            >
            @if (option.icon) {
              <app-icon [name]="option.icon" size="xs"></app-icon>
            }
            <span class="flex-1 truncate">{{ option.label }}</span>
            @if (isSelected(option)) {
              <app-icon name="check" size="2xs"></app-icon>
            }
          </div>
        }
        @if (options.length === 0) {
          <p class="px-3 py-2 text-sm text-ink-subtle">
            {{ emptyLabel || ('ui.noOptions' | translate) }}
          </p>
        }
      </div>
    }
    
    @if (showError && errorMessage) {
      <p [id]="errorId" class="error-message" role="alert">
        <app-icon name="circle-exclamation"></app-icon>{{ errorMessage }}
      </p>
    }
    @if (hint && !(showError && errorMessage)) {
      <p [id]="hintId" class="ios-hint">{{ hint }}</p>
    }
    `,
})
export class SelectComponent implements ControlValueAccessor {
  private static nextId = 0;

  @Input() options: SelectOption[] = [];
  /** Vazio cai no placeholder traduzido padrão. */
  @Input() placeholder = '';
  @Input() emptyLabel = '';
  @Input() invalid = false;
  /** Rótulo próprio do campo — dispensa `<label>` solto no template da página. */
  @Input() label = '';
  @Input() required = false;
  @Input() errorMessage = '';
  @Input() hint = '';
  @Input() ariaLabel = '';
  @Output() valueChange = new EventEmitter<any>();

  @ViewChild('trigger') private triggerEl?: ElementRef<HTMLButtonElement>;
  @ViewChild('listbox') private listboxEl?: ElementRef<HTMLElement>;

  readonly uid = SelectComponent.nextId++;
  readonly labelId = `app-select-${this.uid}-label`;
  readonly listboxId = `app-select-${this.uid}-listbox`;
  readonly errorId = `app-select-${this.uid}-error`;
  readonly hintId = `app-select-${this.uid}-hint`;

  open = false;
  value: any = null;
  disabled = false;
  activeIndex = -1;

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly cdr = inject(ChangeDetectorRef);

  private typeahead = '';
  private typeaheadTimer?: ReturnType<typeof setTimeout>;

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  get selectedOption(): SelectOption | undefined {
    return this.options.find(o => this.sameValue(o.value, this.value));
  }

  get showError(): boolean {
    return this.invalid;
  }

  get describedBy(): string | null {
    if (this.showError && this.errorMessage) return this.errorId;
    if (this.hint) return this.hintId;
    return null;
  }

  optionId(index: number): string {
    return `app-select-${this.uid}-option-${index}`;
  }

  isSelected(option: SelectOption): boolean {
    return this.sameValue(option.value, this.value);
  }

  // Sem isto o `*ngFor` recria as opções a cada ciclo de detecção, porque as telas montam
  // `[options]` num getter que devolve objetos novos toda vez. O `(mouseenter)` de cada opção
  // dispara um ciclo a cada movimento do mouse sobre o painel, então o nó é destruído entre o
  // mousedown e o mouseup e o navegador nunca chega a disparar o `click` da opção.
  trackOption(_index: number, option: SelectOption): string {
    return `${option.value}|${option.label}`;
  }

  toggle(): void {
    if (this.disabled) return;
    this.open ? this.close() : this.openPanel();
  }

  choose(option: SelectOption): void {
    this.value = option.value;
    this.onChange(option.value);
    this.onTouched();
    this.valueChange.emit(option.value);
    this.close();
  }

  // Teclado de listbox: setas, Home/End, Enter/Espaço, Esc e busca por letra.
  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled) return;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open) {
          this.openPanel();
          return;
        }
        this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      case 'Home':
      case 'End': {
        if (!this.open) return;
        event.preventDefault();
        this.setActive(event.key === 'Home' ? 0 : this.options.length - 1);
        return;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (!this.open) {
          this.openPanel();
          return;
        }
        const option = this.options[this.activeIndex];
        if (option) this.choose(option);
        return;
      }
      case 'Escape': {
        if (!this.open) return;
        event.preventDefault();
        // Sem isto o app-modal, que ouve no document, fecha o diálogo junto com a lista.
        event.stopPropagation();
        this.close();
        return;
      }
      case 'Tab': {
        if (this.open) this.close(false);
        return;
      }
      default: {
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          this.onTypeahead(event.key);
        }
      }
    }
  }

  writeValue(value: any): void {
    this.value = value;
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open) return;
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.close(false);
    }
  }

  private openPanel(): void {
    this.open = true;
    const selected = this.options.findIndex(o => this.isSelected(o));
    this.activeIndex = selected >= 0 ? selected : (this.options.length ? 0 : -1);
    this.cdr.markForCheck();
    // O painel só existe depois do próximo ciclo de render.
    setTimeout(() => this.scrollActiveIntoView());
  }

  private close(restoreFocus = true): void {
    if (!this.open) return;
    this.open = false;
    this.activeIndex = -1;
    this.onTouched();
    this.cdr.markForCheck();
    if (restoreFocus) this.triggerEl?.nativeElement.focus();
  }

  private moveActive(delta: number): void {
    if (!this.options.length) return;
    const total = this.options.length;
    const next = (this.activeIndex + delta + total) % total;
    this.setActive(next);
  }

  private setActive(index: number): void {
    if (!this.options.length) return;
    this.activeIndex = Math.max(0, Math.min(index, this.options.length - 1));
    this.cdr.markForCheck();
    this.scrollActiveIntoView();
  }

  private scrollActiveIntoView(): void {
    const panel = this.listboxEl?.nativeElement;
    if (!panel || this.activeIndex < 0) return;
    const el = panel.querySelector<HTMLElement>(`#${this.optionId(this.activeIndex)}`);
    el?.scrollIntoView({block: 'nearest'});
  }

  private onTypeahead(char: string): void {
    this.typeahead += char.toLowerCase();
    clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = setTimeout(() => (this.typeahead = ''), 600);

    const match = this.options.findIndex(o => o.label.toLowerCase().startsWith(this.typeahead));
    if (match < 0) return;
    if (!this.open) this.openPanel();
    this.setActive(match);
  }

  // `null` e `undefined` são o mesmo "sem seleção" para efeito de comparação —
  // os filtros usam `undefined` e os formulários reativos usam `null`.
  private sameValue(a: any, b: any): boolean {
    if (a == null && b == null) return true;
    return a === b;
  }
}
