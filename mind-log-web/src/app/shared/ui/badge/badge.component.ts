import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import { NgClass } from '@angular/common';
import {Tone, TONE_SOFT_CLASSES, TONE_SOLID_CLASSES} from '../tone';
import {IconComponent, IconName} from '../icon/icon.component';

@Component({
  selector: 'app-badge',
  imports: [IconComponent, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-2 px-2 py-1 rounded-chip text-xs font-medium" [ngClass]="toneClass">
      @if (icon) {
        <app-icon [name]="icon"></app-icon>
      }
      <ng-content></ng-content>
    </span>
    `,
})
export class BadgeComponent {
  @Input() tone: Tone = 'neutral';
  @Input() icon?: IconName;
  @Input() variant: 'soft' | 'solid' = 'soft';

  get toneClass(): string {
    return this.variant === 'solid' ? TONE_SOLID_CLASSES[this.tone] : TONE_SOFT_CLASSES[this.tone];
  }
}
