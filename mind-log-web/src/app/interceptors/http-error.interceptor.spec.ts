import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { I18nService } from '../services/i18n.service';
import { httpErrorInterceptor } from './http-error.interceptor';

describe('httpErrorInterceptor', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([httpErrorInterceptor])), provideHttpClientTesting()],
  }));

  for (const [status, key] of [[429, 'error.tooManyRequests'], [503, 'error.unavailable']] as const) {
    it(`has its own text for ${status}`, () => {
      let message = '';
      TestBed.inject(HttpClient).get('/anything').subscribe({ error: err => message = err.error });

      TestBed.inject(HttpTestingController).expectOne('/anything')
        .flush({ status, error: 'Raw text of the API.' }, { status, statusText: 'Error' });

      expect(message).toBe(TestBed.inject(I18nService).t(key));
      expect(message).not.toBe(key);
    });
  }
});
