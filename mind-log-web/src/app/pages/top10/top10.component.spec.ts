import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../services/i18n.service';
import { Top10Component } from './top10.component';

describe('Top10Component', () => {
  let savedLang: string | null;

  beforeEach(() => {
    savedLang = localStorage.getItem('lang');
    TestBed.configureTestingModule({
      imports: [Top10Component],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    if (savedLang) localStorage.setItem('lang', savedLang);
    else localStorage.removeItem('lang');
  });

  it('shows the name of the work in the language of the app', () => {
    TestBed.inject(I18nService).setLang('pt');
    const fixture = TestBed.createComponent(Top10Component);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/favorites')).flush([{
      id: 1, title: 'Spirited Away', topRank: 1, feelings: [],
      work: { id: 9, canonicalTitle: 'Spirited Away', titles: [{ language: 'PT_BR', title: 'A Viagem de Chihiro' }] },
      mediaType: { id: 1, name: 'Movie' }, status: { id: 1, name: 'Completed' },
    }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('A Viagem de Chihiro');
  });
});
