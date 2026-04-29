import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay, tap } from 'rxjs';
import { API_URL } from '../api-url';
export interface SchoolHolidayPeriod { start: Date; end: Date; name: string; }
@Injectable({ providedIn: 'root' })
export class SchoolHolidaysService {
  private cache = new Map<string, Observable<SchoolHolidayPeriod[]>>();
  constructor(private readonly http: HttpClient) {}
  getHolidays(zone: 'A' | 'B' | 'C' | 'Corse', startYear: number, endYear: number): Observable<SchoolHolidayPeriod[]> {
    const key = `${zone}-${startYear}-${endYear}`;
    if (!this.cache.has(key)) {
      const query = new URLSearchParams({ zone, startYear: String(startYear), endYear: String(endYear) }).toString();
      this.cache.set(key, this.http.get<Array<{ start: string; end: string; name: string }>>(`${API_URL}/school-holidays?${query}`).pipe(map((list) => (list || []).map((p) => ({ start: new Date(p.start), end: new Date(p.end), name: p.name || 'Vacances' }))), shareReplay(1)));
    }
    return this.cache.get(key)!;
  }
  syncFromGouv(): Observable<{ count: number }> { return this.http.post<{ count: number }>(`${API_URL}/school-holidays/sync`, {}).pipe(tap(() => this.cache.clear())); }
}
