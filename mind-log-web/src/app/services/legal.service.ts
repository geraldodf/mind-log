import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AcceptedDocument, LegalDocument, LegalDocumentType } from '../models/legal/legal-document.interface';

@Injectable({ providedIn: 'root' })
export class LegalService {
  private readonly BASE = `${environment.apiPath}/v1/legal`;
  private readonly http = inject(HttpClient);

  getCurrent() {
    return this.http.get<AcceptedDocument[]>(`${this.BASE}/documents`);
  }

  getByType(type: LegalDocumentType) {
    return this.http.get<LegalDocument>(`${this.BASE}/documents/${type}`);
  }

  getMyPending() {
    return this.http.get<AcceptedDocument[]>(`${this.BASE}/me/pending`);
  }

  accept(documents: AcceptedDocument[]) {
    return this.http.post<void>(`${this.BASE}/me/acceptances`, { documents });
  }
}
