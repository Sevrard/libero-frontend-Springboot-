import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/services';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4">
      <!-- Logo -->
      <div class=" flex justify-center">
        <img
          src="/logos/logo.png"
          alt="Libero"
          class="h-60 w-auto"
        />
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-600 dark:bg-slate-800 sm:p-8">
        <h1 class="text-xl font-semibold text-slate-900 dark:text-white">Connexion</h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Accédez à votre espace praticien.</p>

        <form (ngSubmit)="submit()" class="mt-6 space-y-4">
          <label class="block">
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Email</span>
            <input
              type="email"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              [ngModel]="email()"
              (ngModelChange)="email.set($event)"
              name="email"
              required
              autocomplete="email"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Mot de passe</span>
            <input
              type="password"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              [ngModel]="password()"
              (ngModelChange)="password.set($event)"
              name="password"
              required
              autocomplete="current-password"
            />
          </label>

          @if (errorMessage()) {
            <p class="text-sm text-red-600 dark:text-red-400">{{ errorMessage() }}</p>
          }

          <button
            type="submit"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            [disabled]="submitting()"
          >
            @if (submitting()) {
              Connexion…
            } @else {
              Se connecter
            }
          </button>

          <div class="relative my-4">
            <span class="absolute inset-0 flex items-center">
              <span class="w-full border-t border-slate-200 dark:border-slate-600"></span>
            </span>
            <span class="relative flex justify-center text-xs uppercase text-slate-500 dark:text-slate-400">
              <span class="bg-white px-2 dark:bg-slate-800">ou</span>
            </span>
          </div>

          <a
            [href]="authService.getGoogleAuthUrl()"
            class="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Se connecter avec Google
          </a>
        </form>

        <p class="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          Pas encore de compte ?
          <a routerLink="/register" class="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">S'inscrire</a>
        </p>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  email = signal('');
  password = signal('');
  submitting = signal(false);
  errorMessage = signal('');

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (this.submitting()) return;
    this.errorMessage.set('');
    this.submitting.set(true);
    this.authService.login(this.email(), this.password()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/recap']);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err?.error?.message ?? err?.message ?? 'Email ou mot de passe incorrect.';
        this.errorMessage.set(typeof msg === 'string' ? msg : 'Email ou mot de passe incorrect.');
      },
    });
  }
}
