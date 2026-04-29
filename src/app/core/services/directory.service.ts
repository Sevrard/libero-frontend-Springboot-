import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface DirectoryContactApi { id: string; firstName: string; lastName: string; specialty: string | null; address: string | null; street: string | null; postalCode: string | null; city: string | null; country: string | null; phone: string | null; practitionerId: string; }
export interface CreateDirectoryContactBody { firstName: string; lastName: string; specialty?: string; address?: string; street?: string; postalCode?: string; city?: string; country?: string; phone?: string; }
export interface UpdateDirectoryContactBody extends Partial<CreateDirectoryContactBody> {}
@Injectable({ providedIn: 'root' })
export class DirectoryService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<DirectoryContactApi[]> { return this.http.get<DirectoryContactApi[]>(`${API_URL}/directory`); }
  getOne(id: string): Observable<DirectoryContactApi> { return this.http.get<DirectoryContactApi>(`${API_URL}/directory/${id}`); }
  create(body: CreateDirectoryContactBody): Observable<DirectoryContactApi> { return this.http.post<DirectoryContactApi>(`${API_URL}/directory`, body); }
  update(id: string, body: UpdateDirectoryContactBody): Observable<DirectoryContactApi> { return this.http.patch<DirectoryContactApi>(`${API_URL}/directory/${id}`, body); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/directory/${id}`); }
}
