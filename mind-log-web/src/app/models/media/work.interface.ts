import { MediaType } from './media-type.interface';

/** Idiomas em que uma obra do catálogo tem nome. O canônico não tem idioma declarado. */
export type TitleLanguage = 'PT_BR' | 'EN' | 'JA';

export interface WorkTitle {
  language: TitleLanguage;
  title: string;
}

/** O mínimo para resolver o nome de uma obra num idioma (ver o pipe `workTitle`). */
export interface WorkTitleSource {
  canonicalTitle: string;
  titles: WorkTitle[];
}

/** A obra como ela vem dentro de uma entrada da biblioteca. */
export interface WorkSummary extends WorkTitleSource {
  id: number;
  releaseYear: number | null;
  nextReleaseDate: string | null;
}

/** A obra do catálogo, com o tipo de mídia a que pertence. */
export interface Work extends WorkSummary {
  mediaType: MediaType;
  originalLanguage: string | null;
}

export interface WorkSaveDTO {
  mediaTypeId: number;
  canonicalTitle: string;
  originalLanguage?: string | null;
  releaseYear?: number | null;
  nextReleaseDate?: string | null;
  titles?: WorkTitle[];
}

/** O que uma parte de uma obra é: a tela monta o rótulo a partir disto e do número. */
export type WorkPartKind = 'SEASON' | 'VOLUME' | 'PART';

/** Temporada, volume ou parte de uma obra, com quando foi. */
export interface WorkPart {
  id: number;
  kind: WorkPartKind;
  position: number;
  name: string | null;
  startDate: string | null;
  endDate: string | null;
}

/** Uma obra como ela aparece na lista de uma coleção. */
export interface CollectionItem extends WorkTitleSource {
  workId: number;
  mediaTypeName: string;
  releaseYear: number | null;
  position: number;
}

/** Saga, trilogia ou franquia, com as obras na ordem dela. */
export interface MediaCollection {
  id: number;
  canonicalName: string;
  titles: WorkTitle[];
  works: CollectionItem[];
}

/** A obra com o histórico dela: o que a tela de detalhe mostra. */
export interface WorkDetail {
  work: Work;
  parts: WorkPart[];
  collections: MediaCollection[];
}

/** O que o enriquecimento por IA preencheu. `filled` traz os nomes dos campos que estavam vazios. */
export interface EnrichmentResult {
  work: Work;
  filled: string[];
  fromCache: boolean;
}

/** Se a IA existe neste ambiente e quanto resta do limite de quem perguntou. */
export interface EnrichmentQuota {
  enabled: boolean;
  remaining: number;
  dailyLimit: number;
}
