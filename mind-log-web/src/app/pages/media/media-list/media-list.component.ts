import { Component, inject, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { UserMediaService } from '../../../services/user-media.service';
import { MediaTypeService } from '../../../services/media-type.service';
import { StatusService } from '../../../services/status.service';
import { UserMedia, Recommendation } from '../../../models/media/user-media.interface';
import { MediaType } from '../../../models/media/media-type.interface';
import { Status } from '../../../models/media/status.interface';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import {CountLabelPipe} from '../../../pipes/count-label.pipe';
import { SystemNamePipe } from '../../../pipes/system-name.pipe';
import { WorkTitlePipe } from '../../../pipes/work-title.pipe';
import { LocalDatePipe } from '../../../pipes/local-date.pipe';
import { FilterDropdownComponent } from '../../../shared/ui/filter-dropdown/filter-dropdown.component';
import { SearchInputComponent } from '../../../shared/ui/search-input/search-input.component';
import { I18nService } from '../../../services/i18n.service';
import { ConfirmationDialogService } from '../../../services/confirmation-dialog.service';
import {
  BadgeComponent,
  BtnComponent,
  CardComponent,
  EmptyStateComponent,
  LoadErrorComponent,
  PageHeaderComponent,
  RatingStarsComponent,
  RecommendationChipComponent,
  IconBtnComponent,
  PaginationComponent,
  SegmentedControlComponent,
  SegmentedOption,
  SelectComponent,
  SelectOption,
  SkeletonComponent,
  StatusChipComponent,
} from '../../../shared/ui';
import {IconComponent} from '../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-media-list',
  imports: [CountLabelPipe, IconComponent, 
    CommonModule, RouterLink, FormsModule, TranslatePipe, SystemNamePipe, WorkTitlePipe, LocalDatePipe, FilterDropdownComponent, SearchInputComponent,
    CardComponent, BtnComponent, BadgeComponent, StatusChipComponent, RecommendationChipComponent, RatingStarsComponent,
    PageHeaderComponent, EmptyStateComponent, LoadErrorComponent, SkeletonComponent, SelectComponent,
    IconBtnComponent, PaginationComponent, SegmentedControlComponent,
  ],
  providers: [SystemNamePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './media-list.component.html',
})
export class MediaListComponent implements OnInit {
  private readonly userMediaService = inject(UserMediaService);
  private readonly i18n = inject(I18nService);
  private readonly mediaTypeService = inject(MediaTypeService);
  private readonly statusService = inject(StatusService);
  private readonly toastr = inject(ToastrService);
  private readonly systemName = inject(SystemNamePipe);
  private readonly confirmationDialog = inject(ConfirmationDialogService);

  items: UserMedia[] = [];
  mediaTypes: MediaType[] = [];
  statuses: Status[] = [];

  /** Media types that actually have entries (used for tab list). */
  usedMediaTypes: MediaType[] = [];

  /** Tabs shown by the segmented control: "All" + used media types. */
  typeTabOptions: SegmentedOption[] = [];

  @ViewChild(SearchInputComponent) private searchInput?: SearchInputComponent;

  loading = false;
  loadError = false;
  totalPages = 0;
  totalElements = 0;
  currentPage = 0;
  pageSize = 12;

  /** null = All tab active */
  activeTabTypeId: number | null = null;

  filterStatusId?: number;
  filterRecommendation?: string;
  searchTitle?: string;

  get filterMediaTypeId(): number | undefined {
    return this.activeTabTypeId ?? undefined;
  }

  get statusFilterOptions(): SelectOption[] {
    return [
      { value: undefined, label: this.i18n.t('media.allStatuses') },
      ...this.statuses.map(s => ({ value: s.id, label: this.systemName.transform(s.name) })),
    ];
  }

  get recommendationFilterOptions(): SelectOption[] {
    return [
      { value: undefined, label: this.i18n.t('common.all'), icon: 'list' },
      { value: 'RECOMMEND', label: this.i18n.t('media.recommend'), icon: 'thumbs-up' },
      { value: 'NEUTRAL', label: this.i18n.t('media.neutral'), icon: 'minus' },
      { value: 'NOT_RECOMMEND', label: this.i18n.t('media.notRecommend'), icon: 'thumbs-down' },
    ];
  }

