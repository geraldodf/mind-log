import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  HostListener,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { IconComponent, IconName } from '../icon/icon.component';
import { SpinnerComponent } from '../spinner/spinner.component';
import { IconBtnComponent } from '../icon-btn/icon-btn.component';

export interface AutocompleteOption {
  value: any;
  label: string;
  /** Segunda linha da opção: ano, tipo, o que distingue dois nomes iguais. */
  sublabel?: string;
  icon?: IconName;
}

/**
 * Campo de texto que busca enquanto se digita e devolve uma opção escolhida. Quem busca é a tela:
 * o componente só emite `termChange` (com espera) e desenha o que vier em `options`.
 *
 * Escrito de novo seguindo o `app-select` depois que o antigo `app-autocomplete-input` foi removido
 * em 2026-11-05: mesmo teclado (setas, Home/End, Enter, Esc), mesmo `role="listbox"` com
 * `aria-activedescendant`, e `track` por chave estável nas opções.
 */
@Component({
  selector: 'app-autocomplete',
  host: { '[attr.id]': 'null' },
  imports: [IconComponent, IconBtnComponent, SpinnerComponent, NgClass, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host { display: block; position: relative; }'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AutocompleteComponent),
      multi: true,
    },
  ],
  template: `
    @if (label) {
      <label [for]="inputId" class="ios-label">
        {{ label }}@if (required || requiredMark) {
          <span class="text-danger-700 dark:text-danger-400" aria-hidden="true">&nbsp;*</span>
        }
      </label>
    }

    <div class="relative">
      @if (loading) {
        <span class="absolute left-4 top-1/2 -translate-y-1/2 flex">
          <app-spinner size="sm"></app-spinner>
        </span>
      }
      @if (!loading) {
        <app-icon name="magnifying-glass" size="sm"
                  class="absolute left-4 top-1/2 -translate-y-1/2 text-ink-subtle"></app-icon>
      }
      <input
        #field
        [id]="inputId"
        type="text"
        role="combobox"
        class="ios-input input-pad-icon-left input-pad-icon-right"
        [class.is-invalid]="invalid"
        [placeholder]="placeholder"
        [disabled]="disabled"
        [value]="text"
        autocomplete="off"
        spellcheck="false"
        [attr.aria-label]="label ? null : (ariaLabel || null)"
        [attr.aria-expanded]="open"
        [attr.aria-controls]="listboxId"
        [attr.aria-invalid]="invalid"
        [attr.aria-describedby]="describedBy"
        [attr.aria-activedescendant]="open && activeIndex >= 0 ? optionId(activeIndex) : null"
        aria-haspopup="listbox"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
      >
      @if (text !== '' && !disabled) {
        <app-icon-btn
          class="absolute right-1 top-1/2 -translate-y-1/2"
          size="sm"
          icon="xmark"
          [ariaLabel]="'common.clear' | translate"
          (click)="clear()"
        ></app-icon-btn>
      }
    </div>

    @if (open) {
      <div
        #listbox
        class="absolute z-50 mt-1 w-full bg-surface-raised border border-hairline rounded-control shadow-lg
               max-h-64 overflow-y-auto p-1 animate-scale-in"
        role="listbox"
        [id]="listboxId"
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
            <span class="flex-1 min-w-0">
              <span class="block truncate">{{ option.label }}</span>
              @if (option.sublabel) {
                <span class="block truncate text-xs text-ink-subtle">{{ option.sublabel }}</span>
              }
            </span>
          </div>
        }

        @if (createLabel && canCreate) {
          <div
            role="option"
            [id]="optionId(options.length)"
            [attr.aria-selected]="false"
            class="w-full flex items-center gap-2 px-3 py-2 rounded-chip text-sm text-left cursor-pointer
                   transition-colors duration-fast ease-inout text-link"
            [ngClass]="activeIndex === options.length ? 'bg-surface-sunken' : ''"
            (click)="emitCreate()"
            (mouseenter)="activeIndex = options.length"
          >
            <app-icon name="plus" size="xs"></app-icon>
            <span class="flex-1 truncate">{{ createLabel }}</span>
          </div>
        }

        @if (options.length === 0 && !canCreate) {
          <p class="px-3 py-2 text-sm text-ink-subtle">
            {{ loading ? ('ui.searching' | translate) : (emptyLabel || ('ui.noOptions' | translate)) }}
          </p>
        }
      </div>
    }

    @if (invalid && errorMessage) {
      <p [id]="errorId" class="error-message" role="alert">
        <app-icon name="circle-exclamation"></app-icon>{{ errorMessage }}
      </p>
    }
    @if (hint && !(invalid && errorMessage)) {
      <p [id]="hintId" class="ios-hint">{{ hint }}</p>
    }
  `,
})
export class AutocompleteComponent implements ControlValueAccessor, OnDestroy {
  private static nextId = 0;

  @Input() options: AutocompleteOption[] = [];
  @Input() label = '';
  @Input() ariaLabel = '';
  @Input() placeholder = '';
  @Input() required = false;
  /**
   * Asterisco de obrigatório SEM o validador do Angular: escrever `required` junto de
   * `formControlName` liga o RequiredValidator no controle, e aqui o controle guarda o id da obra,
   * que fica vazio de propósito quando a pessoa está criando uma obra nova.
   */
  @Input() requiredMark = false;
  @Input() invalid = false;
  @Input() errorMessage = '';
  @Input() hint = '';
  @Input() emptyLabel = '';
  @Input() loading = false;
  /** Texto do item "criar isto"; vazio esconde a opção. */
  @Input() createLabel = '';
  /** Abaixo disto a tela não é avisada: digitar uma letra não é uma busca. */
  @Input() minLength = 2;

