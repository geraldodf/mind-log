import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { en } from '../i18n/en';
import { pt } from '../i18n/pt';

export type Lang = 'en' | 'pt';

const TRANSLATIONS: Record<Lang, Record<string, string>> = { en, pt };

@Injectable({ providedIn: 'root' })
export class I18nService {
  private currentLang = new BehaviorSubject<Lang>(this.getSaved());

  lang$ = this.currentLang.asObservable();

  constructor() {
    // O leitor de tela e o navegador leem o idioma daqui.
    this.lang$.subscribe(lang => document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en');
  }

  get current(): Lang { return this.currentLang.value; }

  t(key: string): string {
    return TRANSLATIONS[this.current][key] ?? key;
  }

  /** Existe tradução para a chave? (para escolher entre texto específico e genérico) */
  has(key: string): boolean {
    return key in TRANSLATIONS[this.current];
  }

  translateName(name: string): string {
    return TRANSLATIONS[this.current][`sys.${name}`] ?? name;
  }

  setLang(lang: Lang): void {
    this.currentLang.next(lang);
    localStorage.setItem('lang', lang);
  }

  toggle(): void {
    this.setLang(this.current === 'en' ? 'pt' : 'en');
  }

  private getSaved(): Lang {
    const saved = localStorage.getItem('lang');
    return (saved === 'en' || saved === 'pt') ? saved : 'en';
  }
}
