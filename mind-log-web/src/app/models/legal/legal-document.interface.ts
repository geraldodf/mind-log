export type LegalDocumentType = 'TERMS_OF_USE' | 'PRIVACY_POLICY';

/** Documento e versão: o que o aceite registra. */
export interface AcceptedDocument {
  type: LegalDocumentType;
  version: string;
}

export interface LegalDocument extends AcceptedDocument {
  titleEn: string;
  titlePt: string;
  /** HTML. */
  contentEn: string;
  contentPt: string;
}