  /** Lista vazia por causa de busca, aba ou filtro, não por falta de entradas. */
  get isFiltering(): boolean {
    return this.activeFilterCount > 0 || !!this.searchTitle || this.activeTabTypeId !== null;
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.filterStatusId !== undefined) count++;
    if (this.filterRecommendation !== undefined) count++;
    return count;
  }

  ngOnInit(): void {
    this.loadFilters();
    this.load();
  }

  loadFilters(): void {
    this.mediaTypeService.getAll().subscribe(types => this.mediaTypes = types);
    this.statusService.getAll().subscribe(statuses => this.statuses = statuses);
    this.loadUsedTypes();
  }

  /** As abas vêm do servidor: derivá-las da página carregada escondia tipos fora dela. */
  loadUsedTypes(): void {
    this.userMediaService.getUsedMediaTypes().subscribe({
      next: (types) => {
        this.usedMediaTypes = types;
        this.rebuildTypeTabs();
      },
      error: () => this.toastr.error(this.i18n.t('toast.loadFailed'))
    });
  }

  load(): void {
    this.loading = true;
    this.loadError = false;
    this.userMediaService.getAll({
      mediaTypeId: this.filterMediaTypeId,
      statusId: this.filterStatusId,
      recommendation: this.filterRecommendation,
      title: this.searchTitle,
      page: this.currentPage,
      size: this.pageSize,
      sort: 'updatedAt,desc',
    }).subscribe({
      next: (page) => {
        // Excluir o último item da última página deixava a lista vazia: volta uma.
        if (page.content.length === 0 && this.currentPage > 0) {
          this.currentPage--;
          this.load();
          return;
        }
        this.items = page.content;
        this.totalPages = page.totalPages;
        this.totalElements = page.totalElements;
        this.loading = false;
      },
      error: () => {
        this.loadError = true;
        this.loading = false;
      }
    });
  }

  private rebuildTypeTabs(): void {
    this.typeTabOptions = [
      { value: null, label: this.i18n.t('common.all') },
      ...this.usedMediaTypes.map(t => ({ value: t.id, label: this.systemName.transform(t.name) })),
    ];
  }

  onSearchChange(value: string): void {
    this.searchTitle = value.trim() || undefined;
    this.currentPage = 0;
    this.load();
  }

  selectTab(typeId: number | null): void {
    this.activeTabTypeId = typeId;
    this.currentPage = 0;
    this.load();
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.load();
  }

  clearFilters(): void {
    this.filterStatusId = undefined;
    this.filterRecommendation = undefined;
    this.currentPage = 0;
    this.load();
  }

  /** Volta à biblioteca inteira: busca, aba e filtros. */
  clearAll(): void {
    this.activeTabTypeId = null;
    this.filterStatusId = undefined;
    this.filterRecommendation = undefined;
    this.currentPage = 0;
    // Limpar a busca já recarrega (via `onSearchChange`); sem busca, recarrega aqui.
    if (this.searchTitle) this.searchInput?.clear();
    else this.load();
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.load();
    }
  }

  delete(id: number, title: string): void {
    this.confirmationDialog.confirm(title).subscribe(confirmed => {
      if (!confirmed) return;
      this.userMediaService.delete(id).subscribe({
        next: () => {
          this.toastr.success(this.i18n.t('toast.entryDeleted'));
          this.load();
          this.loadUsedTypes(); // a última entrada de um tipo pode ter saído
        },
        error: () => this.toastr.error(this.i18n.t('toast.deleteFailed'))
      });
    });
  }

  recommendationLabelKey(r: Recommendation | null): string {
    switch (r) {
      case 'RECOMMEND': return 'media.recommend';
      case 'NOT_RECOMMEND': return 'media.notRecommend';
      default: return 'media.neutral';
    }
  }
}
