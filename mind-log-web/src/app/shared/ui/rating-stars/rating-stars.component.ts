import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';
import { NgClass } from '@angular/common';
import {TranslatePipe} from '../../../pipes/translate.pipe';
import {IconComponent} from '../icon/icon.component';

@Component({
  selector: 'app-rating-stars',
  imports: [IconComponent, NgClass, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Só leitura não é um controle: cinco botões desabilitados poluem a
    navegação por teclado e o leitor de tela. Vira uma imagem com rótulo. -->
    @if (readonly) {
      <div
        class="inline-flex items-center gap-1"
        role="img"
        [attr.aria-label]="(ariaLabel || ('ui.rating' | translate)) + ': ' + value + '/5'">
        @for (star of stars; track star) {
          <app-icon
            [name]="star <= value ? 'star' : 'star-outline'"
          [ngClass]="[star <= value ? 'text-warning-400' : 'text-ink-subtle', sizeClass]"></app-icon>
        }
      </div>
    }
    
    @if (!readonly) {
      <div
        class="inline-flex items-center gap-1"
        role="radiogroup"
        [attr.aria-label]="ariaLabel || ('ui.rating' | translate)">
        @for (star of stars; track star) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="star === value"
        class="w-8 h-8 inline-flex items-center justify-center leading-none bg-transparent border-none
               rounded-full cursor-pointer transition-transform duration-fast ease-inout motion-safe:hover:scale-110
               icon-btn-touch"
            [attr.aria-label]="('ui.rating' | translate) + ' ' + star + '/5'"
            (click)="select(star)"
            (keydown)="onKeydown($event, star)"
            (mouseenter)="hover(star)"
            (mouseleave)="hover(0)"
            >
            <!-- Cheia e vazia são dois nomes do mapa (star / star-outline), mesmo glifo. -->
            <app-icon
              [name]="star <= displayValue ? 'star' : 'star-outline'"
              [ngClass]="[star <= displayValue ? 'text-warning-400' : 'text-ink-subtle', sizeClass]"
            ></app-icon>
          </button>
        }
      </div>
    }
    `,
})
export class RatingStarsComponent {
  @Input() value = 0;
  @Input() readonly = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() ariaLabel = '';
  @Output() valueChange = new EventEmitter<number>();

  readonly stars = [1, 2, 3, 4, 5];

  private hovered = 0;

  private readonly sizeMap: Record<string, string> = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  get sizeClass(): string {
    return this.sizeMap[this.size] ?? this.sizeMap['md'];
  }

  /** Durante o hover mostra a prévia da nota sob o cursor. */
  get displayValue(): number {
    return this.hovered || this.value;
  }

  hover(star: number): void {
    if (this.readonly) return;
    this.hovered = star;
  }

  select(star: number): void {
    if (this.readonly) return;
    // Clicar na estrela já selecionada limpa a nota.
    const next = this.value === star ? 0 : star;
    this.value = next;
    this.valueChange.emit(next);
  }

  // Setas dão nota sem precisar tabular estrela por estrela; Delete/Backspace limpa.
  onKeydown(event: KeyboardEvent, star: number): void {
    if (this.readonly) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.apply(Math.min(5, (this.value || star) + 1));
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.apply(Math.max(0, (this.value || star) - 1));
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.apply(0);
    }
  }

  private apply(next: number): void {
    this.value = next;
    this.valueChange.emit(next);
  }
}
