import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { filter, Subscription, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { Notification } from '../models/media/notification.interface';
import { Pageable } from '../models/util/pageable.interface';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly BASE = `${environment.apiPath}/v1/notifications`;

  /** A contagem em voo: pedir de novo ou sair da sessão a descarta. */
  private countRequest?: Subscription;

  /** Não lidas, num lugar só: o menu e a tela de notificações mostram o mesmo número. */
  readonly unreadCount = signal(0);

  constructor() {
    // O serviço vive mais que a sessão: o próximo usuário não pode ver o número do anterior.
    inject(AuthService).isAuthenticated$.pipe(filter(authenticated => !authenticated)).subscribe(() => {
      this.countRequest?.unsubscribe();
      this.unreadCount.set(0);
    });
  }

  getAll(page = 0, size = 20) {
    return this.http.get<Pageable<Notification>>(`${this.BASE}?page=${page}&size=${size}`);
  }

  refreshUnreadCount(): void {
    this.countRequest?.unsubscribe();
    this.countRequest = this.http.get<number>(`${this.BASE}/unread-count`)
      .subscribe(count => this.unreadCount.set(count));
  }

  markAsRead(id: number) {
    return this.http.patch<void>(`${this.BASE}/${id}/read`, {}).pipe(tap(() => this.refreshUnreadCount()));
  }

  markAllAsRead() {
    return this.http.patch<void>(`${this.BASE}/read-all`, {}).pipe(tap(() => {
      // Zera já: se a reconsulta falhar, o menu não fica com o número antigo.
      this.unreadCount.set(0);
      this.refreshUnreadCount();
    }));
  }
}
