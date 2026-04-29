import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/services';

@Component({
  selector: 'app-auth-callback-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="flex min-h-[60vh] flex-col items-center justify-center px-4">
      @if (error()) {
        <p class="text-red-600 dark:text-red-400">{{ error() }}</p>
        <a routerLink="/login" class="mt-4 text-indigo-600 hover:underline">Retour à la connexion</a>
      } @else {
        <p class="text-slate-600 dark:text-slate-400">Connexion en cours…</p>
      }
    </div>
  `,
})
export class AuthCallbackPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  error = signal('');

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.error.set('Token manquant. Veuillez réessayer.');
      return;
    }
    this.authService.setSessionFromToken(token).subscribe({
      next: () => this.router.navigate(['/recap']),
      error: () => {
        this.error.set('Connexion échouée. Veuillez réessayer.');
      },
    });
  }
}
