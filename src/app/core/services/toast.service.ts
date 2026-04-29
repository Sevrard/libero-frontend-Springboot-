import { Injectable, signal, computed } from '@angular/core';
export interface ToastAction { label: string; callback: () => void; }
export interface ToastItem { id: string; message: string; action?: ToastAction; }
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<ToastItem[]>([]);
  readonly toasts = computed(() => this.items());
  private generateId(): string { return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
  show(message: string, action?: ToastAction): string { const id = this.generateId(); this.items.update((list) => [...list, { id, message, action }]); return id; }
  dismiss(id: string): void { this.items.update((list) => list.filter((t) => t.id !== id)); }
  dismissAll(): void { this.items.set([]); }
}
