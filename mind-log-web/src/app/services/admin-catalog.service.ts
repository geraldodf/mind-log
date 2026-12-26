import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { EnrichmentResult, MediaCollection, Work, WorkPart, WorkSaveDTO } from '../models/media/work.interface';
import { Pageable } from '../models/util/pageable.interface';

/** Uma obra na lista do admin: o bastante para varrer o catálogo e achar duplicata. */
export interface WorkAdmin {
  id: number;
  canonicalTitle: string;
  mediaTypeName: string;
  releaseYear: number | null;
  nextReleaseDate: string | null;
  entryCount: number;
  partCount: number;
  collectionCount: number;
}

/** O que a fusão moveu. `usersWithBothWorks` é o aviso: essas pessoas ficaram com duas entradas. */
export interface WorkMergeResult {
  keptWorkId: number;
  movedEntries: number;
  movedCollectionLinks: number;
  movedParts: number;
  usersWithBothWorks: number;
}

export interface CollectionSaveDTO {
  canonicalName: string;
  titles: { language: string; title: string }[];
  workIds: number[];
}

/** O catálogo pelo lado do admin. Todas as rotas exigem o papel de admin na API. */
@Injectable({ providedIn: 'root' })
export class AdminCatalogService {
  private readonly http = inject(HttpClient);
  private readonly BASE = `${environment.apiPath}/v1/admin/catalog`;

  listWorks(term: string, page: number, size = 20) {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (term.trim()) params = params.set('term', term.trim());
    return this.http.get<Pageable<WorkAdmin>>(`${this.BASE}/works`, { params });
  }

  updateWork(id: number, dto: WorkSaveDTO) {
    return this.http.put<Work>(`${this.BASE}/works/${id}`, dto);
  }

  deleteWork(id: number) {
    return this.http.delete<void>(`${this.BASE}/works/${id}`);
  }

  merge(id: number, targetWorkId: number) {
    return this.http.post<WorkMergeResult>(`${this.BASE}/works/${id}/merge`, { targetWorkId });
  }

  getParts(id: number) {
    return this.http.get<WorkPart[]>(`${this.BASE}/works/${id}/parts`);
  }

  replaceParts(id: number, parts: Partial<WorkPart>[]) {
    return this.http.put<WorkPart[]>(`${this.BASE}/works/${id}/parts`, parts);
  }

  listCollections(term: string, page: number, size = 20) {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (term.trim()) params = params.set('term', term.trim());
    return this.http.get<Pageable<MediaCollection>>(`${this.BASE}/collections`, { params });
  }

  updateCollection(id: number, dto: CollectionSaveDTO) {
    return this.http.put<MediaCollection>(`${this.BASE}/collections/${id}`, dto);
  }

  /** O lote do admin: uma chamada ao modelo por obra, no máximo 20 por vez. */
  enrichBatch(workIds: number[]) {
    return this.http.post<EnrichmentResult[]>(`${this.BASE}/enrich`, { workIds });
  }

  deleteCollection(id: number) {
    return this.http.delete<void>(`${this.BASE}/collections/${id}`);
  }
}
