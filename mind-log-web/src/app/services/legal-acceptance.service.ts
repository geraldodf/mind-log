import { inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, distinctUntilChanged, filter, Observable, Subscription, take, tap } from 'rxjs';
import { AcceptedDocument } from '../models/legal/legal-document.interface';
import { ModalRef, ModalService } from '../shared/ui';
import { LegalAcceptanceModalComponent } from '../pages/legal/legal-acceptance-modal/legal-acceptance-modal.component';
import { AuthService } from './auth.service';
import { LegalService } from './legal.service';

/** Páginas em que o pedido some, para a pessoa ler o que vai aceitar. */
const LEGAL_PATHS = ['/termos-de-uso', '/politica-de-privacidade'];

/**
 * Pede o aceite dos documentos a quem está conectado e ainda não aceitou a versão vigente: conta
 * antiga, conta criada pelo Google ou versão nova. Iniciado pelo `AppComponent`. Se a consulta
 * falhar, o app segue e a próxima navegação tenta de novo: uma queda da rede não tranca ninguém.
 */
@Injectable({ providedIn: 'root' })
export class LegalAcceptanceService {
  private readonly legalService = inject(LegalService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  /** Documentos por aceitar; nulo enquanto não se sabe. */
  readonly pending = signal<AcceptedDocument[] | null>(null);

  private readonly cleared = new BehaviorSubject(false);
  /** Emite uma vez, quando não há aceite no caminho: outros diálogos de entrada esperam por aqui. */
  readonly cleared$: Observable<boolean> = this.cleared.pipe(filter(Boolean), take(1));

  private openRef: ModalRef | null = null;
  private request?: Subscription;

  start(): void {
    this.authService.isAuthenticated$.pipe(distinctUntilChanged()).subscribe(isAuthenticated => {
      this.reset();
      if (isAuthenticated) this.load();
    });
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.evaluate());
  }

  accept(): Observable<void> {
    return this.legalService.accept(this.pending() ?? []).pipe(tap(() => this.pending.set([])));
  }

  /** Busca de novo o que falta aceitar (ex.: a versão mudou com o pedido aberto). */
  load(): void {
    this.request?.unsubscribe();
    this.request = this.legalService.getMyPending().subscribe({
      next: pending => {
        this.pending.set(pending);
        this.evaluate();
      },
      error: () => this.cleared.next(true),
    });
  }

  private evaluate(): void {
    if (!this.authService.isLogged()) return;
    const pending = this.pending();
    if (!pending) {
      if (this.request?.closed) this.load();
      return;
    }
    if (!pending.length) {
      if (!this.openRef) this.cleared.next(true);
      return;
    }
    if (this.isLegalPage()) this.openRef?.close();
    else this.open();
  }

  private open(): void {
    if (this.openRef) return;
    this.openRef = this.modalService.open(LegalAcceptanceModalComponent);
    this.openRef.closed.subscribe(() => {
      this.openRef = null;
      if (this.pending()?.length === 0) this.cleared.next(true);
    });
  }

  private reset(): void {
    this.request?.unsubscribe();
    this.request = undefined;
    this.openRef?.close();
    this.pending.set(null);
    this.cleared.next(false);
  }

  private isLegalPage(): boolean {
    return LEGAL_PATHS.includes(this.router.url.split(/[?#]/)[0]);
  }
}
