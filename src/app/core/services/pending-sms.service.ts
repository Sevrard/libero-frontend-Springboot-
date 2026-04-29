import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../api-url';
export interface PendingSmsApi { id: string; practitionerId: string; patientId: string | null; patientFirstName: string; patientLastName: string; phone: string | null; body: string; createdAt: string; }
@Injectable({ providedIn: 'root' })
export class PendingSmsService {
  private readonly countSignal = signal(0);
  readonly pendingCount = this.countSignal.asReadonly();
  constructor(private readonly http: HttpClient) {}
  getList(): Observable<PendingSmsApi[]> { return this.http.get<PendingSmsApi[]>(`${API_URL}/pending-sms`); }
  getCount(): Observable<number> { return this.http.get<number>(`${API_URL}/pending-sms/count`).pipe(tap((c) => this.countSignal.set(c))); }
  refreshCount(): void { this.http.get<number>(`${API_URL}/pending-sms/count`).subscribe((c) => this.countSignal.set(c)); }
  remove(id: string): Observable<{ id: string }> { return this.http.delete<{ id: string }>(`${API_URL}/pending-sms/${id}`).pipe(tap(() => this.refreshCount())); }
  createBirthdayTemplate(patientId: string): Observable<PendingSmsApi> { return this.http.post<PendingSmsApi>(`${API_URL}/pending-sms/birthday-template`, { patientId }).pipe(tap(() => this.refreshCount())); }
}
