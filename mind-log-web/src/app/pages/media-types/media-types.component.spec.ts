import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { httpErrorInterceptor } from '../../interceptors/http-error.interceptor';
import { MediaType } from '../../models/media/media-type.interface';
import { ConfirmationDialogService } from '../../services/confirmation-dialog.service';
import { I18nService } from '../../services/i18n.service';
import { MediaTypesComponent } from './media-types.component';

const MANGA: MediaType = { id: 11, name: 'Manga', isSystem: false, userId: 7, createdAt: '2026-12-29T00:00:00Z' };

describe('MediaTypesComponent', () => {
  let fixture: ComponentFixture<MediaTypesComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  const refuseDeletion = (lang: 'pt' | 'en') => {
    TestBed.inject(I18nService).setLang(lang);
    fixture.componentInstance.delete(MANGA.id);
    http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/media-types/11')).flush(
      { status: 400, error: 'Raw text of the API.', code: 'media_type_in_use', field: 'mediaType' },
      { status: 400, statusText: 'Bad Request' });
  };

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [MediaTypesComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ConfirmationDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MediaTypesComponent);
    fixture.detectChanges();
    http.expectOne(r => r.method === 'GET').flush([MANGA]);
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('says what to do when the type still has entries, and keeps it on the list', () => {
    refuseDeletion('pt');
    expect(toastr.error).toHaveBeenCalledOnceWith(
      'Este tipo ainda tem entradas suas. Mude o tipo dessas entradas ou exclua-as antes.');
    expect(fixture.componentInstance.all).toEqual([MANGA]);
  });

  it('says the name is taken when the new type repeats one', () => {
    TestBed.inject(I18nService).setLang('pt');
    fixture.componentInstance.newName = 'manga';
    fixture.componentInstance.create();
    http.expectOne(r => r.method === 'POST').flush(
      { status: 400, error: 'Raw text of the API.', code: 'media_type_name_in_use', field: 'name' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('Você já tem um tipo de mídia com este nome.');
  });

  it('says it in English too', () => {
    refuseDeletion('en');
    expect(toastr.error).toHaveBeenCalledOnceWith(
      'This type still has entries of yours. Change their type or delete them first.');
  });
});
