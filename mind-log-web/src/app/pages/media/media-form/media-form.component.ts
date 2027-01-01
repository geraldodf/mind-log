import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import {Observable} from 'rxjs';
import {CanComponentDeactivateGuard} from '../../../guards/can-component-deactivate.guard';
import {UnsavedChangesService} from '../../../services/unsaved-changes.service';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { UserMediaService } from '../../../services/user-media.service';
import { MediaTypeService } from '../../../services/media-type.service';
import { StatusService } from '../../../services/status.service';
import { WorkService } from '../../../services/work.service';
import { MediaType } from '../../../models/media/media-type.interface';
import { Status } from '../../../models/media/status.interface';
import { Work } from '../../../models/media/work.interface';
import { EmojiPickerComponent } from '../../../shared/ui/emoji-picker/emoji-picker.component';
import { DatePickerInputComponent } from '../../../shared/ui/date-picker-input/date-picker-input.component';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { SystemNamePipe } from '../../../pipes/system-name.pipe';
import { WorkTitlePipe } from '../../../pipes/work-title.pipe';
import { LocalDatePipe } from '../../../pipes/local-date.pipe';
import {IconName} from '../../../shared/ui/icon/icon.component';
import {
  BadgeComponent,
  BtnComponent,
  CardComponent,
  FormInputComponent,
  FormTextareaComponent,
  PageHeaderComponent,
  RatingStarsComponent,
  RecommendationChipComponent,
  SegmentedControlComponent,
  SegmentedOption,
  SelectComponent,
  SelectOption,
  AutocompleteComponent,
  AutocompleteOption,
  SkeletonComponent,
  FieldGroupComponent,
  LoadErrorComponent,
  StatusChipComponent,
  ToggleComponent,
} from '../../../shared/ui';
import { I18nService } from '../../../services/i18n.service';
import {IconComponent} from '../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-media-form',
  providers: [SystemNamePipe, WorkTitlePipe],
  imports: [IconComponent, 
    CommonModule, ReactiveFormsModule, RouterLink, EmojiPickerComponent, DatePickerInputComponent, TranslatePipe, LocalDatePipe,
    CardComponent, BtnComponent, PageHeaderComponent, RatingStarsComponent,
    SelectComponent, BadgeComponent, StatusChipComponent, RecommendationChipComponent,
    FormInputComponent, FormTextareaComponent, SegmentedControlComponent, ToggleComponent, SkeletonComponent, FieldGroupComponent, LoadErrorComponent,
    AutocompleteComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './media-form.component.html',
})
export class MediaFormComponent implements OnInit, CanComponentDeactivateGuard {
  private readonly fb = inject(FormBuilder);
  private readonly i18n = inject(I18nService);
  private readonly userMediaService = inject(UserMediaService);
  private readonly mediaTypeService = inject(MediaTypeService);
  private readonly statusService = inject(StatusService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly systemName = inject(SystemNamePipe);
  private readonly workTitle = inject(WorkTitlePipe);
  private readonly workService = inject(WorkService);

  form!: FormGroup;
  mediaTypes: MediaType[] = [];
  statuses: Status[] = [];
  /** Resultado da busca no catálogo, para o campo de título. */
  workResults: Work[] = [];
  searchingWorks = false;
  selectedWorkLabel = '';
  editId?: number;
  isEdit = false;
  loading = false;
  loadError = false;
  submitting = false;
  /**
   * A última obra escolhida (ou a da entrada) e o tipo que valia com ela. Na edição é o tipo da
   * entrada, que difere do da obra quando o admin o mudou depois.
   */
  private chosenWork?: { id: number; canonicalTitle: string; nextReleaseDate: string | null; mediaTypeId: number };
  private readonly unsavedChanges = inject(UnsavedChangesService);

  ngOnInit(): void {
    this.buildForm();
    this.loadOptions();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.editId = +id;
      this.isEdit = true;
      this.loadExisting(this.editId);
    }
  }

