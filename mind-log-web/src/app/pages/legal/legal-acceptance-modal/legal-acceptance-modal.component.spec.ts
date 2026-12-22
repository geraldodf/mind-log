import { signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ModalRef } from '../../../shared/ui';
import { AuthService } from '../../../services/auth.service';
import { LegalAcceptanceService } from '../../../services/legal-acceptance.service';
import { LegalAcceptanceModalComponent } from './legal-acceptance-modal.component';

describe('LegalAcceptanceModalComponent', () => {
  let fixture: ComponentFixture<LegalAcceptanceModalComponent>;
  let acceptance: jasmine.SpyObj<LegalAcceptanceService>;
  let auth: jasmine.SpyObj<AuthService>;
  let closed: boolean;

  const element = () => fixture.nativeElement as HTMLElement;
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  beforeEach(() => {
    acceptance = jasmine.createSpyObj<LegalAcceptanceService>('LegalAcceptanceService', ['accept', 'load'], { pending: signal([]) });
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['signOut']);
    closed = false;
    const ref = new ModalRef(() => {});
    ref.closed.subscribe(() => closed = true);
    TestBed.configureTestingModule({
      imports: [LegalAcceptanceModalComponent],
      providers: [
        provideRouter([]),
        { provide: ModalRef, useValue: ref },
        { provide: LegalAcceptanceService, useValue: acceptance },
        { provide: AuthService, useValue: auth },
      ],
    });
    fixture = TestBed.createComponent(LegalAcceptanceModalComponent);
    fixture.detectChanges();
  });

  it('links both documents and the way to delete the account', () => {
    const links = [...element().querySelectorAll('a')].map(a => a.getAttribute('href'));
    expect(links).toEqual(['/termos-de-uso', '/politica-de-privacidade', '/perfil']);
  });

  it('does not close on Esc or on the backdrop', fakeAsync(() => {
    escape();
    element().querySelector<HTMLElement>('.fixed')!.click();
    tick(500);
    expect(closed).toBeFalse();
  }));

  it('closes after accepting', fakeAsync(() => {
    acceptance.accept.and.returnValue(of(undefined));
    fixture.componentInstance.accept();
    tick(500);
    expect(closed).toBeTrue();
  }));

  it('stays open with the message when it fails, and reloads an outdated version', fakeAsync(() => {
    acceptance.accept.and.returnValue(throwError(() => ({ error: 'Updated.', code: 'legal_outdated' })));
    fixture.componentInstance.accept();
    fixture.detectChanges();
    tick(500);
    expect(closed).toBeFalse();
    expect(element().textContent).toContain('Updated.');
    expect(acceptance.load).toHaveBeenCalled();
  }));

  it('lets the person sign out instead', () => {
    fixture.componentInstance.signOut();
    expect(auth.signOut).toHaveBeenCalled();
  });
});
