import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { TokenService } from '../services/token.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor with an expired session', () => {
  let http: HttpTestingController;
  let router: { url: string; currentNavigation: () => unknown; navigateByUrl: jasmine.Spy };
  let tokens: jasmine.SpyObj<TokenService>;

  const failWith401 = (url: string) => {
    TestBed.inject(HttpClient).get(url).subscribe({ error: () => {} });
    http.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(r => r.url.includes('refresh-token')).flush(null, { status: 401, statusText: 'Unauthorized' });
  };

  beforeEach(() => {
    router = { url: '/', currentNavigation: () => null, navigateByUrl: jasmine.createSpy() };
    tokens = jasmine.createSpyObj<TokenService>('TokenService', ['getAccessToken', 'getRefreshToken', 'clearTokens']);
    tokens.getAccessToken.and.returnValue('expired');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
        JwtHelperService,
        { provide: TokenService, useValue: tokens },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the public documents without the token', () => {
    TestBed.inject(HttpClient).get('/v1/legal/documents/TERMS_OF_USE').subscribe();
    expect(http.expectOne('/v1/legal/documents/TERMS_OF_USE').request.headers.has('Authorization')).toBeFalse();
  });

  for (const path of ['/termos-de-uso', '/politica-de-privacidade', '/auth/sign-up']) {
    it(`ends the session and stays on ${path}`, () => {
      router.url = path;
      failWith401('/v1/notifications/unread-count');
      expect(tokens.clearTokens).toHaveBeenCalled();
      expect(TestBed.inject(AuthService).isAuthenticated()).toBeFalse();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  }

  it('stays when the public page is still opening', () => {
    router.currentNavigation = () => ({ extractedUrl: '/termos-de-uso' });
    failWith401('/v1/legal/me/pending');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('goes to sign-in from a page that needs a session', () => {
    router.url = '/media';
    failWith401('/v1/media');
    expect(router.navigateByUrl).toHaveBeenCalledOnceWith('login');
  });
});
