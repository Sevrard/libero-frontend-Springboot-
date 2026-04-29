import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api-url';
export interface RecurringTodoItem { id: string; title: string; sortOrder: number; checkedThisMonth: boolean; }
export interface OneTimeTodoItem { id: string; title: string; isDone: boolean; createdAt: string; }
@Injectable({ providedIn: 'root' })
export class DashboardTodoService {
  constructor(private readonly http: HttpClient) {}
  getRecurring(): Observable<RecurringTodoItem[]> { return this.http.get<RecurringTodoItem[]>(`${API_URL}/dashboard-todos/recurring`); }
  createRecurring(title: string): Observable<RecurringTodoItem> { return this.http.post<RecurringTodoItem>(`${API_URL}/dashboard-todos/recurring`, { title }); }
  updateRecurring(id: string, body: { title?: string; sortOrder?: number }): Observable<RecurringTodoItem> { return this.http.patch<RecurringTodoItem>(`${API_URL}/dashboard-todos/recurring/${id}`, body); }
  removeRecurring(id: string): Observable<{ id: string }> { return this.http.delete<{ id: string }>(`${API_URL}/dashboard-todos/recurring/${id}`); }
  toggleRecurringCheck(id: string): Observable<{ checked: boolean }> { return this.http.post<{ checked: boolean }>(`${API_URL}/dashboard-todos/recurring/${id}/toggle-check`, {}); }
  getOneTime(): Observable<OneTimeTodoItem[]> { return this.http.get<OneTimeTodoItem[]>(`${API_URL}/dashboard-todos/one-time`); }
  createOneTime(title: string): Observable<OneTimeTodoItem> { return this.http.post<OneTimeTodoItem>(`${API_URL}/dashboard-todos/one-time`, { title }); }
  markOneTimeDone(id: string): Observable<OneTimeTodoItem> { return this.http.patch<OneTimeTodoItem>(`${API_URL}/dashboard-todos/one-time/${id}`, { isDone: true }); }
  removeOneTime(id: string): Observable<{ id: string }> { return this.http.delete<{ id: string }>(`${API_URL}/dashboard-todos/one-time/${id}`); }
}
