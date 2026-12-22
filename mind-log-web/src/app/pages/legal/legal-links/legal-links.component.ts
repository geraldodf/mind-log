import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { TextLinkComponent } from '../../../shared/ui';

/** Os dois links dos documentos legais, lado a lado. Quem usa decide o alinhamento. */
@Component({
  selector: 'app-legal-links',
  imports: [TextLinkComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-text-link link="/termos-de-uso">{{ 'legal.terms' | translate }}</app-text-link>
    <app-text-link link="/politica-de-privacidade">{{ 'legal.privacy' | translate }}</app-text-link>
  `,
  host: { class: 'flex flex-wrap gap-4' },
})
export class LegalLinksComponent {}
