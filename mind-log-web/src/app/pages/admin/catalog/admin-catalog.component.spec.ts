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
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error', 'warning']);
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

  const pageRequest = (list: 'works' | 'collections', page: string) => http.expectOne(
    r => r.method === 'GET' && r.url.endsWith(`/catalog/${list}`) && r.params.get('page') === page);

  it('goes back a page when the last work of the last page is deleted', () => {
    fixture.componentInstance.goToPage(1);
    pageRequest('works', '1').flush({ content: [{ id: 1 }], totalPages: 2 });

    fixture.componentInstance.deleteWork({ id: 1, canonicalTitle: 'Dune' } as never);
    http.expectOne(r => r.method === 'DELETE').flush(null);
    pageRequest('works', '1').flush({ content: [], totalPages: 1 });
    pageRequest('works', '0').flush({ content: [{ id: 2 }], totalPages: 1 });

    expect(fixture.componentInstance.page).toBe(0);
    expect(fixture.componentInstance.works.length).toBe(1);
  });

  it('goes back a page when the last collection of the last page is deleted', () => {
    fixture.componentInstance.section = 'collections';
    fixture.componentInstance.goToPage(1);
    pageRequest('collections', '1').flush({ content: [{ id: 3 }], totalPages: 2 });

    fixture.componentInstance.deleteCollection({ id: 3, canonicalName: 'Dune' } as never);
    http.expectOne(r => r.method === 'DELETE').flush(null);
    pageRequest('collections', '1').flush({ content: [], totalPages: 1 });
    pageRequest('collections', '0').flush({ content: [{ id: 4 }], totalPages: 1 });

    expect(fixture.componentInstance.page).toBe(0);
  });

  const enrichTwoWorks = (results: unknown[]) => {
    fixture.componentInstance.works = [{ id: 1 }, { id: 2 }] as never;
    fixture.componentInstance.enrichPage();
    http.expectOne(r => r.method === 'POST').flush(results);
  };

  it('reports an error when the batch updates nothing', () => {
    enrichTwoWorks([]);
    expect(toastr.error).toHaveBeenCalledOnceWith('Nenhuma obra pôde ser atualizada. Tente de novo mais tarde.');
    expect(toastr.success).not.toHaveBeenCalled();
  });

  for (const [updated, results] of [
    [1, [{ filled: ['releaseYear'] }]],
    [1, [{ filled: ['releaseYear'] }, { filled: [] }]],
    [0, [{ filled: [] }]],
  ] as const) {
    it(`counts only the works that got something: ${updated} of 2 with ${results.length} answers`, () => {
      enrichTwoWorks([...results]);
      expect(toastr.warning).toHaveBeenCalledOnceWith(`${updated} de 2 obras foram atualizadas`);
      expect(toastr.success).not.toHaveBeenCalled();
    });
  }

  it('says the collection no longer exists instead of only that it failed', () => {
    fixture.componentInstance.deleteCollection({ id: 3, canonicalName: 'Dune' } as never);
    http.expectOne(r => r.method === 'DELETE').flush(
      { status: 404, error: 'Collection not found.' }, { status: 404, statusText: 'Not Found' });
    expect(toastr.error).toHaveBeenCalledOnceWith(TestBed.inject(I18nService).t('error.notFound'));
  });
});