  /** Rótulo do valor que já veio preenchido, que não está em `options`. */
  @Input()
  set selectedLabel(label: string) {
    if (label !== this.text) this.text = label ?? '';
  }

  @Output() termChange = new EventEmitter<string>();
  /** Cada tecla, sem espera: a tela usa para guardar o nome digitado. */
  @Output() textChange = new EventEmitter<string>();
  @Output() optionSelected = new EventEmitter<AutocompleteOption>();
  @Output() create = new EventEmitter<string>();

  @ViewChild('field') private fieldEl?: ElementRef<HTMLInputElement>;
  @ViewChild('listbox') private listboxEl?: ElementRef<HTMLElement>;

  readonly uid = AutocompleteComponent.nextId++;
  readonly inputId = `app-autocomplete-${this.uid}`;
  readonly listboxId = `app-autocomplete-${this.uid}-listbox`;
  readonly errorId = `app-autocomplete-${this.uid}-error`;
  readonly hintId = `app-autocomplete-${this.uid}-hint`;

  text = '';
  open = false;
  private restoringFocus = false;
  value: any = null;
  disabled = false;
  activeIndex = -1;

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly typed = new Subject<string>();

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    this.typed
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe(term => this.termChange.emit(term));
  }

  /** Só oferece criar quando há texto suficiente e nenhuma opção com exatamente esse nome. */
  get canCreate(): boolean {
    if (!this.createLabel || this.text.trim().length < this.minLength) return false;
    const typed = this.text.trim().toLowerCase();
    return !this.options.some(o => o.label.toLowerCase() === typed);
  }

  get describedBy(): string | null {
    if (this.invalid && this.errorMessage) return this.errorId;
    if (this.hint) return this.hintId;
    return null;
  }

  optionId(index: number): string {
    return `app-autocomplete-${this.uid}-option-${index}`;
  }

  isSelected(option: AutocompleteOption): boolean {
    return this.value != null && option.value === this.value;
  }

  /** Chave estável: sem ela o `(mouseenter)` recria o nó entre o mousedown e o mouseup. */
  trackOption(_index: number, option: AutocompleteOption): string {
    return `${option.value}|${option.label}`;
  }

  onInput(event: Event): void {
    this.text = (event.target as HTMLInputElement).value;
    // Digitar desfaz a escolha: o que está no campo deixou de ser a obra selecionada.
    if (this.value != null) {
      this.value = null;
      this.onChange(null);
    }
    this.activeIndex = -1;
    this.textChange.emit(this.text);
    this.open = this.text.trim().length >= this.minLength;
    if (this.text.trim().length >= this.minLength) this.typed.next(this.text.trim());
  }

  onBlur(): void {
    this.onTouched();
  }

  onFocus(): void {
    // Escolher uma opção devolve o foco ao campo; sem esta trava o painel reabriria em cima do
    // resto do formulário logo depois do clique.
    if (this.restoringFocus) return;
    if (this.text.trim().length >= this.minLength) this.open = true;
  }

  choose(option: AutocompleteOption): void {
    this.value = option.value;
    this.text = option.label;
    this.onChange(option.value);
    this.textChange.emit(option.label);
    this.onTouched();
    this.optionSelected.emit(option);
    this.close();
  }

  emitCreate(): void {
    this.create.emit(this.text.trim());
    this.close();
  }

  clear(): void {
    this.text = '';
    this.value = null;
    this.onChange(null);
    this.textChange.emit('');
    this.onTouched();
    this.open = false;
    this.activeIndex = -1;
    this.fieldEl?.nativeElement.focus();
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.disabled) return;
    const last = this.options.length - (this.canCreate ? 0 : 1);

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open) {
          this.open = this.text.trim().length >= this.minLength;
          return;
        }
        this.move(event.key === 'ArrowDown' ? 1 : -1, last);
        return;
      }
      case 'Home':
      case 'End': {
        if (!this.open) return;
        event.preventDefault();
        this.setActive(event.key === 'Home' ? 0 : last);
        return;
      }
      case 'Enter': {
        if (!this.open) return;
        event.preventDefault();
        if (this.activeIndex === this.options.length && this.canCreate) {
          this.emitCreate();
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
    }
  }

  writeValue(value: any): void {
    this.value = value;
    if (value == null) this.text = '';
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

  ngOnDestroy(): void {
    this.typed.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open) return;
    if (!this.host.nativeElement.contains(event.target as Node)) this.close(false);
  }

  private close(restoreFocus = true): void {
    if (!this.open) return;
    this.open = false;
    this.activeIndex = -1;
    this.onTouched();
    this.cdr.markForCheck();
    if (!restoreFocus) return;
    // focus() avisa na hora, e só se o foco estava fora: a trava não pode sobrar para o próximo foco.
    this.restoringFocus = true;
    this.fieldEl?.nativeElement.focus();
    this.restoringFocus = false;
  }

  private move(delta: number, last: number): void {
    if (last < 0) return;
    const total = last + 1;
    const next = (this.activeIndex + delta + total) % total;
    this.setActive(next);
  }

  private setActive(index: number): void {
    this.activeIndex = Math.max(0, index);
    this.cdr.markForCheck();
    const panel = this.listboxEl?.nativeElement;
    panel?.querySelector<HTMLElement>(`#${this.optionId(this.activeIndex)}`)
      ?.scrollIntoView({ block: 'nearest' });
  }
}
