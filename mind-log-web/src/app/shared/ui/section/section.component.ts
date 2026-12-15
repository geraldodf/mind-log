import {ChangeDetectionStrategy, Component, Input} from '@angular/core';


@Component({
  selector: 'app-section',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mb-8">
      @if (title) {
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="font-display text-lg font-semibold text-ink">{{ title }}</h2>
            @if (subtitle) {
              <p class="text-xs text-ink-subtle mt-1">{{ subtitle }}</p>
            }
          </div>
          <div class="flex items-center gap-2">
            <ng-content select="[sectionActions]"></ng-content>
          </div>
        </div>
      }
      <ng-content></ng-content>
    </section>
    `,
})
export class SectionComponent {
  @Input() title?: string;
  @Input() subtitle?: string;
}
