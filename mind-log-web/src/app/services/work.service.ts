import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { EnrichmentQuota, EnrichmentResult, Work, WorkDetail, WorkSaveDTO } from '../models/media/work.interface';
import { Pageable } from '../models/util/pageable.interface';

@Injectable({ providedIn: 'root' })
export class WorkService {
  private readonly http = inject(HttpClient);
  private readonly BASE = `${environment.apiPath}/v1/works`;

  /** Busca pelo nome em qualquer idioma. Termo curto a API devolve vazio, sem varrer o catálogo. */
  search(term: string, mediaTypeId?: number, size = 8) {
    let params = new HttpParams().set('term', term).set('size', size.toString());
    if (mediaTypeId) params = params.set('mediaTypeId', mediaTypeId.toString());
    return this.http.get<Pageable<Work>>(this.BASE, { params });
  }

  /** A obra com as temporadas e as coleções em que ela está. */
  getDetail(id: number) {
    return this.http.get<WorkDetail>(`${this.BASE}/${id}`);
  }

  /** Se a IA existe neste ambiente e quanto resta do limite de quem pergunta. */
  enrichmentQuota() {
    return this.http.get<EnrichmentQuota>(`${this.BASE}/enrichment`);
  }

  /** Preenche com IA o que falta na obra. Só para obra que está na biblioteca de quem pede. */
  enrich(id: number) {
    return this.http.post<EnrichmentResult>(`${this.BASE}/${id}/enrich`, {});
  }

  create(dto: WorkSaveDTO) {
    return this.http.post<Work>(this.BASE, dto);
  }
}
