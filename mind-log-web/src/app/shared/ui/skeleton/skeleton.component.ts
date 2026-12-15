import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import { NgClass } from '@angular/common';

export type SkeletonVariant = 'text' | 'title' | 'chip' | 'bar' | 'circle' | 'block';
export type SkeletonSize = 'sm' | 'md' | 'lg';

const CIRCLE_SIZES: Record<SkeletonSize, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-16 h-16',
};

const BLOCK_SIZES: Record<SkeletonSize, string> = {
  sm: 'h-16',
  md: 'h-32',
  lg: 'h-48',
};

@Component({
  selector: 'app-skeleton',
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // `aria-hidden`: o esqueleto é forma, não conteúdo. Quem anuncia o
  // carregamento é a região viva da página, não dezenas de divs vazias.
  host: {'aria-hidden': 'true'},
  template: `
@switch (variant) {
  @case ('text') {
    <div class="flex flex-col gap-2">
      <!-- Última linha mais curta: parágrafo real não termina na margem. -->
      @for (l of lineArray; track l; let last = $last) {
        <div
          class="skeleton-row"
        [ngClass]="last && lines > 1 ? 'w-8/12' : 'w-full'"></div>
      }
    </div>
  }
  @case ('title') {
    <div class="skeleton-row h-4 w-7/12"></div>
  }
  @case ('chip') {
    <div class="skeleton rounded-chip h-5 w-20"></div>
  }
  <!-- A barra ocupa a largura que o pai der: serve para botão em linha. -->
  @case ('bar') {
    <div class="skeleton rounded-chip h-8 w-full"></div>
  }
  @case ('circle') {
    <div class="skeleton rounded-full" [ngClass]="circleClass"></div>
  }
  @default {
    <div class="skeleton rounded-card w-full" [ngClass]="blockClass"></div>
  }
}
`,
})
export class SkeletonComponent {
  @Input() variant: SkeletonVariant = 'text';
  @Input() lines = 1;
  @Input() size: SkeletonSize = 'md';

  get lineArray(): number[] {
    return Array.from({length: Math.max(1, this.lines)});
  }

  get circleClass(): string {
    return CIRCLE_SIZES[this.size];
  }

  get blockClass(): string {
    return BLOCK_SIZES[this.size];
  }
}
