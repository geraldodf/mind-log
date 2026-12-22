import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import {
  AlertComponent,
  BrandMarkComponent,
  BtnComponent,
  CardComponent,
  LoadErrorComponent,
  SegmentedControlComponent,
  SkeletonComponent,
  TextLinkComponent,
} from '../../../shared/ui';
import { LegalDocument } from '../../../models/legal/legal-document.interface';
import { AuthService } from '../../../services/auth.service';
import { I18nService, Lang } from '../../../services/i18n.service';
import { LegalAcceptanceService } from '../../../services/legal-acceptance.service';
import { LegalService } from '../../../services/legal.service';

/** Termos de Uso ou Política de Privacidade, conforme o `data.type` da rota. Abre com e sem sessão. */
@Component({
  selector: 'app-legal-document',
  imports: [
    RouterLink, TranslatePipe, AlertComponent, BrandMarkComponent, BtnComponent, CardComponent,
    LoadErrorComponent, SegmentedControlComponent, SkeletonComponent, TextLinkComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './legal-document.component.html',
})
export class LegalDocumentComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly legalService = inject(LegalService);
  readonly i18n = inject(I18nService);
  readonly isAuthenticated = inject(AuthService).isAuthenticated;
  readonly pending = inject(LegalAcceptanceService).pending;

  readonly langOptions = [
    { value: 'en', label: 'English' },
    { value: 'pt', label: 'Português' },
  ];

  document?: LegalDocument;
  loading = true;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.legalService.getByType(this.route.snapshot.data['type']).subscribe({
      next: document => {
        this.document = document;
        this.loading = false;
      },
      error: () => this.loading = false,
    });
  }

  setLang(lang: string): void {
    this.i18n.setLang(lang as Lang);
  }
}
