import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AcceptedDocument } from '../../../models/legal/legal-document.interface';
import { AuthService } from '../../../services/auth.service';
import { LegalService } from '../../../services/legal.service';
import { SignUpComponent } from './sign-up.component';

const DOCUMENTS: AcceptedDocument[] = [
  { type: 'TERMS_OF_USE', version: '2026-12-22' },
  { type: 'PRIVACY_POLICY', version: '2026-12-22' },
];

describe('SignUpComponent', () => {
  let fixture: ComponentFixture<SignUpComponent>;
  let component: SignUpComponent;
  let auth: jasmine.SpyObj<AuthService>;
  let legal: jasmine.SpyObj<LegalService>;

  const create = () => {
    fixture = TestBed.createComponent(SignUpComponent);
    component = fixture.componentInstance;
    component.form.patchValue({
      name: 'Ana Lima', username: 'ana.lima', email: 'ana@example.test', password: 'a-password-1', confirmPassword: 'a-password-1',
    });
    fixture.detectChanges();
  };

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['register']);
    legal = jasmine.createSpyObj<LegalService>('LegalService', ['getCurrent']);
    legal.getCurrent.and.returnValue(of(DOCUMENTS));
    TestBed.configureTestingModule({
      imports: [SignUpComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: LegalService, useValue: legal },
      ],
    });
  });

  it('starts with the box unchecked and does not register without it', () => {
    create();
    const box = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type=checkbox]')!;
    expect(box.checked).toBeFalse();
    component.onSubmit();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('sends the versions that were on screen', () => {
    auth.register.and.returnValue(throwError(() => ({ error: 'x' })));
    create();
    component.form.controls.accepted.setValue(true);
    component.onSubmit();
    expect(auth.register).toHaveBeenCalledOnceWith('Ana Lima', 'ana.lima', 'ana@example.test', 'a-password-1', DOCUMENTS);
  });

  it('does not register while the documents could not be loaded', () => {
    legal.getCurrent.and.returnValue(throwError(() => ({ status: 0 })));
    create();
    component.form.controls.accepted.setValue(true);
    component.onSubmit();
    expect(auth.register).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-load-error')).not.toBeNull();
  });

  it('asks again when the documents changed in the meantime', () => {
    auth.register.and.returnValue(throwError(() => ({ error: 'Updated.', code: 'legal_outdated', field: 'acceptedDocuments' })));
    create();
    component.form.controls.accepted.setValue(true);
    component.onSubmit();
    expect(component.errorMessage).toBe('Updated.');
    expect(component.form.controls.accepted.value).toBeFalse();
    expect(legal.getCurrent).toHaveBeenCalledTimes(2);
  });
});
