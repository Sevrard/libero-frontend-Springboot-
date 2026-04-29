import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface PatientApi { id: string; firstName: string; lastName: string; phone?: string; email?: string; practitionerId?: string; practitioner?: { id: string; name: string }; pathology?: string; numeroSecu?: string; dateNaissance?: string; address?: string; latitude?: number; longitude?: number; distanceToCabinetKm?: number | null; dateSortieHopital?: string | null; schoolClass?: string | null; school?: string | null; plannedSessionsCount?: number | null; assuredSessionsCount?: number | null; cancelledWithJustifCount?: number | null; prevenueNonJustifieeCount?: number | null; nonPrevenueCount?: number | null; }
export interface CreatePatientBody { firstName: string; lastName: string; phone?: string; email?: string; practitionerId?: string; pathology?: string; numeroSecu?: string; dateNaissance?: string; address?: string; latitude?: number; longitude?: number; dateSortieHopital?: string; schoolClass?: string; school?: string; }
export interface UpdatePatientBody extends Partial<CreatePatientBody> {}
@Injectable({ providedIn: 'root' })
export class PatientService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<PatientApi[]> { return this.http.get<PatientApi[]>(`${API_URL}/patients`); }
  getOne(id: string): Observable<PatientApi> { return this.http.get<PatientApi>(`${API_URL}/patients/${id}`); }
  create(body: CreatePatientBody): Observable<PatientApi> { return this.http.post<PatientApi>(`${API_URL}/patients`, body); }
  update(id: string, body: UpdatePatientBody): Observable<PatientApi> { return this.http.patch<PatientApi>(`${API_URL}/patients/${id}`, body); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/patients/${id}`); }
}
