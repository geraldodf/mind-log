import { ChangeDetectionStrategy, Component, inject, ViewChild } from '@angular/core';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { AlertComponent, BtnComponent, ModalComponent, ModalRef, TextLinkComponent } from '../../../shared/ui';
import { AuthService } from '../../../services/auth.service';
import { LegalAcceptanceService } from '../../../services/legal-acceptance.service';
import { ErrorResponse } from '../../../models/util/error-response.interface';
import { LegalLinksComponent } from '../legal-links/legal-links.component';

/**
 * Pedido de aceite. Sai aceitando ou encerrando a sessão: Esc, fundo e X não fecham. Dá lugar à tela
 * quando a pessoa vai ler os documentos ou excluir a conta (ver `LegalAcceptanceService`).
 */
@Component({
  selector: 'app-legal-acceptance-modal',
  imports: [TranslatePipe, ModalComponent, BtnComponent, AlertComponent, TextLinkComponent, LegalLinksComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './legal-acceptance-modal.component.html',
})
export class LegalAcceptanceModalComponent {
  readonly modalRef = inject(ModalRef);
  private readonly acceptance = inject(LegalAcceptanceService);
  private readonly authService = inject(AuthService);

  @ViewChild(ModalComponent) private modal?: ModalComponent;

  saving = false;
  errorMessage: string | null = null;
  private accepted = false;

  readonly canClose = () => this.accepted;

  accept(): void {
    if (this.saving) return;
    this.saving = true;
    this.errorMessage = null;

    this.acceptance.accept().subscribe({
      next: () => {
        this.accepted = true;
        this.modal?.close();
      },
      error: (err: ErrorResponse) => {
        this.saving = false;
        this.errorMessage = err.error;
        if (err.code === 'legal_outdated') this.acceptance.load();
      },
    });
  }

  signOut(): void {
    this.authService.signOut();
  }
}
