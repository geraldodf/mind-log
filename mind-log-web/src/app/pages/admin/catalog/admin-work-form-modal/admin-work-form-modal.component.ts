import { ChangeDetectionStrategy, Component, inject, Input, OnInit } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AdminCatalogService, WorkAdmin } from '../../../../services/admin-catalog.service';
import { MediaTypeService } from '../../../../services/media-type.service';
import { WorkService } from '../../../../services/work.service';
import { I18nService } from '../../../../services/i18n.service';
import { MediaType } from '../../../../models/media/media-type.interface';
import { TitleLanguage, WorkPartKind, WorkTitle } from '../../../../models/media/work.interface';
import { TranslatePipe } from '../../../../pipes/translate.pipe';
import { SystemNamePipe } from '../../../../pipes/system-name.pipe';
import {
  BtnComponent,
  DatePickerInputComponent,
  FieldGroupComponent,
  FormInputComponent,
  IconBtnComponent,
  ModalComponent,
  ModalRef,
  SelectComponent,
  SelectOption,
} from '../../../../shared/ui';

/** Os três idiomas do catálogo, na ordem em que aparecem no formulário. */
const LANGUAGES: TitleLanguage[] = ['PT_BR', 'EN', 'JA'];

/**
 * Edição de uma obra do catálogo pelo admin: dados da obra, nomes traduzidos e as temporadas.
 * Aberto pelo `ModalService`; devolve `true` quando gravou.
 */
