import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { MediaType } from '../../../models/media/media-type.interface';
import { UserMediaCreateDTO } from '../../../models/media/user-media.interface';
import { Work } from '../../../models/media/work.interface';
import { I18nService } from '../../../services/i18n.service';
import { AutocompleteComponent, SelectComponent } from '../../../shared/ui';
import { DatePickerInputComponent } from '../../../shared/ui/date-picker-input/date-picker-input.component';
import { MediaFormComponent } from './media-form.component';

const type = (id: number, name: string): MediaType =>
  ({ id, name, isSystem: true, userId: null, createdAt: '2026-12-29T00:00:00Z' });

const MOVIE = type(1, 'Movie');
const ANIME = type(3, 'Anime');
const BOOK = type(4, 'Book');

const work = (id: number, canonicalTitle: string, translated: string, mediaType: MediaType, nextReleaseDate: string | null): Work => ({
  id, canonicalTitle, mediaType, nextReleaseDate, originalLanguage: null, releaseYear: null,
  titles: [{ language: 'PT_BR', title: translated }],
});

const DUNE = work(9, 'Dune', 'Duna', ANIME, '2027-03-01');
const ARRIVAL = work(10, 'Arrival', 'A Chegada', ANIME, '2028-05-05');

describe('MediaFormComponent', () => {
  let fixture: ComponentFixture<MediaFormComponent>;
  let http: HttpTestingController;
  let savedLang: string | null;

  const open = (id: string | null) => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { paramMap: new Map(id ? [['id', id]] : []) } } });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(I18nService).setLang('pt');
    fixture = TestBed.createComponent(MediaFormComponent);
    fixture.detectChanges();
    http.expectOne(r => r.url.endsWith('/media-types')).flush([MOVIE, ANIME, BOOK]);
    http.expectOne(r => r.url.endsWith('/statuses')).flush([{ id: 1, name: 'Planned', isSystem: true }]);
  };

  const edit = (entryType = ANIME) => {
    open('1');
    http.expectOne(r => r.url.endsWith('/media/1')).flush({
      id: 1, work: DUNE, title: DUNE.canonicalTitle, nextReleaseDate: DUNE.nextReleaseDate, mediaType: entryType,
      status: { id: 1, name: 'Planned', isSystem: true }, feelings: [], visibility: 'PUBLIC', isFavorite: false,
    });
    fixture.detectChanges();
  };

  const child = <T>(component: new (...args: never[]) => T, matches: (c: T) => boolean = () => true): T =>
    fixture.debugElement.queryAll(By.directive(component)).map(d => d.componentInstance as T).find(matches)!;

  const titleField = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('app-autocomplete input')!;

  const chooseType = (chosen: MediaType) => {
    const select = child(SelectComponent, s => s.options.some(o => o.value === BOOK.id));
    select.choose(select.options.find(o => o.value === chosen.id)!);
    fixture.detectChanges();
  };

  const typeName = (text: string) => {
    titleField().value = text;
    titleField().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const chooseWork = (chosen: Work) => {
    fixture.componentInstance.searchWorks(chosen.canonicalTitle);
    http.expectOne(r => r.url.includes('/works')).flush({ content: [chosen] });
    fixture.detectChanges();
    const autocomplete = child(AutocompleteComponent);
    autocomplete.choose(autocomplete.options[0]);
    fixture.detectChanges();
  };

  const pickReleaseDate = (year: number, month: number, day: number) => {
    child(DatePickerInputComponent, d => d.label === TestBed.inject(I18nService).t('media.nextRelease'))
      .onSelect({ year, month, day });
    fixture.detectChanges();
  };

  const submitted = (): UserMediaCreateDTO => {
    fixture.componentInstance.form.patchValue({ statusId: 1 });
    fixture.componentInstance.submit();
    return http.expectOne(r => r.method === 'PUT' || r.method === 'POST').request.body;
  };

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    TestBed.configureTestingModule({
      imports: [MediaFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']) },
      ],
    });
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('sends the canonical name, not the translated one on screen, when only the type changes', () => {
    edit();
    chooseType(MOVIE);
    expect(titleField().value).toBe('Duna');
    expect(submitted()).toEqual(jasmine.objectContaining({ workId: null, title: 'Dune', mediaTypeId: MOVIE.id }));
  });

  it('does not take the release date of the old work to the new one', () => {
    edit();
    chooseType(MOVIE);
    expect(submitted().nextReleaseDate).toBeNull();
  });

  it('brings the work and its date back when the type goes back', () => {
    edit();
    chooseType(MOVIE);
    chooseType(ANIME);
    expect(titleField().value).toBe('Duna');
    expect(submitted()).toEqual(jasmine.objectContaining(
      { workId: DUNE.id, mediaTypeId: ANIME.id, nextReleaseDate: DUNE.nextReleaseDate }));
  });

  it('goes back by the type of the entry, even after the admin moved the work to another type', () => {
    edit(BOOK);
    chooseType(MOVIE);
    chooseType(BOOK);
    expect(submitted()).toEqual(jasmine.objectContaining({ workId: DUNE.id, mediaTypeId: BOOK.id }));
  });

  it('keeps the work when the same type is chosen again', () => {
    edit(BOOK);
    chooseType(BOOK);
    expect(submitted().workId).toBe(DUNE.id);
  });

  it('uses the name typed after the change, and does not bring the old work back', () => {
    edit();
    chooseType(MOVIE);
    typeName('Duna: Parte Dois');
    chooseType(ANIME);
    expect(submitted()).toEqual(jasmine.objectContaining(
      { workId: null, title: 'Duna: Parte Dois', nextReleaseDate: null }));
  });

  it('keeps the release date the person typed, through the change and back', () => {
    edit();
    pickReleaseDate(2029, 1, 2);
    chooseType(MOVIE);
    expect(fixture.componentInstance.form.value.nextReleaseDate).toBe('2029-01-02');
    chooseType(ANIME);
    expect(submitted()).toEqual(jasmine.objectContaining({ workId: DUNE.id, nextReleaseDate: '2029-01-02' }));
  });

  for (const [mode, start] of [['creating', () => open(null)], ['editing', () => edit()]] as const) {
    it(`treats a work chosen in the search the same way when ${mode}`, () => {
      start();
      chooseWork(ARRIVAL);
      chooseType(MOVIE);
      expect(titleField().value).toBe('A Chegada');
      expect(fixture.componentInstance.form.value).toEqual(jasmine.objectContaining({ workId: null, nextReleaseDate: null }));
      chooseType(ANIME);
      expect(submitted()).toEqual(jasmine.objectContaining(
        { workId: ARRIVAL.id, mediaTypeId: ANIME.id, nextReleaseDate: ARRIVAL.nextReleaseDate }));
    });
  }

  it('brings the work back when the name is typed as it was', () => {
    edit();
    typeName('Dun');
    expect(fixture.componentInstance.form.value).toEqual(jasmine.objectContaining({ workId: null, nextReleaseDate: null }));
    typeName('Duna');
    expect(submitted()).toEqual(jasmine.objectContaining({ workId: DUNE.id, nextReleaseDate: DUNE.nextReleaseDate }));
  });

  it('refuses a Top 10 position outside 1 to 10, and says so', () => {
    edit();
    fixture.componentInstance.form.patchValue({ isFavorite: true, topRank: 11 });
    fixture.detectChanges();

    fixture.componentInstance.submit();
    fixture.detectChanges();

    http.expectNone(r => r.method === 'PUT');
    expect(fixture.nativeElement.textContent).toContain('Use um número de 1 a 10.');
  });

  it('sends the canonical name of a work chosen in the search when the type changes after it', () => {
    open(null);
    chooseWork(ARRIVAL);
    chooseType(MOVIE);
    expect(submitted()).toEqual(jasmine.objectContaining({ workId: null, title: 'Arrival', mediaTypeId: MOVIE.id }));
  });
});
