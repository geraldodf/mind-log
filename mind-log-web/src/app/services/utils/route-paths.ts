import {Router} from '@angular/router';

/** Termos de Uso e Política de Privacidade. */
export const LEGAL_PATHS = ['/termos-de-uso', '/politica-de-privacidade'];

/** Telas que abrem sem sessão: o fim da sessão não tira ninguém delas. */
export const PUBLIC_PATHS = ['/login', '/auth/sign-up', ...LEGAL_PATHS];

/** Caminho da tela, sem query nem fragmento. Com navegação em curso, o da tela de destino. */
export function targetPath(router: Router): string {
  const navigation = router.currentNavigation();
  const url = navigation ? (navigation.finalUrl ?? navigation.extractedUrl).toString() : router.url;
  return url.split(/[?#]/)[0];
}
