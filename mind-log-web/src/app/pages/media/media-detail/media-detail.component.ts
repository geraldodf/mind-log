import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { UserMediaService } from '../../../services/user-media.service';
import { StatusService } from '../../../services/status.service';
import { WorkService } from '../../../services/work.service';
import { ConfirmationDialogService } from '../../../services/confirmation-dialog.service';
import { UserMedia, UserMediaUpdateDTO } from '../../../models/media/user-media.interface';
import { Status } from '../../../models/media/status.interface';
import { CollectionItem, MediaCollection, WorkDetail, WorkPart } from '../../../models/media/work.interface';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { SystemNamePipe } from '../../../pipes/system-name.pipe';
import { WorkTitlePipe } from '../../../pipes/work-title.pipe';
import { LocalDatePipe } from '../../../pipes/local-date.pipe';
import { I18nService } from '../../../services/i18n.service';
import {
  BadgeComponent,
  BtnComponent,
  CardComponent,
  EmptyStateComponent,
  LoadErrorComponent,
  PageHeaderComponent,
  RatingStarsComponent,
  RecommendationChipComponent,
  SelectComponent,
  SelectOption,
  SkeletonComponent,
  StatusChipComponent,
} from '../../../shared/ui';

@Component({
  selector: 'app-media-detail',
  imports: [
    CommonModule, FormsModule, TranslatePipe, SystemNamePipe, WorkTitlePipe, LocalDatePipe,
    CardComponent, BtnComponent, BadgeComponent, RecommendationChipComponent, RatingStarsComponent,
    PageHeaderComponent, EmptyStateComponent, LoadErrorComponent, SkeletonComponent, SelectComponent, StatusChipComponent,
  ],
  providers: [SystemNamePipe, WorkTitlePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './media-detail.component.html',
})
export class MediaDetailComponent implements OnInit {
  private readonly userMediaService = inject(UserMediaService);
  private readonly statusService = inject(StatusService);
  private readonly confirmationDialog = inject(ConfirmationDialogService);
  private readonly systemName = inject(SystemNamePipe);
  private readonly workTitle = inject(WorkTitlePipe);
  private readonly workService = inject(WorkService);
  private readonly i18n = inject(I18nService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  media?: UserMedia;
  /** A IA está configurada neste ambiente? Sem isso o botão de atualizar dados não aparece. */
  enrichmentEnabled = false;
  enriching = false;

  /** A obra com o histórico: temporadas e coleções. Carrega depois da entrada. */
  workDetail?: WorkDetail;
  statuses: Status[] = [];
  loading = true;
  loadError = false;

  /** Uma ação inline por vez: dois cliques rápidos persistiriam snapshots diferentes. */
  saving = false;

  ngOnInit(): void {
    this.load();
    this.workService.enrichmentQuota().subscribe({
      next: (quota) => this.enrichmentEnabled = quota.enabled && quota.remaining > 0,
      error: () => this.enrichmentEnabled = false
    });
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.loading = true;
    this.loadError = false;
    this.statusService.getAll().subscribe({
      next: (s) => this.statuses = s,
      error: () => this.toastr.error(this.i18n.t('toast.loadFailed'))
    });
    this.userMediaService.getById(+id).subscribe({
      next: (m) => {
        this.media = m;
        this.loading = false;
        this.loadWorkDetail(m);
      },
      error: (err) => {
        if (err?.status === 404 || err?.status === 403) {
          this.toastr.error(this.i18n.t('toast.notFound'));
          this.router.navigate(['/media']);
          return;
        }
        this.loadError = true;
        this.loading = false;
      }
    });
  }

  /**
   * O histórico da obra é extra: se falhar, a tela segue sem as seções em vez de virar erro de
   * carga, porque a entrada em si já carregou.
   */
  loadWorkDetail(media: UserMedia): void {
    if (!media.work?.id) return;
    this.workService.getDetail(media.work.id).subscribe({
      next: (detail) => this.workDetail = detail,
      error: () => this.workDetail = undefined
    });
  }

  /**
   * Pede à IA os dados que faltam na obra. O dado é global, então isto preenche lacuna para todo
   * mundo que acompanha a obra; nada que já tem valor é trocado.
   */
  enrich(): void {
    const work = this.media?.work;
    if (!work || this.enriching) return;
    this.enriching = true;
    this.workService.enrich(work.id).subscribe({
      next: (result) => {
        this.enriching = false;
        if (result.fromCache) {
          this.toastr.info(this.i18n.t('work.enrichCached'));
          return;
        }
        if (result.filled.length === 0) {
          this.toastr.info(this.i18n.t('work.enrichNothing'));
          return;
        }
        this.toastr.success(this.i18n.t('work.enrichDone'));
        this.load();
      },
      error: (err) => {
        this.enriching = false;
        this.toastr.error(err?.error ?? this.i18n.t('toast.updateFailed'));
      }
    });
  }

  /** "Temporada 3", "Volume 2": o rótulo vem do tipo da parte e do número, nunca do banco. */
  partLabel(part: WorkPart): string {
    const key = part.kind === 'VOLUME' ? 'work.volume' : part.kind === 'PART' ? 'work.part' : 'work.season';
    return `${this.i18n.t(key)} ${part.position}`;
  }

  /** A obra desta entrada dentro da coleção, para marcar onde o usuário está. */
  isCurrentWork(item: CollectionItem): boolean {
    return item.workId === this.media?.work?.id;
  }

  collectionName(collection: MediaCollection): string {
    return this.workTitle.transform({ canonicalTitle: collection.canonicalName, titles: collection.titles });
  }

  get statusOptions(): SelectOption[] {
    return this.statuses.map(s => ({ value: s.id, label: this.systemName.transform(s.name) }));
  }

  get hasText(): boolean {
    return !!(this.media?.review || this.media?.notes);
  }

  changeStatus(statusId: number): void {
    const media = this.media;
    const next = this.statuses.find(s => s.id === statusId);
    if (!media || !next || next.id === media.status.id || this.saving) return;
    const previous = media.status;
    media.status = next;
    this.save(() => media.status = previous, 'toast.statusUpdated');
  }

  changeRating(stars: number): void {
    const media = this.media;
    if (!media || this.saving) return;
    const previous = media.rating;
    media.rating = stars || null;
    this.save(() => media.rating = previous, 'toast.ratingUpdated');
  }

  toggleFavorite(): void {
    const media = this.media;
    if (!media || this.saving) return;
    const previous = { isFavorite: media.isFavorite, topRank: media.topRank };
    media.isFavorite = !media.isFavorite;
    if (!media.isFavorite) media.topRank = null;
    this.save(
      () => Object.assign(media, previous),
      media.isFavorite ? 'toast.favoriteAdded' : 'toast.favoriteRemoved',
    );
  }

  delete(): void {
    const media = this.media;
    if (!media) return;
    this.confirmationDialog.confirm(media.title).subscribe(confirmed => {
      if (!confirmed) return;
      this.userMediaService.delete(media.id).subscribe({
        next: () => {
          this.toastr.success(this.i18n.t('toast.entryDeleted'));
          this.router.navigate(['/media']);
        },
        error: () => this.toastr.error(this.i18n.t('toast.deleteFailed'))
      });
    });
  }

  recommendationLabelKey(r: string | null): string {
    switch (r) {
      case 'RECOMMEND': return 'media.recommend';
      case 'NOT_RECOMMEND': return 'media.notRecommend';
      default: return 'media.neutral';
    }
  }

  /**
   * O backend só expõe o PUT com o DTO completo: o estado já alterado na tela é
   * enviado inteiro e, se falhar, só o campo alterado volta ao valor anterior.
   */
  private save(revert: () => void, successKey: string): void {
    const media = this.media;
    if (!media) return;
    this.saving = true;
    this.userMediaService.update(media.id, this.toDto(media)).subscribe({
      next: (saved) => {
        this.saving = false;
        media.updatedAt = saved.updatedAt;
        this.toastr.success(this.i18n.t(successKey));
      },
      error: () => {
        this.saving = false;
        revert();
        this.toastr.error(this.i18n.t('toast.updateFailed'));
      }
    });
  }

  private toDto(media: UserMedia): UserMediaUpdateDTO {
    return {
      workId: media.work?.id ?? null,
      title: media.title,
      mediaTypeId: media.mediaType.id,
      statusId: media.status.id,
      rating: media.rating,
      feelings: media.feelings,
      recommendation: media.recommendation,
      startDate: media.startDate,
      endDate: media.endDate,
      nextReleaseDate: media.nextReleaseDate,
      notes: media.notes,
      review: media.review,
      visibility: media.visibility,
      isFavorite: media.isFavorite,
      topRank: media.topRank,
    };
  }
}
