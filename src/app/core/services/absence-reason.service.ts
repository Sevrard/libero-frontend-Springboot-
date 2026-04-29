import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';

export interface AbsenceReasonApi {
  id: string;
  name: string;
  color: string;
  practitionerId?: string | null;
}

export interface CreateAbsenceReasonBody {
  name: string;
  color?: string;
}

export interface UpdateAbsenceReasonBody {
  name?: string;
  color?: string;
}

@Injectable({ providedIn: 'root' })
export class AbsenceReasonService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<AbsenceReasonApi[]> { return this.http.get<AbsenceReasonApi[]>(`${API_URL}/absence-reasons`); }
  getOne(id: string): Observable<AbsenceReasonApi> { return this.http.get<AbsenceReasonApi>(`${API_URL}/absence-reasons/${id}`); }
  create(body: CreateAbsenceReasonBody): Observable<AbsenceReasonApi> { return this.http.post<AbsenceReasonApi>(`${API_URL}/absence-reasons`, body); }
  update(id: string, body: UpdateAbsenceReasonBody): Observable<AbsenceReasonApi> { return this.http.patch<AbsenceReasonApi>(`${API_URL}/absence-reasons/${id}`, body); }
  delete(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/absence-reasons/${id}`); }
}
