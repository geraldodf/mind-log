import { MediaType } from './media-type.interface';
import { Status } from './status.interface';
import { WorkSummary } from './work.interface';

export type Recommendation = 'RECOMMEND' | 'NEUTRAL' | 'NOT_RECOMMEND';
export type Visibility = 'PUBLIC' | 'PRIVATE';

export interface UserMedia {
  id: number;
  userId: number;
  /** A obra do catálogo, com os nomes em cada idioma. */
  work: WorkSummary;
  /** Nome canônico da obra. Projeção de `work`: para exibir, use o pipe `workTitle`. */
  title: string;
  mediaType: MediaType;
  status: Status;
  rating: number | null;
  feelings: string[];
  recommendation: Recommendation | null;
  startDate: string | null;
  endDate: string | null;
  nextReleaseDate: string | null;
  notes: string | null;
  review: string | null;
  visibility: Visibility;
  isFavorite: boolean;
  topRank: number | null;
  plannedOrder?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserMediaCreateDTO {
  /** Obra escolhida no catálogo. Sem ela, `title` cria (ou reusa) a obra com esse nome. */
  workId?: number | null;
  title?: string | null;
  mediaTypeId: number;
  statusId: number;
  rating?: number | null;
  feelings?: string[];
  recommendation?: Recommendation | null;
  startDate?: string | null;
  endDate?: string | null;
  nextReleaseDate?: string | null;
  notes?: string | null;
  review?: string | null;
  visibility?: Visibility;
  isFavorite?: boolean;
  topRank?: number | null;
}

export interface UserMediaUpdateDTO extends UserMediaCreateDTO {}
