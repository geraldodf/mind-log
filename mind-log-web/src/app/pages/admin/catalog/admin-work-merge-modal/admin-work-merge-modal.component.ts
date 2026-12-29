import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { AdminCatalogService, WorkAdmin } from '../../../../services/admin-catalog.service';
import { WorkService } from '../../../../services/work.service';
import { I18nService } from '../../../../services/i18n.service';
import { Work } from '../../../../models/media/work.interface';
import { TranslatePipe } from '../../../../pipes/translate.pipe';
import { WorkTitlePipe } from '../../../../pipes/work-title.pipe';
import { SystemNamePipe } from '../../../../pipes/system-name.pipe';
import {
  AutocompleteComponent,
  AutocompleteOption,
  BtnComponent,
  ModalComponent,
  ModalRef,
} from '../../../../shared/ui';

/**
 * Fusão de duplicatas: a obra aberta some e tudo que apontava para ela passa para a escolhida.
 * Nenhuma entrada de usuário é apagada, então quem já tinha as duas fica com duas; o diálogo
 * avisa isso antes e a resposta diz quantos foram.
 */
@Component({
  selector: 'app-admin-work-merge-modal',
  imports: [TranslatePipe, WorkTitlePipe, ModalComponent, AutocompleteComponent, BtnComponent],
  providers: [WorkTitlePipe, SystemNamePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './admin-work-merge-modal.component.html',
})
export class AdminWorkMergeModalComponent {
  readonly modalRef = inject(ModalRef<boolean>);
  private readonly service = inject(AdminCatalogService);
  private readonly workService = inject(WorkService);
  private readonly workTitle = inject(WorkTitlePipe);
  private readonly systemName = inject(SystemNamePipe);
  private readonly i18n = inject(I18nService);
  private readonly toastr = inject(ToastrService);

  @Input({ required: true }) work!: WorkAdmin;

  results: Work[] = [];
  searching = false;
  target: Work | null = null;
  merging = false;

  get options(): AutocompleteOption[] {
    return this.results
      .filter(w => w.id !== this.work.id)
      .map(w => ({
        value: w.id,
        label: this.workTitle.transform(w),
        sublabel: [this.systemName.transform(w.mediaType.name), w.releaseYear].filter(Boolean).join(' · '),
      }));
  }

  search(term: string): void {
    this.searching = true;
    this.workService.search(term).subscribe({
      next: (page) => { this.results = page.content; this.searching = false; },
      error: () => { this.results = []; this.searching = false; }
    });
  }

  choose(option: AutocompleteOption): void {
    this.target = this.results.find(w => w.id === option.value) ?? null;
  }

  merge(): void {
    if (!this.target || this.merging) return;
    this.merging = true;
    this.service.merge(this.work.id, this.target.id).subscribe({
      next: (result) => {
        this.merging = false;
        this.toastr.success(this.i18n.t('toast.catalogMerged'));
        if (result.usersWithBothWorks > 0)
          this.toastr.warning(this.i18n.t('admin.catalog.mergeDoubleEntries'));
        this.modalRef.close(true);
      },
      error: (err) => {
        this.merging = false;
        this.toastr.error(err?.error ?? this.i18n.t('toast.updateFailed'));
      }
    });
  }
}
