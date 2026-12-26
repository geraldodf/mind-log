import { ChangeDetectorRef, OnDestroy, Pipe, PipeTransform, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { I18nService } from '../services/i18n.service';
import { TitleLanguage, WorkTitleSource } from '../models/media/work.interface';

/**
 * O nome da obra no idioma do usuário, caindo no canônico quando a obra não tem nome nesse idioma.
 * Impura e inscrita em `lang$` como o `systemName`: o nome tem de mudar quando o idioma muda.
 */
@Pipe({ name: 'workTitle', standalone: true, pure: false })
export class WorkTitlePipe implements PipeTransform, OnDestroy {
  private readonly i18n = inject(I18nService);
  private readonly cd = inject(ChangeDetectorRef);
  private readonly sub: Subscription;

  constructor() {
    this.sub = this.i18n.lang$.subscribe(() => this.cd.markForCheck());
  }

  transform(work: WorkTitleSource | null | undefined, fallback = ''): string {
    if (!work) return fallback;
    const language: TitleLanguage = this.i18n.current === 'pt' ? 'PT_BR' : 'EN';
    return work.titles?.find(t => t.language === language)?.title || work.canonicalTitle;
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
