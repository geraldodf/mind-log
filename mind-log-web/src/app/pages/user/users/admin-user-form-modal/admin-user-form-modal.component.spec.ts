import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { httpErrorInterceptor } from '../../../../interceptors/http-error.interceptor';
import { I18nService } from '../../../../services/i18n.service';
import { ModalRef } from '../../../../shared/ui';
import { AdminUserFormModalComponent } from './admin-user-form-modal.component';

describe('AdminUserFormModalComponent', () => {
  let fixture: ComponentFixture<AdminUserFormModalComponent>;
  let http: HttpTestingController;
  let savedLang: string | null;

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    TestBed.configureTestingModule({
      imports: [AdminUserFormModalComponent],
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ModalRef, useValue: { close: () => {} } },
        { provide: ToastrService, useValue: jasmine.createSpyObj<ToastrService>('ToastrService', ['info', 'error', 'success']) },
      ],
    });
    TestBed.inject(I18nService).setLang('pt');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminUserFormModalComponent);
    fixture.componentInstance.roles = [{ id: 1, authority: 'ROLE_USER' }] as never;
    fixture.componentInstance.form.patchValue(
      { name: 'Maria Silva', username: 'maria', email: 'maria@example.test', password: 'throwaway123' });
    fixture.detectChanges();
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  const rolesText = () => (fixture.nativeElement as HTMLElement).querySelector('app-field-group')!.textContent!;

  it('asks for a role before sending, next to the roles', () => {
    expect(rolesText()).not.toContain('Campo obrigatório.');

    fixture.componentInstance.onSubmit();
    fixture.detectChanges();

    http.expectNone(r => r.method === 'POST');
    expect(rolesText()).toContain('Campo obrigatório.');
  });

  it('shows next to the roles the error the API points at them', () => {
    fixture.componentInstance.onRoleChange(true, 1);
    fixture.componentInstance.onSubmit();
    http.expectOne(r => r.method === 'POST').flush(
      { status: 400, error: 'Campo Role é obrigatório.', field: 'roles' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(rolesText()).toContain('Confira os dados e tente de novo.');
  });
});
