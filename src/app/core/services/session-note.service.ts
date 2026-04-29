import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface SessionNoteApi { id: string; content: string; goals?: string | null; appointmentId: string; }
export interface CreateSessionNoteBody { content: string; appointmentId: string; goals?: string; }
export interface UpdateSessionNoteBody { content?: string; goals?: string; }
@Injectable({ providedIn: 'root' })
export class SessionNoteService {
  constructor(private readonly http: HttpClient) {}
  create(body: CreateSessionNoteBody): Observable<SessionNoteApi> { return this.http.post<SessionNoteApi>(`${API_URL}/session-notes`, body); }
  update(id: string, body: UpdateSessionNoteBody): Observable<SessionNoteApi> { return this.http.patch<SessionNoteApi>(`${API_URL}/session-notes/${id}`, body); }
}
