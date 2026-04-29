import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface RecapPatientLine { patientId: string; patientName: string; appointmentAt: string; lastSessionNote: string | null; currentSessionNote: string | null; }
export interface RecapSheet { forDate: string; generatedAt: string; byPractitioner: Array<{ practitionerId: string; practitionerName: string; patients: RecapPatientLine[] }>; }
@Injectable({ providedIn: 'root' })
export class RecapService { constructor(private readonly http: HttpClient) {} getToday(): Observable<RecapSheet> { return this.http.get<RecapSheet>(`${API_URL}/recap/today`); } }
