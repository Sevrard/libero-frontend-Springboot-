import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface SmsMotifApi { id: string; name: string; practitionerId: string; sourceDefaultId?: string | null; createdAt?: string; updatedAt?: string; patterns?: SmsPatternApi[]; }
export interface SmsPatternApi { id: string; smsMotifId: string; name: string | null; body: string; practitionerId: string; sourceDefaultId?: string | null; sortOrder: number; createdAt?: string; updatedAt?: string; smsMotif?: SmsMotifApi; }
export interface CreateSmsMotifBody { name: string; }
export interface UpdateSmsMotifBody { name?: string; }
export interface CreateSmsPatternBody { smsMotifId: string; name?: string; body: string; sortOrder?: number; }
export interface UpdateSmsPatternBody { smsMotifId?: string; name?: string; body?: string; sortOrder?: number; }
@Injectable({ providedIn: 'root' })
export class SmsManagementService {
  constructor(private readonly http: HttpClient) {}
  getMotifs(): Observable<SmsMotifApi[]> { return this.http.get<SmsMotifApi[]>(`${API_URL}/sms-motifs`); }
  getMotif(id: string): Observable<SmsMotifApi> { return this.http.get<SmsMotifApi>(`${API_URL}/sms-motifs/${id}`); }
  createMotif(body: CreateSmsMotifBody): Observable<SmsMotifApi> { return this.http.post<SmsMotifApi>(`${API_URL}/sms-motifs`, body); }
  updateMotif(id: string, body: UpdateSmsMotifBody): Observable<SmsMotifApi> { return this.http.patch<SmsMotifApi>(`${API_URL}/sms-motifs/${id}`, body); }
  deleteMotif(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/sms-motifs/${id}`); }
  getPatterns(smsMotifId?: string): Observable<SmsPatternApi[]> { const params = smsMotifId ? { smsMotifId } : {}; return this.http.get<SmsPatternApi[]>(`${API_URL}/sms-patterns`, { params: params as Record<string, string> }); }
  getPattern(id: string): Observable<SmsPatternApi> { return this.http.get<SmsPatternApi>(`${API_URL}/sms-patterns/${id}`); }
  createPattern(body: CreateSmsPatternBody): Observable<SmsPatternApi> { return this.http.post<SmsPatternApi>(`${API_URL}/sms-patterns`, body); }
  updatePattern(id: string, body: UpdateSmsPatternBody): Observable<SmsPatternApi> { return this.http.patch<SmsPatternApi>(`${API_URL}/sms-patterns/${id}`, body); }
  deletePattern(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/sms-patterns/${id}`); }
  getMotifsForCancellation(): Observable<Array<{ id: string; name: string; body: string }>> { return this.http.get<Array<{ id: string; name: string; body: string }>>(`${API_URL}/sms-motifs/for-cancellation`); }
  generatePatternBody(motifName: string): Observable<{ body: string }> { return this.http.post<{ body: string }>(`${API_URL}/sms-patterns/generate`, { motifName }); }
}