  buildForm(): void {
    this.form = this.fb.group({
      // `title` segue sendo o campo obrigatório: ou o usuário escolheu uma obra (e o nome dela vem
      // junto em `workId`), ou digitou um nome, que a API usa para reusar ou criar a obra.
      workId: [null],
      title: ['', [Validators.required, Validators.maxLength(255)]],
      mediaTypeId: [null, Validators.required],
      statusId: [null, Validators.required],
      rating: [null],
      feelings: [[]],
      recommendation: [null],
      startDate: [null],
      endDate: [null],
      nextReleaseDate: [null],
      notes: [null],
      review: [null],
      visibility: ['PUBLIC'],
      isFavorite: [false],
      topRank: [null, [Validators.min(1), Validators.max(10)]],
    });
  }

  loadOptions(): void {
    this.mediaTypeService.getAll().subscribe(t => this.mediaTypes = t);
    this.statusService.getAll().subscribe(s => this.statuses = s);
  }

  loadExisting(id: number): void {
    this.loading = true;
    this.loadError = false;
    this.userMediaService.getById(id).subscribe({
      next: (media) => {
        this.selectedWorkLabel = this.workTitle.transform(media.work, media.title);
        if (media.work) this.chosenWork = { ...media.work, mediaTypeId: media.mediaType.id };
        this.form.patchValue({
          workId: media.work?.id ?? null,
          title: this.selectedWorkLabel,
          mediaTypeId: media.mediaType.id,
          statusId: media.status.id,
          rating: media.rating,
          feelings: media.feelings ?? [],
          recommendation: media.recommendation,
          startDate: media.startDate,
          endDate: media.endDate,
          nextReleaseDate: media.nextReleaseDate,
          notes: media.notes,
          review: media.review,
          visibility: media.visibility,
          isFavorite: media.isFavorite,
          topRank: media.topRank,
        });
        this.loading = false;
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

  /** Guarda de rota: alterações não salvas perguntam antes de sair. */
  canDeactivate(): Observable<boolean> | boolean {
    return this.form.dirty && !this.submitting ? this.unsavedChanges.confirmDiscard() : true;
  }

  setRating(stars: number): void {
    const current = this.form.get('rating')?.value;
    this.form.patchValue({ rating: current === stars ? null : stars });
    this.form.markAsDirty();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting = true;
    const value = { ...this.form.value, title: this.titleToSave() };

    const obs = this.isEdit && this.editId
      ? this.userMediaService.update(this.editId, value)
      : this.userMediaService.create(value);

    obs.subscribe({
      next: (result) => {
        this.toastr.success(this.isEdit ? this.i18n.t('toast.entryUpdated') : this.i18n.t('toast.entryCreated'));
        this.router.navigate(['/media', result.id]);
      },
      error: () => {
        this.toastr.error(this.i18n.t('toast.saveFailed'));
        this.submitting = false;
      }
    });
  }

  /** Busca no catálogo, restrita ao tipo de mídia já escolhido quando há um. */
  searchWorks(term: string): void {
    this.searchingWorks = true;
    this.workService.search(term, this.form.get('mediaTypeId')?.value ?? undefined).subscribe({
      next: (page) => {
        this.workResults = page.content;
        this.searchingWorks = false;
      },
      error: () => {
        this.workResults = [];
        this.searchingWorks = false;
      }
    });
  }

  /** O nome digitado é o que vai para a API quando nenhuma obra do catálogo foi escolhida. */
  onTitleTyped(text: string): void {
    this.form.patchValue({ title: text });
    this.syncChosenWork();
    this.form.markAsDirty();
  }

  /** Escolher uma obra também resolve o tipo de mídia: a obra vive dentro de um. */
  onWorkChosen(option: AutocompleteOption): void {
    const work = this.workResults.find(w => w.id === option.value);
    if (!work) return;
    this.selectedWorkLabel = this.workTitle.transform(work, work.canonicalTitle);
    this.chosenWork = { ...work, mediaTypeId: work.mediaType.id };
    this.form.patchValue({ title: this.selectedWorkLabel, mediaTypeId: work.mediaType.id });
    this.syncChosenWork();
    this.form.markAsDirty();
  }

  /** Trocar o tipo desfaz a escolha da obra: uma obra de outro tipo não serve para esta entrada. */
  onMediaTypeChange(): void {
    this.syncChosenWork();
    this.workResults = [];
  }

  get f() { return this.form.controls; }

  get workOptions(): AutocompleteOption[] {
    return this.workResults.map(w => ({
      value: w.id,
      label: this.workTitle.transform(w, w.canonicalTitle),
      sublabel: [this.systemName.transform(w.mediaType.name), w.releaseYear].filter(Boolean).join(' · '),
    }));
  }

  get mediaTypeOptions(): SelectOption[] {
    return this.mediaTypes.map(t => ({ value: t.id, label: this.systemName.transform(t.name) }));
  }

  get statusOptions(): SelectOption[] {
    return this.statuses.map(s => ({ value: s.id, label: this.systemName.transform(s.name) }));
  }

  get previewMediaTypeName(): string | null {
    const id = this.form?.get('mediaTypeId')?.value;
    const found = this.mediaTypes.find(t => t.id === id);
    return found ? this.systemName.transform(found.name) : null;
  }

  /** O chip de status resolve cor/ícone pelo nome cru (não traduzido). */
  get previewStatusName(): string | null {
    const id = this.form?.get('statusId')?.value;
    return this.statuses.find(s => s.id === id)?.name ?? null;
  }

  recommendationLabelKey(r: string | null): string {
    switch (r) {
      case 'RECOMMEND': return 'media.recommend';
      case 'NOT_RECOMMEND': return 'media.notRecommend';
      default: return 'media.neutral';
    }
  }

  recommendationOptions = [
    { value: 'RECOMMEND', labelKey: 'media.recommend', icon: 'thumbs-up' as IconName },
    { value: 'NEUTRAL', labelKey: 'media.neutral', icon: 'minus' as IconName },
    { value: 'NOT_RECOMMEND', labelKey: 'media.notRecommend', icon: 'thumbs-down' as IconName },
  ];

  // Getter, não propriedade: o rótulo precisa ser relido quando o idioma muda.
  get visibilityOptions(): SegmentedOption[] {
    return [
      { value: 'PRIVATE', label: this.i18n.t('media.private'), icon: 'lock' },
      { value: 'PUBLIC', label: this.i18n.t('media.public'), icon: 'globe' },
    ];
  }

  onFavoriteChange(isFavorite: boolean): void {
    if (!isFavorite) this.form.patchValue({ topRank: null });
  }

  /** O nome no campo ainda é o da obra escolhida: a pessoa não digitou outro. */
  private get showsChosenWork(): boolean {
    return !!this.chosenWork && this.form.value.title?.trim() === this.selectedWorkLabel.trim();
  }

  /**
   * A obra vale enquanto o nome e o tipo forem os dela: sai quando um dos dois muda e volta quando
   * voltam. O campo não é avisado porque limparia o nome. A data é dado da obra e vai junto, senão
   * iria parar em outra obra, que é de todo mundo; a que a pessoa escolheu no calendário fica.
   */
  private syncChosenWork(): void {
    const sameType = this.chosenWork?.mediaTypeId === this.form.value.mediaTypeId;
    const work = this.showsChosenWork && sameType ? this.chosenWork : undefined;
    this.f['workId'].setValue(work?.id ?? null, { emitModelToViewChange: false });
    if (!this.f['nextReleaseDate'].dirty) this.f['nextReleaseDate'].setValue(work?.nextReleaseDate ?? null);
  }

  /** A API acha a obra pelo nome canônico: mandar o traduzido criaria uma repetida no catálogo. */
  private titleToSave(): string {
    return this.showsChosenWork ? this.chosenWork!.canonicalTitle : this.form.value.title;
  }
}