@Component({
  selector: 'app-admin-work-form-modal',
  imports: [
    ReactiveFormsModule, TranslatePipe, ModalComponent, FormInputComponent,
    SelectComponent, DatePickerInputComponent, FieldGroupComponent, BtnComponent, IconBtnComponent,
  ],
  providers: [SystemNamePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './admin-work-form-modal.component.html',
})
export class AdminWorkFormModalComponent implements OnInit {
  readonly modalRef = inject(ModalRef<boolean>);
  private readonly service = inject(AdminCatalogService);
  private readonly workService = inject(WorkService);
  private readonly mediaTypeService = inject(MediaTypeService);
  private readonly systemName = inject(SystemNamePipe);
  private readonly i18n = inject(I18nService);
  private readonly toastr = inject(ToastrService);
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) work!: WorkAdmin;

  readonly languages = LANGUAGES;
  mediaTypes: MediaType[] = [];
  /** O tipo em que a obra está, que pode ser o personalizado de outra pessoa e não vir na lista. */
  currentType?: MediaType;
  loading = true;
  saving = false;
  saved = false;

  form = this.fb.group({
    mediaTypeId: this.fb.control<number | null>(null, Validators.required),
    canonicalTitle: ['', [Validators.required, Validators.maxLength(255)]],
    originalLanguage: ['', Validators.maxLength(10)],
    releaseYear: this.fb.control<number | null>(null, [Validators.min(1800), Validators.max(2200)]),
    nextReleaseDate: this.fb.control<string | null>(null),
    titles: this.fb.group({
      PT_BR: ['', Validators.maxLength(255)],
      EN: ['', Validators.maxLength(255)],
      JA: ['', Validators.maxLength(255)],
    }),
    parts: this.fb.array<ReturnType<AdminWorkFormModalComponent['newPart']>>([]),
  });

  ngOnInit(): void {
    this.mediaTypeService.getAll().subscribe({
      next: (types) => this.mediaTypes = types,
      error: () => this.toastr.error(this.i18n.t('toast.loadFailed'))
    });
    this.workService.getDetail(this.work.id).subscribe({
      next: (detail) => {
        this.currentType = detail.work.mediaType;
        this.form.patchValue({
          mediaTypeId: detail.work.mediaType.id,
          canonicalTitle: detail.work.canonicalTitle,
          originalLanguage: detail.work.originalLanguage ?? '',
          releaseYear: detail.work.releaseYear,
          nextReleaseDate: detail.work.nextReleaseDate,
        });
        for (const title of detail.work.titles) this.titles.get(title.language)?.setValue(title.title);
        for (const part of detail.parts) this.parts.push(this.newPart(part.kind, part.position, part.name, part.startDate, part.endDate));
        this.loading = false;
      },
      error: () => {
        this.toastr.error(this.i18n.t('toast.loadFailed'));
        this.modalRef.close(false);
      }
    });
  }

  get parts(): FormArray {
    return this.form.controls.parts as unknown as FormArray;
  }

  get titles() {
    return this.form.controls.titles;
  }

  /** Só tipos do sistema, os únicos que a API aceita, mais o atual quando ele é personalizado. */
  get mediaTypeOptions(): SelectOption[] {
    const types = this.mediaTypes.filter(t => t.isSystem);
    if (this.currentType && !this.currentType.isSystem) types.push(this.currentType);
    return types.map(t => ({ value: t.id, label: this.systemName.transform(t.name) }));
  }

  get partKindOptions(): SelectOption[] {
    return [
      { value: 'SEASON', label: this.i18n.t('work.season') },
      { value: 'VOLUME', label: this.i18n.t('work.volume') },
      { value: 'PART', label: this.i18n.t('work.part') },
    ];
  }

  /** Nova parte já numerada: o número é a chave da lista e repetido a API recusa. */
  addPart(): void {
    this.parts.push(this.newPart('SEASON', this.parts.length + 1));
  }

  removePart(index: number): void {
    this.parts.removeAt(index);
  }

  languageLabel(language: TitleLanguage): string {
    return this.i18n.t(`work.language.${language}`);
  }

  submit(): void {
    if (this.saving) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();

    this.saving = true;
    this.service.updateWork(this.work.id, {
      mediaTypeId: value.mediaTypeId!,
      canonicalTitle: value.canonicalTitle!,
      originalLanguage: value.originalLanguage || null,
      releaseYear: value.releaseYear,
      nextReleaseDate: value.nextReleaseDate,
      titles: this.titlesToSave(),
    }).subscribe({
      next: () => this.saveParts(),
      error: (err) => {
        this.saving = false;
        this.toastr.error(err?.error ?? this.i18n.t('toast.updateFailed'));
      }
    });
  }

  cancel(): void {
    this.modalRef.close(this.saved);
  }

  private newPart(kind: WorkPartKind, position: number, name: string | null = null,
                  startDate: string | null = null, endDate: string | null = null) {
    return this.fb.group({
      kind: this.fb.control<WorkPartKind>(kind, Validators.required),
      position: this.fb.control<number | null>(position, [Validators.required, Validators.min(1), Validators.max(999)]),
      name: this.fb.control<string | null>(name, Validators.maxLength(255)),
      startDate: this.fb.control<string | null>(startDate),
      endDate: this.fb.control<string | null>(endDate),
    });
  }

  /** Campo vazio não vira nome: idioma sem tradução simplesmente não tem linha. */
  private titlesToSave(): WorkTitle[] {
    return LANGUAGES
      .map(language => ({ language, title: (this.titles.get(language)?.value ?? '').trim() }))
      .filter(t => !!t.title);
  }

  /**
   * As temporadas vão numa chamada à parte: a obra e a lista de partes são recursos diferentes na
   * API, e gravar a obra primeiro deixa o erro de nome repetido aparecer antes de mexer na lista.
   */
  private saveParts(): void {
    this.service.replaceParts(this.work.id, this.parts.getRawValue()).subscribe({
      next: () => {
        this.saving = false;
        this.saved = true;
        this.toastr.success(this.i18n.t('toast.catalogSaved'));
        this.modalRef.close(true);
      },
      error: (err) => {
        this.saving = false;
        this.saved = true;
        this.toastr.error(err?.error?.message || this.i18n.t('toast.updateFailed'));
      }
    });
  }
}
