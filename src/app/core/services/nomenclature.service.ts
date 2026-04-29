import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface NomenclatureUpdateResult { inserted: number; updated: number; total: number; actes?: Array<{ code_acte: string; coefficient: number; libelle: string; practitioner_id?: string | null }>; error?: string; }
export interface ActesListResponse { default: Array<{ code_acte: string; coefficient: number; libelle: string }>; own: Array<{ code_acte: string; coefficient: number; libelle: string; practitioner_id: string }>; }
@Injectable({ providedIn: 'root' })
export class NomenclatureService {
  constructor(private readonly http: HttpClient) {}
  update(): Observable<NomenclatureUpdateResult> { return this.http.post<NomenclatureUpdateResult>(`${API_URL}/nomenclature/update`, {}); }
  createActe(data: { code_acte: string; coefficient: number; libelle: string }): Observable<{ code_acte: string; coefficient: number; libelle: string }> { return this.http.post<{ code_acte: string; coefficient: number; libelle: string }>(`${API_URL}/nomenclature/actes`, data); }
  importCsv(csv: string): Observable<NomenclatureUpdateResult> { return this.http.post<NomenclatureUpdateResult>(`${API_URL}/nomenclature/actes/import`, { csv }); }
  deleteActe(codeActe: string): Observable<void> { return this.http.delete<void>(`${API_URL}/nomenclature/actes/${encodeURIComponent(codeActe)}`); }
  getActes(): Observable<ActesListResponse> { return this.http.get<ActesListResponse>(`${API_URL}/nomenclature/actes`); }
}
