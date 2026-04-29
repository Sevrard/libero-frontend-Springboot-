import { Injectable, signal, effect } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class DarkModeService {
  readonly isDark = signal<boolean>(this.loadInitial());
  constructor() { this.applyTheme(this.isDark()); effect(() => this.applyTheme(this.isDark())); }
  toggle(): void { this.isDark.update((v) => !v); }
  private applyTheme(dark: boolean): void { if (dark) { document.documentElement.classList.add('dark'); localStorage.setItem('libero-theme', 'dark'); } else { document.documentElement.classList.remove('dark'); localStorage.setItem('libero-theme', 'light'); } }
  private loadInitial(): boolean { const stored = localStorage.getItem('libero-theme'); if (stored === 'dark') return true; if (stored === 'light') return false; return window.matchMedia('(prefers-color-scheme: dark)').matches; }
}
