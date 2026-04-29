import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';

export interface AppointmentReasonApi {
  id: string; name: string; color: string; durationMinutes: number; isOnline: boolean; hasComment: boolean;
  practitionerId?: string | null; sourceDefaultId?: string | null;
}
export interface DefaultAppointmentReasonApi { id: string; name: string; color: string; durationMinutes: number; isOnline: boolean; hasComment: boolean; }
export interface AppointmentReasonsListResponse { default: DefaultAppointmentReasonApi[]; own: AppointmentReasonApi[]; }
export interface CreateAppointmentReasonBody { name: string; color?: string; durationMinutes?: number; isOnline?: boolean; hasComment?: boolean; }
export interface UpdateAppointmentReasonBody { name?: string; color?: string; durationMinutes?: number; isOnline?: boolean; hasComment?: boolean; }

@Injectable({ providedIn: 'root' })
export class AppointmentReasonService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<AppointmentReasonsListResponse> { return this.http.get<AppointmentReasonsListResponse>(`${API_URL}/appointment-reasons`); }
  getOne(id: string): Observable<AppointmentReasonApi> { return this.http.get<AppointmentReasonApi>(`${API_URL}/appointment-reasons/${id}`); }
  create(body: CreateAppointmentReasonBody): Observable<AppointmentReasonApi> { return this.http.post<AppointmentReasonApi>(`${API_URL}/appointment-reasons`, body); }
  update(id: string, body: UpdateAppointmentReasonBody): Observable<AppointmentReasonApi> { return this.http.patch<AppointmentReasonApi>(`${API_URL}/appointment-reasons/${id}`, body); }
  delete(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/appointment-reasons/${id}`); }
}
