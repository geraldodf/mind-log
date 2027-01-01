import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { AdminCatalogService, WorkAdmin } from '../../../services/admin-catalog.service';
import { ConfirmationDialogService } from '../../../services/confirmation-dialog.service';
import { WorkService } from '../../../services/work.service';
import { ModalService } from '../../../shared/ui/modal/modal.service';
import { I18nService } from '../../../services/i18n.service';
import { MediaCollection } from '../../../models/media/work.interface';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { SystemNamePipe } from '../../../pipes/system-name.pipe';
import { WorkTitlePipe } from '../../../pipes/work-title.pipe';
import {
  BadgeComponent,
  BtnComponent,
  CardComponent,
  EmptyStateComponent,
  FormInputComponent,
  IconBtnComponent,
  LoadErrorComponent,
  PaginationComponent,
  SegmentedControlComponent,
  SegmentedOption,
  SkeletonComponent,
  TableComponent,
} from '../../../shared/ui';
import { AdminWorkFormModalComponent } from './admin-work-form-modal/admin-work-form-modal.component';
import { AdminWorkMergeModalComponent } from './admin-work-merge-modal/admin-work-merge-modal.component';
import { AdminCollectionFormModalComponent } from './admin-collection-form-modal/admin-collection-form-modal.component';

type CatalogSection = 'works' | 'collections';

/**
 * O catálogo global pelo lado do admin: corrigir obra, fundir duplicata e manter as coleções.
 * Criar obra e coleção é de qualquer usuário, pelas telas da biblioteca; aqui só se conserta.
 */
@Component({
  selector: 'app-admin-catalog',
  imports: [
    FormsModule, TranslatePipe, SystemNamePipe, WorkTitlePipe,
    CardComponent, BadgeComponent, BtnComponent, IconBtnComponent, FormInputComponent,
    TableComponent, PaginationComponent, SegmentedControlComponent, SkeletonComponent,
    EmptyStateComponent, LoadErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './admin-catalog.component.html',
})
export class AdminCatalogComponent implements OnInit {
  private readonly service = inject(AdminCatalogService);
  private readonly modalService = inject(ModalService);
  private readonly workService = inject(WorkService);
  private readonly confirmationDialog = inject(ConfirmationDialogService);
  private readonly i18n = inject(I18nService);
  private readonly toastr = inject(ToastrService);

  section: CatalogSection = 'works';
  term = '';

  works: WorkAdmin[] = [];
  collections: MediaCollection[] = [];
  loading = true;
  /** A IA está configurada? Sem isso o lote não aparece. */
  enrichmentEnabled = false;
  enriching = false;
  loadError = false;
  page = 0;
  totalPages = 0;

  /** A busca espera a digitação parar: cada tecla varreria o catálogo inteiro. */
  private readonly typed = new Subject<string>();

  ngOnInit(): void {
    this.typed.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => {
      this.page = 0;
      this.load();
    });
    this.load();
    this.workService.enrichmentQuota().subscribe({
      next: (quota) => this.enrichmentEnabled = quota.enabled,
      error: () => this.enrichmentEnabled = false
    });
  }

  get sectionOptions(): SegmentedOption[] {
    return [
      { value: 'works', label: this.i18n.t('admin.catalog.works') },
      { value: 'collections', label: this.i18n.t('admin.catalog.collections') },
    ];
  }

  selectSection(section: string): void {
    this.section = section as CatalogSection;
    this.term = '';
    this.page = 0;
    this.load();
  }

  onTermChange(term: string): void {
    this.term = term;
    this.typed.next(term);
  }

  load(): void {
    this.loading = true;
    this.loadError = false;

    if (this.section === 'works') {
      this.service.listWorks(this.term, this.page).subscribe({
        next: (page) => { this.works = page.content; this.loaded(page.content.length, page.totalPages); },
        error: () => this.failed()
      });
      return;
    }

    this.service.listCollections(this.term, this.page).subscribe({
      next: (page) => { this.collections = page.content; this.loaded(page.content.length, page.totalPages); },
      error: () => this.failed()
    });
  }

  goToPage(page: number): void {
    this.page = page;
    this.load();
  }

  /** O lote: enriquece as obras desta página, uma chamada ao modelo por obra. */
  enrichPage(): void {
    if (this.enriching || this.works.length === 0) return;
    this.enriching = true;
    const ids = this.works.map(w => w.id);
    this.service.enrichBatch(ids).subscribe({
      next: (results) => {
        this.enriching = false;
        // O lote para no limite diário e pula a obra que falha; das que voltam, conta a que ganhou algum dado.
        if (results.length === 0) {
          this.toastr.error(this.i18n.t('admin.catalog.enrichNone'));
          return;
        }
        const updated = results.filter(r => r.filled.length > 0).length;
        if (updated < ids.length)
          this.toastr.warning(this.i18n.t('admin.catalog.enrichPartial')
            .replace('{done}', String(updated))
            .replace('{total}', String(ids.length)));
        else this.toastr.success(this.i18n.t('admin.catalog.enrichDone'));
        if (updated > 0) this.load();
      },
      error: (err) => {
        this.enriching = false;
        this.toastr.error(err?.error ?? this.i18n.t('toast.updateFailed'));
      }
    });
  }

  editWork(work: WorkAdmin): void {
    this.modalService.open<AdminWorkFormModalComponent, boolean>(AdminWorkFormModalComponent, { work })
      .closed.subscribe(changed => { if (changed) this.load(); });
  }

  mergeWork(work: WorkAdmin): void {
    this.modalService.open<AdminWorkMergeModalComponent, boolean>(AdminWorkMergeModalComponent, { work })
      .closed.subscribe(merged => { if (merged) this.load(); });
  }

  deleteWork(work: WorkAdmin): void {
    this.confirmationDialog.confirm(work.canonicalTitle).subscribe(confirmed => {
      if (!confirmed) return;
      this.service.deleteWork(work.id).subscribe({
        next: () => {
          this.toastr.success(this.i18n.t('toast.catalogDeleted'));
          this.load();
        },
        error: (err) => this.toastr.error(err?.error ?? this.i18n.t('toast.deleteFailed'))
      });
    });
  }

  editCollection(collection: MediaCollection): void {
    this.modalService.open<AdminCollectionFormModalComponent, boolean>(AdminCollectionFormModalComponent, { collection })
      .closed.subscribe(changed => { if (changed) this.load(); });
  }

  deleteCollection(collection: MediaCollection): void {
    this.confirmationDialog.confirm(collection.canonicalName).subscribe(confirmed => {
      if (!confirmed) return;
      this.service.deleteCollection(collection.id).subscribe({
        next: () => {
          this.toastr.success(this.i18n.t('toast.catalogDeleted'));
          this.load();
        },
        error: (err) => this.toastr.error(err?.error ?? this.i18n.t('toast.deleteFailed'))
      });
    });
  }

  private loaded(count: number, totalPages: number): void {
    // Excluir o último item da última página deixava a lista vazia: volta uma.
    if (count === 0 && this.page > 0) {
      this.page--;
      this.load();
      return;
    }
    this.totalPages = totalPages;
    this.loading = false;
  }

  private failed(): void {
    this.loadError = true;
    this.loading = false;
  }
}
