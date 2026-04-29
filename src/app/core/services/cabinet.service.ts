import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';

export interface CabinetGameApi { id: string; name: string; pathology: string; cabinetId: string; }
export interface CabinetApi { id: string; name: string | null; address: string | null; street: string | null; postalCode: string | null; city: string | null; country: string | null; latitude: number | null; longitude: number | null; practitionerId: string; charter: string | null; games: CabinetGameApi[]; }
export interface CreateCabinetBody { name?: string; address?: string; street?: string; postalCode?: string; city?: string; country?: string; latitude?: number; longitude?: number; }
export interface UpdateCabinetBody extends CreateCabinetBody { charter?: string | null; }
export interface CreateCabinetGameBody { name: string; pathology: string; }
export interface UpdateCabinetGameBody { name?: string; pathology?: string; }

@Injectable({ providedIn: 'root' })
export class CabinetService {
  constructor(private readonly http: HttpClient) {}
  getAll(): Observable<CabinetApi[]> { return this.http.get<CabinetApi[]>(`${API_URL}/cabinets`); }
  getOne(id: string): Observable<CabinetApi> { return this.http.get<CabinetApi>(`${API_URL}/cabinets/${id}`); }
  create(body: CreateCabinetBody): Observable<CabinetApi> { return this.http.post<CabinetApi>(`${API_URL}/cabinets`, body); }
  update(id: string, body: UpdateCabinetBody): Observable<CabinetApi> { return this.http.patch<CabinetApi>(`${API_URL}/cabinets/${id}`, body); }
  remove(id: string): Observable<void> { return this.http.delete<void>(`${API_URL}/cabinets/${id}`); }
  addGame(cabinetId: string, body: CreateCabinetGameBody): Observable<CabinetGameApi> { return this.http.post<CabinetGameApi>(`${API_URL}/cabinets/${cabinetId}/games`, body); }
  updateGame(cabinetId: string, gameId: string, body: UpdateCabinetGameBody): Observable<CabinetGameApi> { return this.http.patch<CabinetGameApi>(`${API_URL}/cabinets/${cabinetId}/games/${gameId}`, body); }
  removeGame(cabinetId: string, gameId: string): Observable<void> { return this.http.delete<void>(`${API_URL}/cabinets/${cabinetId}/games/${gameId}`); }
}
