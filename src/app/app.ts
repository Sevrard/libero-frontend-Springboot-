import { Component, signal, effect } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ToastContainerComponent } from './shared';
import { DarkModeService, AuthService, SearchService, PendingSmsService } from './core/services';

const AVATAR_STORAGE_KEY_PREFIX = 'libero_avatar_';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ToastContainerComponent,
    LucideAngularModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  avatarUrl = signal<string | null>(null);
  demoLoggingIn = signal(false);
  /** Sur mobile : sidebar en overlay, ouvert/fermé */
  sidebarOpen = signal(false);
  /** Sur desktop : sidebar réduite (icônes seules) ou complète */
  sidebarCollapsed = signal(false);

  constructor(
    readonly darkMode: DarkModeService,
    readonly auth: AuthService,
    private readonly router: Router,
    readonly searchService: SearchService,
    readonly pendingSms: PendingSmsService,
  ) {
    effect(() => {
      const p = this.auth.currentPractitioner();
      if (p?.id) {
        const url = localStorage.getItem(AVATAR_STORAGE_KEY_PREFIX + p.id);
        this.avatarUrl.set(url);
        this.pendingSms.refreshCount();
      } else {
        this.avatarUrl.set(null);
      }
    });
  }

  triggerAvatarChange(input: HTMLInputElement): void {
    input.click();
  }

  onSearchInput(value: string): void {
    this.searchService.setQuery(value);
    this.router.navigate(['/patients'], { queryParams: value ? { q: value } : {} });
  }

  loginDemo(): void {
    if (this.demoLoggingIn()) return;
    this.demoLoggingIn.set(true);
    const candidates = [
      { email: 'demo@libero.dev', password: 'password123' }, // backend2 seed
      { email: 'demo@libero.com', password: 'libero' },      // legacy fallback
      { email: 'demo@libero.com', password: 'demo' },        // legacy fallback
    ];

    const tryLogin = (index: number): void => {
      const creds = candidates[index];
      if (!creds) {
        this.demoLoggingIn.set(false);
        this.router.navigate(['/login'], { queryParams: { error: 'demo' } });
        return;
      }

      this.auth.login(creds.email, creds.password).subscribe({
        next: () => {
          this.demoLoggingIn.set(false);
          this.router.navigate(['/recap']);
        },
        error: () => tryLogin(index + 1),
      });
    };

    tryLogin(0);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  toggleSidebarCollapsed(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  onAvatarFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file?.type.startsWith('image/')) return;
    const p = this.auth.currentPractitioner();
    if (!p?.id) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      localStorage.setItem(AVATAR_STORAGE_KEY_PREFIX + p.id, dataUrl);
      this.avatarUrl.set(dataUrl);
    };
    reader.readAsDataURL(file);
    input.value = '';
  }
}
