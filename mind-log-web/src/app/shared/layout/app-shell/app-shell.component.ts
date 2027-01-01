import {AfterViewInit, Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnInit, Output, ViewChild, ChangeDetectionStrategy} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {filter} from 'rxjs';
import {Observable, of} from 'rxjs';
import {NavigationEnd, Router, RouterLink, RouterLinkActive} from '@angular/router';
import {NgClass, NgTemplateOutlet} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NgbModule} from '@ng-bootstrap/ng-bootstrap';
import {AvatarPlaceholderComponent} from '../../ui/avatar/avatar.component';
import {ThemeToggleComponent} from '../../ui/theme-toggle/theme-toggle.component';
import {
  BadgeComponent,
  BottomNavItemComponent,
  BrandMarkComponent,
  BtnComponent,
  CountBadgeComponent,
  FormTextareaComponent,
  IconBtnComponent,
  LoadErrorComponent,
  ModalComponent,
  SheetTileComponent,
  SpinnerComponent,
  TextLinkComponent,
} from '../../ui';
import {UnsavedChangesService} from '../../../services/unsaved-changes.service';
import {ThemeService} from '../../../services/theme.service';
import {AuthService} from '../../../services/auth.service';
import {RolesEnum} from '../../../enums/roles.enum';
import {NotificationService} from '../../../services/notification.service';
import {SuggestionService} from '../../../services/suggestion.service';
import {ToastrService} from 'ngx-toastr';
import {TranslatePipe} from '../../../pipes/translate.pipe';
import {LocalDatePipe} from '../../../pipes/local-date.pipe';
import {Notification} from '../../../models/media/notification.interface';
import {I18nService} from '../../../services/i18n.service';
import {IconComponent} from '../../ui/icon/icon.component';

@Component({
  selector: 'app-shell',
  imports: [IconComponent, 
    RouterLink, RouterLinkActive, AvatarPlaceholderComponent, ThemeToggleComponent,
    BtnComponent, IconBtnComponent, SpinnerComponent, FormTextareaComponent, SheetTileComponent,
    ModalComponent, BrandMarkComponent, CountBadgeComponent, BottomNavItemComponent, BadgeComponent, TextLinkComponent,
    LoadErrorComponent, NgbModule, NgClass, NgTemplateOutlet, FormsModule, TranslatePipe, LocalDatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app-shell.component.html',
})
export class AppShellComponent implements OnInit, AfterViewInit {
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private notificationService = inject(NotificationService);
  private suggestionService = inject(SuggestionService);
  private toastr = inject(ToastrService);
  private router = inject(Router);
  private i18n = inject(I18nService);
  private unsavedChanges = inject(UnsavedChangesService);

  @ViewChild('feedbackModal') feedbackModal!: ModalComponent;
  @ViewChild('sideNav') private sideNav?: ElementRef<HTMLElement>;
  private destroyRef = inject(DestroyRef);

  /** Fundo do item ativo da sidebar: desliza até o item novo a cada navegação. */
  navIndicator = {y: 0, height: 0, visible: false, animate: false};

  @Input() username = '';
  @Output() signOutEmitter = new EventEmitter<void>();

  recentNotifications: Notification[] = [];
  notifLoading = false;
  notifLoaded = false;
  notifError = false;
  isMoreSheetOpen = false;

  feedbackOpen = false;
  feedbackText = '';
  feedbackSubmitting = false;

  get unreadCount(): number {
    return this.notificationService.unreadCount();
  }

  get picture(): string | null {
    return this.authService.getPicture();
  }

  get isMoreRouteActive(): boolean {
    return this.router.url.startsWith('/media-types') || this.router.url.startsWith('/statuses');
  }

  hasAdminRole(): boolean {
    return this.authService.hasRole(RolesEnum.ADMIN);
  }

  ngOnInit(): void {
    this.notificationService.refreshUnreadCount();
  }

  ngAfterViewInit(): void {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => requestAnimationFrame(() => this.measureNavIndicator()));
    requestAnimationFrame(() => {
      this.measureNavIndicator();
      // Liga a transição só depois da primeira medida: o indicador nasce no lugar.
      requestAnimationFrame(() => this.navIndicator.animate = true);
    });
  }

  openNotifications(): void {
    if (this.notifLoaded || this.notifLoading) return;
    this.notifLoading = true;
    this.notifError = false;
    this.notificationService.getAll(0, 5).subscribe({
      next: (page) => {
        this.recentNotifications = page.content;
        this.notifLoading = false;
        this.notifLoaded = true;
      },
      error: () => {
        this.notifLoading = false;
        this.notifError = true;
      }
    });
  }

  markAsReadIfUnread(n: Notification): void {
    if (!n.isRead) {
      this.markAsRead(n.id, new MouseEvent('click'));
    }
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

  markAsRead(id: number, event: MouseEvent): void {
    event.stopPropagation();
    this.notificationService.markAsRead(id).subscribe({
      next: () => {
        const n = this.recentNotifications.find(x => x.id === id);
        if (n) n.isRead = true;
      }
    });
  }

  signOut(): void {
    this.signOutEmitter.emit();
  }

  toggleMoreSheet(): void {
    this.isMoreSheetOpen = !this.isMoreSheetOpen;
  }

  closeMoreSheet(): void {
    this.isMoreSheetOpen = false;
  }

  openFeedback(): void {
    this.feedbackOpen = true;
    this.feedbackText = '';
    this.isMoreSheetOpen = false;
  }

  closeFeedback(): void {
    this.feedbackOpen = false;
  }

  /** Texto digitado e não enviado: pergunta antes de descartar. */
  readonly canCloseFeedback = (): Observable<boolean> =>
    this.feedbackText.trim() && !this.feedbackSubmitting ? this.unsavedChanges.confirmDiscard() : of(true);

  submitFeedback(): void {
    if (!this.feedbackText.trim()) return;
    this.feedbackSubmitting = true;
    this.suggestionService.submit(this.feedbackText.trim()).subscribe({
      next: () => {
        this.toastr.success(this.i18n.t('suggestion.success'));
        this.feedbackText = '';
        this.feedbackSubmitting = false;
        this.feedbackOpen = false;
      },
      error: () => {
        this.toastr.error(this.i18n.t('toast.feedbackFailed'));
        this.feedbackSubmitting = false;
      }
    });
  }

  private measureNavIndicator(): void {
    const active = this.sideNav?.nativeElement.querySelector<HTMLElement>('.sidebar-nav-link.active');
    if (!active) {
      this.navIndicator = {...this.navIndicator, visible: false};
      return;
    }
    // offsetTop do link é relativo à <nav> (position: relative); o bloco de admin
    // fica num <div> sem posição, então o offset continua relativo à nav.
    this.navIndicator = {...this.navIndicator, y: active.offsetTop, height: active.offsetHeight, visible: true};
  }
}
