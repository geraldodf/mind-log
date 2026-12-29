import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { httpErrorInterceptor } from '../../../../interceptors/http-error.interceptor';
import { MediaType } from '../../../../models/media/media-type.interface';
import { I18nService } from '../../../../services/i18n.service';
import { ModalRef } from '../../../../shared/ui';
import { AdminWorkFormModalComponent } from './admin-work-form-modal.component';

const type = (id: number, name: string, isSystem: boolean): MediaType =>
  ({ id, name, isSystem, userId: isSystem ? null : 7, createdAt: '2026-12-29T00:00:00Z' });

const BOOK = type(4, 'Book', true);
const ADMINS_OWN = type(11, 'Admin type', false);
const SOMEONE_ELSES = type(12, 'Manga', false);

describe('AdminWorkFormModalComponent', () => {
  let fixture: ComponentFixture<AdminWorkFormModalComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  const open = (current: MediaType) => {
    fixture = TestBed.createComponent(AdminWorkFormModalComponent);
    fixture.componentRef.setInput('work', { id: 1 });
    fixture.detectChanges();
    http.expectOne(r => r.url.endsWith('/media-types')).flush([BOOK, ADMINS_OWN]);
    http.expectOne(r => r.url.endsWith('/works/1')).flush({
      work: {
        id: 1, canonicalTitle: 'Berserk', mediaType: current, originalLanguage: null,
        releaseYear: null, nextReleaseDate: null, titles: [],
      },
      parts: [], collections: [],
    });
  };

  const offered = () => fixture.componentInstance.mediaTypeOptions.map(o => o.value);

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [AdminWorkFormModalComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ModalRef, useValue: new ModalRef(() => {}) },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('offers only the system types', () => {
    open(BOOK);
    expect(offered()).toEqual([BOOK.id]);
  });

  it('keeps the custom type the work is already in, even after another one is chosen', () => {
    open(SOMEONE_ELSES);
    expect(offered()).toEqual([BOOK.id, SOMEONE_ELSES.id]);
    fixture.componentInstance.form.controls.mediaTypeId.setValue(BOOK.id);
    expect(offered()).toEqual([BOOK.id, SOMEONE_ELSES.id]);
  });

  const MESSAGES = [
    ['pt', 'Uma obra só pode ir para um tipo de mídia do sistema.'],
    ['en', 'A work can only be moved to a system media type.'],
  ] as const;

  for (const [lang, message] of MESSAGES) {
    it(`shows why the API refused the type (${lang})`, () => {
      TestBed.inject(I18nService).setLang(lang);
      open(BOOK);
      fixture.componentInstance.submit();
      http.expectOne(r => r.method === 'PUT').flush(
        { status: 400, error: 'Raw text of the API.', code: 'media_type_not_system', field: 'mediaTypeId' },
        { status: 400, statusText: 'Bad Request' });
      expect(toastr.error).toHaveBeenCalledOnceWith(message);
      expect(fixture.componentInstance.saving).toBeFalse();
    });
  }

  it('shows why the API refused the parts', () => {
    TestBed.inject(I18nService).setLang('pt');
    open(BOOK);
    fixture.componentInstance.submit();
    http.expectOne(r => r.method === 'PUT' && r.url.endsWith('/works/1')).flush({});
    http.expectOne(r => r.method === 'PUT' && r.url.endsWith('/parts')).flush(
      { status: 400, error: 'Raw text of the API.', code: 'part_position_in_use', field: 'position' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('Duas partes não podem ter o mesmo número.');
    expect(fixture.componentInstance.saving).toBeFalse();
  });
});
