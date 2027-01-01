import { Component, DestroyRef, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { LocalDatePipe } from '../../pipes/local-date.pipe';
import { RouterLink } from '@angular/router';
import { UserMediaService } from '../../services/user-media.service';
import { NotificationService } from '../../services/notification.service';
import { LegalAcceptanceService } from '../../services/legal-acceptance.service';
import { OnboardingService } from '../../services/onboarding.service';
import { RetrospectiveService } from '../../services/retrospective.service';
import { bannerYear } from '../retrospective/retrospective-window';
import { UserMedia } from '../../models/media/user-media.interface';
import { FormatPipe } from '../../pipes/format.pipe';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { SystemNamePipe } from '../../pipes/system-name.pipe';
import { WorkTitlePipe } from '../../pipes/work-title.pipe';
import {
  BadgeComponent,
  BtnComponent,
  CardComponent,
  CountUpDirective,
  EmptyStateComponent,
  LoadErrorComponent,
  PageHeaderComponent,
  RatingStarsComponent,
  SectionComponent,
  SkeletonComponent,
  StatCardComponent,
  StatusChipComponent,
  TextLinkComponent,
} from '../../shared/ui';
import {IconComponent} from '../../shared/ui/icon/icon.component';
import {RecommendationsSectionComponent} from './recommendations-section/recommendations-section.component';

@Component({
  selector: 'app-home',
  imports: [IconComponent, 
    CommonModule, RouterLink, FormatPipe, TranslatePipe, SystemNamePipe, WorkTitlePipe, LocalDatePipe,
    CardComponent, BtnComponent, BadgeComponent, StatusChipComponent, RatingStarsComponent,
    PageHeaderComponent, SectionComponent, EmptyStateComponent, LoadErrorComponent, SkeletonComponent, StatCardComponent,
    CountUpDirective, TextLinkComponent, RecommendationsSectionComponent,
  ],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  private readonly userMediaService = inject(UserMediaService);
  private readonly notificationService = inject(NotificationService);
  private readonly onboardingService = inject(OnboardingService);
  private readonly legalAcceptanceService = inject(LegalAcceptanceService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly retrospectiveService = inject(RetrospectiveService);

  recent: UserMedia[] = [];
  upcoming: UserMedia[] = [];
  totalEntries = 0;
  /** O ano da retrospectiva oferecida (1/12 a 31/1); nulo fora da janela. */
  retroYear: number | null = null;
  loadingRecent = true;
  loadingUpcoming = true;
  recentError = false;
  upcomingError = false;

  /** O mesmo número do menu: vive no serviço. */
  get unreadCount(): number {
    return this.notificationService.unreadCount();
  }

  ngOnInit(): void {
    // O aceite dos documentos vem antes das boas-vindas: nunca os dois diálogos juntos.
    this.legalAcceptanceService.cleared$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.onboardingService.openIfNeeded());
    this.load();
    this.notificationService.refreshUnreadCount();
    // O aviso é um extra: se a consulta falhar, a home segue sem ele.
    this.retrospectiveService.getYears().subscribe({
      next: years => this.retroYear = bannerYear(new Date(), years),
      error: () => this.retroYear = null,
    });
  }

  /** Recarrega as duas listas; cada uma tem o próprio estado de erro. */
  load(): void {
    this.loadingRecent = true;
    this.loadingUpcoming = true;
    this.recentError = false;
    this.upcomingError = false;

    this.userMediaService.getAll({ page: 0, size: 6, sort: 'updatedAt,desc' }).subscribe({
      next: (page) => {
        this.recent = page.content;
        this.totalEntries = page.totalElements;
        this.loadingRecent = false;
      },
      error: () => { this.recentError = true; this.loadingRecent = false; }
    });

    this.userMediaService.getUpcoming().subscribe({
      next: (items) => { this.upcoming = items.slice(0, 4); this.loadingUpcoming = false; },
      error: () => { this.upcomingError = true; this.loadingUpcoming = false; }
    });
  }
}
