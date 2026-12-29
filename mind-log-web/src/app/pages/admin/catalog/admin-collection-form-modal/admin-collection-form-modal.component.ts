import { ChangeDetectionStrategy, Component, inject, Input, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AdminCatalogService } from '../../../../services/admin-catalog.service';
import { WorkService } from '../../../../services/work.service';
import { I18nService } from '../../../../services/i18n.service';
import { CollectionItem, MediaCollection, TitleLanguage, Work, WorkTitle } from '../../../../models/media/work.interface';
import { TranslatePipe } from '../../../../pipes/translate.pipe';
import { WorkTitlePipe } from '../../../../pipes/work-title.pipe';
import { SystemNamePipe } from '../../../../pipes/system-name.pipe';
import {
  AutocompleteComponent,
  AutocompleteOption,
  BtnComponent,
  FieldGroupComponent,
  FormInputComponent,
  IconBtnComponent,
  ModalComponent,
  ModalRef,
} from '../../../../shared/ui';

const LANGUAGES: TitleLanguage[] = ['PT_BR', 'EN', 'JA'];

/**
 * Edição de uma coleção pelo admin: nome, traduções e a ordem das obras. A ordem é a da lista,
 * então mover um item para cima ou para baixo é o que renumera tudo.
 */
@Component({
  selector: 'app-admin-collection-form-modal',
  imports: [
    ReactiveFormsModule, TranslatePipe, WorkTitlePipe, SystemNamePipe, ModalComponent, FormInputComponent,
    AutocompleteComponent, FieldGroupComponent, BtnComponent, IconBtnComponent,
  ],
  providers: [WorkTitlePipe, SystemNamePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './admin-collection-form-modal.component.html',
})
export class AdminCollectionFormModalComponent implements OnInit {
  readonly modalRef = inject(ModalRef<boolean>);
  private readonly service = inject(AdminCatalogService);
  private readonly workService = inject(WorkService);
  private readonly workTitle = inject(WorkTitlePipe);
  private readonly systemName = inject(SystemNamePipe);
  private readonly i18n = inject(I18nService);
  private readonly toastr = inject(ToastrService);
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) collection!: MediaCollection;

  readonly languages = LANGUAGES;
  /** As obras na ordem da coleção. É esta lista que vira as posições 1..n ao gravar. */
  works: CollectionItem[] = [];
  results: Work[] = [];
  searching = false;
  saving = false;

  form = this.fb.group({
    canonicalName: ['', [Validators.required, Validators.maxLength(255)]],
    titles: this.fb.group({
      PT_BR: ['', Validators.maxLength(255)],
      EN: ['', Validators.maxLength(255)],
      JA: ['', Validators.maxLength(255)],
    }),
  });

  ngOnInit(): void {
    this.form.patchValue({ canonicalName: this.collection.canonicalName });
    for (const title of this.collection.titles) this.titles.get(title.language)?.setValue(title.title);
    this.works = [...this.collection.works];
  }

  get titles() {
    return this.form.controls.titles;
  }

  get options(): AutocompleteOption[] {
    const inside = new Set(this.works.map(w => w.workId));
    return this.results
      .filter(w => !inside.has(w.id))
      .map(w => ({
        value: w.id,
        label: this.workTitle.transform(w),
        sublabel: [this.systemName.transform(w.mediaType.name), w.releaseYear].filter(Boolean).join(' · '),
      }));
  }

  nameOf(item: CollectionItem): string {
    return this.workTitle.transform(item);
  }

  languageLabel(language: TitleLanguage): string {
    return this.i18n.t(`work.language.${language}`);
  }

  search(term: string): void {
    this.searching = true;
    this.workService.search(term).subscribe({
      next: (page) => { this.results = page.content; this.searching = false; },
      error: () => { this.results = []; this.searching = false; }
    });
  }

  add(option: AutocompleteOption): void {
    const work = this.results.find(w => w.id === option.value);
    if (!work || this.works.some(w => w.workId === work.id)) return;
    this.works = [...this.works, {
      workId: work.id,
      canonicalTitle: work.canonicalTitle,
      titles: work.titles,
      mediaTypeName: work.mediaType.name,
      releaseYear: work.releaseYear,
      position: this.works.length + 1,
    }];
  }

  remove(index: number): void {
    this.works = this.works.filter((_, i) => i !== index);
  }

  move(index: number, by: number): void {
    const to = index + by;
    if (to < 0 || to >= this.works.length) return;
    const next = [...this.works];
    [next[index], next[to]] = [next[to], next[index]];
    this.works = next;
  }

  submit(): void {
    if (this.saving) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;
    this.service.updateCollection(this.collection.id, {
      canonicalName: this.form.controls.canonicalName.value!,
      titles: this.titlesToSave(),
      workIds: this.works.map(w => w.workId),
    }).subscribe({
      next: () => {
        this.saving = false;
        this.toastr.success(this.i18n.t('toast.catalogSaved'));
        this.modalRef.close(true);
      },
      error: (err) => {
        this.saving = false;
        this.toastr.error(err?.error ?? this.i18n.t('toast.updateFailed'));
      }
    });
  }

  private titlesToSave(): WorkTitle[] {
    return LANGUAGES
      .map(language => ({ language, title: (this.titles.get(language)?.value ?? '').trim() }))
      .filter(t => !!t.title);
  }
}
