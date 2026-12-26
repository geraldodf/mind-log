import { Recommendation } from '../media/user-media.interface';
import { WorkTitle } from '../media/work.interface';

/** Entrada pública de um perfil: só o que a tela mostra, nunca anotações, review ou datas. */
export interface PublicMedia {
  id: number;
  title: string;
  /** Nomes da obra nos outros idiomas: dado do catálogo, público como ele. */
  titles: WorkTitle[];
  mediaTypeName: string;
  statusName: string;
  rating: number | null;
  feelings: string[];
  recommendation: Recommendation | null;
}

export interface PublicProfile {
  id: number;
  username: string;
  name: string;
  picture: string | null;
  followersCount: number;
  followingCount: number;
  publicMediaCount: number;
  createdAt: string;
}
