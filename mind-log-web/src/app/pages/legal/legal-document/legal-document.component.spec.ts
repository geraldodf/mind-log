import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LegalDocument } from '../../../models/legal/legal-document.interface';
import { AuthService } from '../../../services/auth.service';
import { I18nService } from '../../../services/i18n.service';
import { LegalAcceptanceService } from '../../../services/legal-acceptance.service';
import { LegalService } from '../../../services/legal.service';
import { LegalDocumentComponent } from './legal-document.component';

const DOCUMENT: LegalDocument = {
  type: 'PRIVACY_POLICY',
  version: '2026-12-22',
  titleEn: 'MindLog Privacy Policy',
  titlePt: 'Política de Privacidade do MindLog',
  contentEn: '<h2>1. Who takes care of your data</h2>',
  contentPt: '<h2>1. Quem cuida dos seus dados</h2>',
};

describe('LegalDocumentComponent', () => {
  let fixture: ComponentFixture<LegalDocumentComponent>;
  let legal: jasmine.SpyObj<LegalService>;
  let savedLang: string | null;

  const text = () => (fixture.nativeElement as HTMLElement).textContent;

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    legal = jasmine.createSpyObj<LegalService>('LegalService', ['getByType']);
    legal.getByType.and.returnValue(of(DOCUMENT));
    TestBed.configureTestingModule({
      imports: [LegalDocumentComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { type: 'PRIVACY_POLICY' } } } },
        { provide: AuthService, useValue: { isAuthenticated: signal(false) } },
        { provide: LegalAcceptanceService, useValue: { pending: signal(null) } },
        { provide: LegalService, useValue: legal },
      ],
    });
    TestBed.inject(I18nService).setLang('pt');
    fixture = TestBed.createComponent(LegalDocumentComponent);
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('shows the document of the route in the language of the app, without a session', () => {
    fixture.detectChanges();
    expect(legal.getByType).toHaveBeenCalledOnceWith('PRIVACY_POLICY');
    expect(text()).toContain('Política de Privacidade do MindLog');
    expect(text()).toContain('1. Quem cuida dos seus dados');
  });

  it('switches the text with the language', () => {
    fixture.detectChanges();
    fixture.componentInstance.setLang('en');
    fixture.detectChanges();
    expect(text()).toContain('1. Who takes care of your data');
    expect(text()).not.toContain('Quem cuida');
  });

  it('says it failed and loads again', () => {
    legal.getByType.and.returnValue(throwError(() => ({ status: 0 })));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-load-error')).not.toBeNull();
    legal.getByType.and.returnValue(of(DOCUMENT));
    fixture.componentInstance.load();
    fixture.detectChanges();
    expect(text()).toContain('1. Quem cuida dos seus dados');
  });
});
