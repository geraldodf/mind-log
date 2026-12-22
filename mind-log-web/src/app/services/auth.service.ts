import {inject, Injectable, signal} from '@angular/core';
import {TokenService} from "./token.service";
import {RolesEnum} from "../enums/roles.enum";
import {AccessTokenDecoded} from "../models/auth/access-token-decoded.interface";
import {HttpClient} from "@angular/common/http";
import {AuthenticationResponse} from "../models/auth/authentication-response.interface";
import {environment} from "../../environments/environment";
import {Router} from "@angular/router";
import {TokenRefreshToken} from "../models/auth/token-refresh-token.interface";
import {BehaviorSubject, catchError, tap, throwError} from "rxjs";
import {ChangePassword} from '../models/auth/change-password.interface';
import {AcceptedDocument} from '../models/legal/legal-document.interface';
import {PUBLIC_PATHS, targetPath} from './utils/route-paths';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly tokenService = inject(TokenService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly RESOURCE_PATH: string = environment.apiPath + '/v1/auth';

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(!!this.tokenService.getAccessToken());
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  /**
   * Mesmo estado, como sinal, para template. O fim de sessão pode acontecer no meio de
   * uma checagem (401 com refresh recusado, vindo do interceptor): um campo comum lido no
   * template dava NG0100; um sinal faz o Angular checar a view de novo.
   */
  private readonly authenticated = signal(!!this.tokenService.getAccessToken());
  readonly isAuthenticated = this.authenticated.asReadonly();

  signIn(username: string, password: string) {
    return this.http.post<AuthenticationResponse>(`${this.RESOURCE_PATH}/token`, { "username": username, "password": password });
  }

  register(name: string, username: string, email: string, password: string, acceptedDocuments: AcceptedDocument[]) {
    return this.http.post<void>(`${this.RESOURCE_PATH}/register`, { name, username, email, password, acceptedDocuments });
  }

  signInStoreToken(token: AuthenticationResponse): void {
    this.tokenService.setAccessToken(token.accessToken);
    this.tokenService.setRefreshToken(token.refreshToken);
    this.setAuthenticated(true);
  }

  signOut(): void {
    this.endSession();
    this.router.navigateByUrl('login');
  }

  /** Sessão que venceu sozinha: a tela pública continua aberta, as outras vão para o login. */
  expireSession(): void {
    this.endSession();
    if (!PUBLIC_PATHS.includes(targetPath(this.router))) this.router.navigateByUrl('login');
  }

  changePassword(data: ChangePassword) {
    return this.http.patch<void>(`${this.RESOURCE_PATH}/change-password`, data);
  }

  refreshToken() {
    const tokenRefreshToken: TokenRefreshToken = {
      refreshToken: this.tokenService.getRefreshToken()
    };
    return this.http.post<AuthenticationResponse>(`${this.RESOURCE_PATH}/refresh-token`, tokenRefreshToken).pipe(
      tap((res: AuthenticationResponse) => {
        this.tokenService.setAccessToken(res.accessToken);
        this.setAuthenticated(true);
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  hasRole(role: RolesEnum): boolean {
    const userRoles: RolesEnum[] = this.getUserRoles();
    return userRoles.includes(role);
  }

  hasAnyRole(roles: RolesEnum[]): boolean {
    const userRoles: RolesEnum[] = this.getUserRoles();
    return roles.some(x => userRoles.includes(x));
  }

  getUserRolesSafe(): ReadonlyArray<RolesEnum>{
    return [...(this.getUserRoles() ?? [])];
  }

  isLogged(): boolean {
    let token = this.tokenService.getAccessToken();
    return !!token;
  }

  getUsername(): string {
    const username: AccessTokenDecoded = this.tokenService.getDecodedToken();
    return username?.sub || '';
  }

  getId(): number {
    const decoded: AccessTokenDecoded = this.tokenService.getDecodedToken();
    return decoded?.id || null;
  }

  getPicture(): string | null {
    const decoded = this.tokenService.getDecodedToken();
    return decoded?.picture || null;
  }

  private endSession(): void {
    this.tokenService.clearTokens();
    this.setAuthenticated(false);
  }

  private getUserRoles(): RolesEnum[] {
    const decoded: AccessTokenDecoded | null = this.tokenService.getDecodedToken();
    return decoded?.roles || [];
  }

  private setAuthenticated(value: boolean): void {
    this.authenticated.set(value);
    this.isAuthenticatedSubject.next(value);
  }
}
