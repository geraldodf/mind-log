import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { ModalRef, ModalService } from '../shared/ui';
import { AcceptedDocument } from '../models/legal/legal-document.interface';
import { AuthService } from './auth.service';
import { LegalAcceptanceService } from './legal-acceptance.service';
import { LegalService } from './legal.service';

const PENDING: AcceptedDocument[] = [
  { type: 'TERMS_OF_USE', version: '2026-12-22' },
  { type: 'PRIVACY_POLICY', version: '2026-12-22' },
];

describe('LegalAcceptanceService', () => {
  let session: BehaviorSubject<boolean>;
  let events: Subject<NavigationEnd>;
  let router: { url: string; events: Subject<NavigationEnd>; currentNavigation: () => unknown };
  let legal: jasmine.SpyObj<LegalService>;
  let modal: jasmine.SpyObj<ModalService>;
  let refs: ModalRef[];
  let service: LegalAcceptanceService;
  let cleared: boolean;

  const navigate = (url: string) => {
    router.url = url;
    events.next(new NavigationEnd(1, url, url));
  };
  const begin = (authenticated = true) => {
    session = new BehaviorSubject(authenticated);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated$: session, isLogged: () => session.value } },
        { provide: LegalService, useValue: legal },
        { provide: ModalService, useValue: modal },
        { provide: Router, useValue: router },
      ],
    });
    service = TestBed.inject(LegalAcceptanceService);
    service.start();
    cleared = false;
    service.cleared$.subscribe(() => cleared = true);
  };

  beforeEach(() => {
    events = new Subject();
    router = { url: '/', events, currentNavigation: () => null };
    refs = [];
    legal = jasmine.createSpyObj<LegalService>('LegalService', ['getMyPending', 'accept']);
    legal.getMyPending.and.returnValue(of(PENDING));
    legal.accept.and.returnValue(of(undefined));
    modal = jasmine.createSpyObj<ModalService>('ModalService', ['open']);
    modal.open.and.callFake((() => {
      const ref = new ModalRef(() => {});
      refs.push(ref);
      return ref;
    }) as never);
  });

  it('asks an account with pending documents, once', () => {
    begin();
    navigate('/media');
    expect(modal.open).toHaveBeenCalledTimes(1);
    expect(cleared).toBeFalse();
  });

  it('asks right after sign-in, which is how a Google account arrives', () => {
    begin(false);
    expect(legal.getMyPending).not.toHaveBeenCalled();
    session.next(true);
    expect(modal.open).toHaveBeenCalledTimes(1);
  });

  it('stays out of the way when everything is accepted', () => {
    legal.getMyPending.and.returnValue(of([]));
    begin();
    expect(modal.open).not.toHaveBeenCalled();
    expect(cleared).toBeTrue();
  });

  it('steps aside on the legal pages and comes back when leaving without accepting', () => {
    begin();
    navigate('/termos-de-uso');
    let closed = false;
    refs[0].closed.subscribe({ complete: () => closed = true });
    expect(closed).toBeTrue();
    expect(cleared).toBeFalse();
    navigate('/');
    expect(modal.open).toHaveBeenCalledTimes(2);
  });

  it('steps aside on the profile, so the account can be deleted without accepting, and comes back after', () => {
    begin();
    let closed = false;
    refs[0].closed.subscribe({ complete: () => closed = true });
    navigate('/perfil');
    expect(closed).toBeTrue();
    expect(cleared).toBeFalse();
    navigate('/');
    expect(modal.open).toHaveBeenCalledTimes(2);
  });

  it('does not ask over a legal page that is still opening', () => {
    router.currentNavigation = () => ({ extractedUrl: '/termos-de-uso?x=1' });
    begin();
    expect(modal.open).not.toHaveBeenCalled();
  });

  it('closes when another tab already accepted the new version', () => {
    begin();
    legal.getMyPending.and.returnValue(of([]));
    let closed = false;
    refs[0].closed.subscribe({ complete: () => closed = true });
    service.load();
    expect(closed).toBeTrue();
    expect(cleared).toBeTrue();
  });

  it('sends the versions on screen and does not ask again', () => {
    begin();
    service.accept().subscribe();
    expect(legal.accept).toHaveBeenCalledOnceWith(PENDING);
    refs[0].close();
    navigate('/media');
    expect(modal.open).toHaveBeenCalledTimes(1);
    expect(cleared).toBeTrue();
  });

  it('lets the app run when the check fails, and tries again on the next navigation', () => {
    legal.getMyPending.and.returnValue(throwError(() => ({ status: 0 })));
    begin();
    expect(modal.open).not.toHaveBeenCalled();
    expect(cleared).toBeTrue();
    legal.getMyPending.and.returnValue(of(PENDING));
    navigate('/media');
    expect(modal.open).toHaveBeenCalledTimes(1);
  });

  it('forgets everything on sign-out', () => {
    begin();
    session.next(false);
    expect(service.pending()).toBeNull();
    navigate('/login');
    expect(modal.open).toHaveBeenCalledTimes(1);
    expect(legal.getMyPending).toHaveBeenCalledTimes(1);
  });
});
