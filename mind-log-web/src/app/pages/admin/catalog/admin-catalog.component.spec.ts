import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { httpErrorInterceptor } from '../../../interceptors/http-error.interceptor';
import { ConfirmationDialogService } from '../../../services/confirmation-dialog.service';
import { I18nService } from '../../../services/i18n.service';
import { AdminCatalogComponent } from './admin-catalog.component';

describe('AdminCatalogComponent', () => {
  let fixture: ComponentFixture<AdminCatalogComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [AdminCatalogComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ConfirmationDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    TestBed.inject(I18nService).setLang('pt');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminCatalogComponent);
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('shows why the API refused to delete a work', () => {
    fixture.componentInstance.deleteWork({ id: 1, canonicalTitle: 'Dune' } as never);
    http.expectOne(r => r.method === 'DELETE').flush(
      { status: 400, error: 'Raw text of the API.', code: 'work_in_use', field: 'work' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('Esta obra está na biblioteca de alguém. Faça a fusão em vez de excluir.');
  });

  it('says the collection no longer exists instead of only that it failed', () => {
    fixture.componentInstance.deleteCollection({ id: 3, canonicalName: 'Dune' } as never);
    http.expectOne(r => r.method === 'DELETE').flush(
      { status: 404, error: 'Collection not found.' }, { status: 404, statusText: 'Not Found' });
    expect(toastr.error).toHaveBeenCalledOnceWith(TestBed.inject(I18nService).t('error.notFound'));
  });
});
