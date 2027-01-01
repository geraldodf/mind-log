import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LocalDatePipe } from '../../pipes/local-date.pipe';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { NotificationService } from '../../services/notification.service';
import { Notification } from '../../models/media/notification.interface';
import { TranslatePipe } from '../../pipes/translate.pipe';
import {CountLabelPipe} from '../../pipes/count-label.pipe';
import { I18nService } from '../../services/i18n.service';
import {IconComponent} from '../../shared/ui/icon/icon.component';
import {
  BtnComponent,
  CardComponent,
  EmptyStateComponent,
  LoadErrorComponent,
  IconBtnComponent,
  PageHeaderComponent,
  PaginationComponent,
  SkeletonComponent,
} from '../../shared/ui';

@Component({
  selector: 'app-notifications',
  imports: [CountLabelPipe, IconComponent, 
    CommonModule, RouterLink, TranslatePipe, LocalDatePipe,
    CardComponent, BtnComponent, PageHeaderComponent, EmptyStateComponent, LoadErrorComponent, SkeletonComponent,
    IconBtnComponent, PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './notifications.component.html',
})
export class NotificationsComponent implements OnInit {
  private readonly service = inject(NotificationService);
  private readonly toastr = inject(ToastrService);
  private readonly i18n = inject(I18nService);

  notifications: Notification[] = [];
  loading = false;
  loadError = false;
  totalPages = 0;
  currentPage = 0;

  /** O mesmo número do menu: vive no serviço. */
  get unreadCount(): number {
    return this.service.unreadCount();
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadError = false;
    this.service.getAll(this.currentPage).subscribe({
      next: (page) => {
        this.notifications = page.content;
        this.totalPages = page.totalPages;
        this.loading = false;
      },
      error: () => { this.loadError = true; this.loading = false; }
    });
    this.service.refreshUnreadCount();
  }

  markAsRead(id: number): void {
    this.service.markAsRead(id).subscribe({
      next: () => {
        const n = this.notifications.find(x => x.id === id);
        if (n) n.isRead = true;
      }
    });
  }

  // Called when the user clicks the profile/media link on an unread notification —
  // marks it read automatically so they don't have to press the check button separately.
  markAsReadIfUnread(n: Notification): void {
    if (!n.isRead) {
      this.markAsRead(n.id);
    }
  }

  markAllAsRead(): void {
    this.service.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(n => n.isRead = true);
        this.toastr.success(this.i18n.t('notifications.markedAllRead'));
      }
    });
  }

  notifMsg(n: Notification): string {
    switch (n.notificationType) {
      case 'FOLLOW':
        return `${n.relatedName || n.relatedUsername} ${this.i18n.t('notifications.followedYou')}`;
      case 'MEDIA_RELEASE_TODAY':
        return `${this.i18n.t('notifications.mediaTodayMsg')} "${n.userMediaTitle}"!`;
      case 'MEDIA_RELEASE_SOON':
        return `${this.i18n.t('notifications.mediaSoonMsg')} "${n.userMediaTitle}"`;
      default:
        return n.message;
    }
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.load();
    }
  }
}
