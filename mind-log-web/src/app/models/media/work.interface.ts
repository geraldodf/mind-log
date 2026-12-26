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
