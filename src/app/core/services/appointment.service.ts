import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';

export interface AppointmentApi { id: string; startAt: string; endAt: string; status: string; patientId: string; practitionerId: string; appointmentReasonId?: string | null; acteOrthophonieCode?: string | null; lettreCleAtCreation?: number | string | null; tarifCents?: number | null; locationType?: string; baseForfaitType?: string | null; baseForfaitCents?: number | null; ikCents?: number | null; totalCents?: number | null; motifColor?: string | null; motifName?: string | null; patient?: { firstName: string; lastName: string; phone?: string | null }; practitioner?: { name: string }; appointmentReason?: { id: string; name: string; color: string } | null; cancellationReason?: string | null; cancellationCategory?: string | null; sessionNote?: { id: string; content: string; goals?: string | null } | null; }
export interface UpdateAppointmentBody { startAt?: string; endAt?: string; status?: string; patientId?: string; practitionerId?: string; appointmentReasonId?: string | null; acteOrthophonieCode?: string | null; lettreCleAtCreation?: number | null; tarifCents?: number | null; locationType?: 'cabinet' | 'deplacement'; cancellationReason?: string; cancellationCategory?: string; smsMotifId?: string; baseForfaitType?: 'IFS' | 'IFN' | 'IFD'; baseForfaitCents?: number | null; ikCents?: number | null; }
export interface CreateAppointmentBody { startAt: string; endAt: string; patientId: string; practitionerId: string; status?: string; appointmentReasonId?: string; acteOrthophonieCode?: string; lettreCleAtCreation?: number; tarifCents?: number; locationType?: 'cabinet' | 'deplacement'; baseForfaitType?: 'IFS' | 'IFN' | 'IFD'; baseForfaitCents?: number; ikCents?: number; motifColor?: string; motifName?: string; }

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<AppointmentApi[]> { return this.http.get<AppointmentApi[]>(`${API_URL}/appointments`); }
  create(body: CreateAppointmentBody): Observable<AppointmentApi> { return this.http.post<AppointmentApi>(`${API_URL}/appointments`, body); }
  update(id: string, body: UpdateAppointmentBody): Observable<AppointmentApi> { return this.http.patch<AppointmentApi>(`${API_URL}/appointments/${id}`, body); }
  cancelDay(date: string): Observable<{ cancelled: number; queued: number }> { return this.http.post<{ cancelled: number; queued: number }>(`${API_URL}/appointments/cancel-day`, { date }); }
  fillCancelledSlot(appointmentId: string): Observable<{ proposedTo: string | null }> { return this.http.post<{ proposedTo: string | null }>(`${API_URL}/appointments/${appointmentId}/fill-cancelled-slot`, {}); }
  getForPatient(patientId: string): Observable<AppointmentApi[]> { return this.http.get<AppointmentApi[]>(`${API_URL}/appointments/patient/${patientId}`); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/appointments/${id}`); }
}
