import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { httpErrorInterceptor } from '../../../../interceptors/http-error.interceptor';
import { I18nService } from '../../../../services/i18n.service';
import { ModalRef } from '../../../../shared/ui';
import { AdminCollectionFormModalComponent } from './admin-collection-form-modal.component';

const COLLECTION = {
  id: 3, canonicalName: 'Dune', titles: [] as never[],
  works: [{ workId: 2, canonicalTitle: 'Dune', titles: [] as never[], mediaTypeName: 'Movie', releaseYear: 2021, position: 1 }],
};

describe('AdminCollectionFormModalComponent', () => {
  let fixture: ComponentFixture<AdminCollectionFormModalComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [AdminCollectionFormModalComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ModalRef, useValue: new ModalRef(() => {}) },
      ],
    });
    TestBed.inject(I18nService).setLang('pt');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminCollectionFormModalComponent);
    fixture.componentRef.setInput('collection', COLLECTION);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('names the media type in the language of the site, in the list and in the search', () => {
    expect(fixture.nativeElement.textContent).toContain('Filme');
    fixture.componentInstance.search('arrival');
    http.expectOne(r => r.url.endsWith('/works')).flush({
      content: [{ id: 5, canonicalTitle: 'Arrival', releaseYear: null, titles: [] as never[], mediaType: { name: 'Movie' } }],
      totalPages: 1,
    });
    expect(fixture.componentInstance.options[0].sublabel).toBe('Filme');
  });

  it('shows why the API refused the name', () => {
    fixture.componentInstance.submit();
    http.expectOne(r => r.method === 'PUT').flush(
      { status: 400, error: 'Raw text of the API.', code: 'collection_name_in_use' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('Já existe outra coleção com este nome.');
    expect(fixture.componentInstance.saving).toBeFalse();
  });
});
