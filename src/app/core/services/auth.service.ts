import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../api-url';

export interface PractitionerAuth { id: string; email: string; name: string; phone: string | null; }
export interface AuthResponse { access_token: string; practitioner: PractitionerAuth; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'libero_token';
  private readonly userKey = 'libero_user';
  private token = signal<string | null>(this.getStoredToken());
  private user = signal<PractitionerAuth | null>(this.getStoredUser());
  currentPractitioner = computed(() => this.user());
  isLoggedIn = computed(() => !!this.token());
  constructor(private readonly http: HttpClient) {}
  register(data: { email: string; password: string; firstName: string; lastName: string; phone?: string; profession?: string }): Observable<AuthResponse> { return this.http.post<AuthResponse>(`${API_URL}/auth/register`, data).pipe(tap((res) => this.setSession(res))); }
  login(email: string, password: string): Observable<AuthResponse> { return this.http.post<AuthResponse>(`${API_URL}/auth/login`, { email, password }).pipe(tap((res) => this.setSession(res))); }
  logout(): void { localStorage.removeItem(this.tokenKey); localStorage.removeItem(this.userKey); this.token.set(null); this.user.set(null); }
  getToken(): string | null { return this.token(); }
  getGoogleAuthUrl(): string { return `${API_URL}/auth/google`; }
  setSessionFromToken(token: string): Observable<PractitionerAuth> { localStorage.setItem(this.tokenKey, token); this.token.set(token); return this.http.get<PractitionerAuth>(`${API_URL}/auth/me`).pipe(tap((p) => { this.user.set(p); localStorage.setItem(this.userKey, JSON.stringify(p)); })); }
  refreshMe(): void { const t = this.token(); if (!t) return; this.http.get<PractitionerAuth>(`${API_URL}/auth/me`).subscribe({ next: (p) => { this.user.set(p); localStorage.setItem(this.userKey, JSON.stringify(p)); }, error: () => this.logout() }); }
  private setSession(res: AuthResponse): void { localStorage.setItem(this.tokenKey, res.access_token); localStorage.setItem(this.userKey, JSON.stringify(res.practitioner)); this.token.set(res.access_token); this.user.set(res.practitioner); }
  private getStoredToken(): string | null { return localStorage.getItem(this.tokenKey); }
  private getStoredUser(): PractitionerAuth | null { try { const raw = localStorage.getItem(this.userKey); return raw ? (JSON.parse(raw) as PractitionerAuth) : null; } catch { return null; } }
}
