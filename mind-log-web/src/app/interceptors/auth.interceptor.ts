import {HttpErrorResponse, HttpInterceptorFn} from '@angular/common/http';
import {inject} from "@angular/core";
import {TokenService} from "../services/token.service";
import {AuthService} from "../services/auth.service";
import {catchError, switchMap, throwError} from "rxjs";
import {AuthenticationResponse} from "../models/auth/authentication-response.interface";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenEndpoint = 'v1/auth/token';
  const refreshTokenEndpoint = 'v1/auth/refresh-token';
  // Público: com um token vencido junto, a API responderia 401 a quem só quer ler.
  const legalDocumentsEndpoint = 'v1/legal/documents';
  const tokenService = inject(TokenService)
  const authService = inject(AuthService);

  const accessToken = tokenService.getAccessToken();

  if (accessToken && !req.url.includes(refreshTokenEndpoint) && !req.url.includes(tokenEndpoint) && !req.url.includes(legalDocumentsEndpoint)) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${accessToken}` }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !req.url.includes(refreshTokenEndpoint) && !req.url.includes(tokenEndpoint)) {
        return authService.refreshToken().pipe(
          // Só a renovação decide o fim da sessão: por isso este catchError vem antes do switchMap.
          // Depois dele, um 422 ou uma queda de rede no pedido refeito também deslogava e apagava o formulário.
          catchError((refreshError) => {
            if (refusedByServer(refreshError)) authService.expireSession();
            return throwError(() => refreshError);
          }),
          switchMap((authResponse: AuthenticationResponse) => {
            tokenService.setAccessToken(authResponse.accessToken);
            const clonedRequest = req.clone({
              setHeaders: { Authorization: `Bearer ${authResponse.accessToken}` },
            });
            return next(clonedRequest);
          })
        );
      }
      return throwError(() => error);
    })
  );

};

/** Sem rede (0) ou com a API fora do ar (5xx), o token de renovação ainda pode valer: a sessão continua. */
function refusedByServer(error: { status: number }): boolean {
  return error.status >= 400 && error.status < 500;
}
