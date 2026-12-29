import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { httpErrorInterceptor } from '../../../../interceptors/http-error.interceptor';
import { I18nService } from '../../../../services/i18n.service';
import { ModalRef } from '../../../../shared/ui';
import { AdminWorkMergeModalComponent } from './admin-work-merge-modal.component';

const DUNE = {
  id: 2, canonicalTitle: 'Dune', releaseYear: 2021, titles: [] as never[],
  mediaType: { id: 1, name: 'Movie', isSystem: true },
};

describe('AdminWorkMergeModalComponent', () => {
  let fixture: ComponentFixture<AdminWorkMergeModalComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  const search = (lang: 'pt' | 'en') => {
    TestBed.inject(I18nService).setLang(lang);
    fixture.detectChanges();
    fixture.componentInstance.search('dune');
    http.expectOne(r => r.url.endsWith('/works')).flush({ content: [DUNE], totalPages: 1 });
  };

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error', 'warning']);
    TestBed.configureTestingModule({
      imports: [AdminWorkMergeModalComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ModalRef, useValue: new ModalRef(() => {}) },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminWorkMergeModalComponent);
    fixture.componentRef.setInput('work', { id: 1, canonicalTitle: 'Duna' });
  });

  afterEach(() => {
    fixture.destroy();
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('names the media type in the language of the site', () => {
    search('pt');
    expect(fixture.componentInstance.options[0].sublabel).toBe('Filme · 2021');
  });

  it('shows why the API refused the merge', () => {
    search('pt');
    fixture.componentInstance.choose({ value: DUNE.id, label: DUNE.canonicalTitle });
    fixture.componentInstance.merge();
    http.expectOne(r => r.method === 'POST').flush(
      { status: 400, error: 'Raw text of the API.', code: 'work_merge_type' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('As duas obras precisam ser do mesmo tipo de mídia.');
    expect(fixture.componentInstance.merging).toBeFalse();
  });
});
