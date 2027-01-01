import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { httpErrorInterceptor } from '../../interceptors/http-error.interceptor';
import { Status } from '../../models/media/status.interface';
import { ConfirmationDialogService } from '../../services/confirmation-dialog.service';
import { I18nService } from '../../services/i18n.service';
import { StatusesComponent } from './statuses.component';

const REREADING: Status = { id: 11, name: 'Rereading', isSystem: false, userId: 7, createdAt: '2026-12-29T00:00:00Z' };

describe('StatusesComponent', () => {
  let fixture: ComponentFixture<StatusesComponent>;
  let http: HttpTestingController;
  let toastr: jasmine.SpyObj<ToastrService>;
  let savedLang: string | null;

  const refuseDeletion = (lang: 'pt' | 'en') => {
    TestBed.inject(I18nService).setLang(lang);
    fixture.componentInstance.delete(REREADING.id);
    http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/statuses/11')).flush(
      { status: 400, error: 'Raw text of the API.', code: 'status_in_use', field: 'status' },
      { status: 400, statusText: 'Bad Request' });
  };

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [StatusesComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastrService, useValue: toastr },
        { provide: ConfirmationDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StatusesComponent);
    fixture.detectChanges();
    http.expectOne(r => r.method === 'GET').flush([REREADING]);
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('says what to do when the status still has entries, and keeps it on the list', () => {
    refuseDeletion('pt');
    expect(toastr.error).toHaveBeenCalledOnceWith(
      'Este status ainda tem entradas suas. Mude o status dessas entradas ou exclua-as antes.');
    expect(fixture.componentInstance.all).toEqual([REREADING]);
  });

  it('says the name is taken when the new status repeats one', () => {
    TestBed.inject(I18nService).setLang('pt');
    fixture.componentInstance.newName = 'rewatching';
    fixture.componentInstance.create();
    http.expectOne(r => r.method === 'POST').flush(
      { status: 400, error: 'Raw text of the API.', code: 'status_name_in_use', field: 'name' },
      { status: 400, statusText: 'Bad Request' });
    expect(toastr.error).toHaveBeenCalledOnceWith('Você já tem um status com este nome.');
  });

  it('says it in English too', () => {
    refuseDeletion('en');
    expect(toastr.error).toHaveBeenCalledOnceWith(
      'This status still has entries of yours. Change their status or delete them first.');
  });
});
