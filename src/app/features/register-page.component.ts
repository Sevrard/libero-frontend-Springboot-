import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/services';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12">
      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-600 dark:bg-slate-800 sm:p-8">
        <h1 class="text-xl font-semibold text-slate-900 dark:text-white">Inscription</h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Créez votre compte praticien.</p>

        <form (ngSubmit)="submit()" class="mt-6 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Prénom *</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                [ngModel]="firstName()"
                (ngModelChange)="firstName.set($event)"
                name="firstName"
                required
              />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Nom *</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                [ngModel]="lastName()"
                (ngModelChange)="lastName.set($event)"
                name="lastName"
                required
              />
            </label>
          </div>
          <label class="block">
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Email *</span>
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
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Mot de passe *</span>
            <input
              type="password"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              [ngModel]="password()"
              (ngModelChange)="password.set($event)"
              name="password"
              required
              minlength="6"
              autocomplete="new-password"
            />
            <span class="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">Au moins 6 caractères.</span>
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Téléphone</span>
            <input
              type="tel"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              [ngModel]="phone()"
              (ngModelChange)="phone.set($event)"
              name="phone"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Spécialité libérale *</span>
            <select
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              [ngModel]="profession()"
              (ngModelChange)="profession.set($event)"
              name="profession"
              required
            >
              <option value="" disabled>Choisir votre spécialité…</option>
              <option value="Orthophoniste">Orthophoniste</option>
              <option value="Masseur-kinésithérapeute">Masseur-kinésithérapeute</option>
              <option value="Infirmier libéral">Infirmier libéral</option>
              <option value="Psychomotricien">Psychomotricien</option>
              <option value="Ergothérapeute">Ergothérapeute</option>
              <option value="Psychologue libéral">Psychologue libéral</option>
              <option value="Diététicien">Diététicien</option>
              <option value="Pédicure-podologue">Pédicure-podologue</option>
              <option value="Orthoptiste">Orthoptiste</option>
              <option value="Ostéopathe">Ostéopathe</option>
              <option value="Sage-femme libérale">Sage-femme libérale</option>
              <option value="Autre profession paramédicale">Autre profession paramédicale</option>
            </select>
          </label>

          @if (errorMessage()) {
            <p class="text-sm text-red-600 dark:text-red-400">{{ errorMessage() }}</p>
          }

          <button
            type="submit"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            [disabled]="submitting() || !canSubmit()"
          >
            @if (submitting()) {
              Inscription…
            } @else {
              S'inscrire
            }
          </button>
        </form>

        <p class="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          Déjà un compte ?
          <a routerLink="/login" class="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Se connecter</a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterPageComponent {
  firstName = signal('');
  lastName = signal('');
  email = signal('');
  password = signal('');
  phone = signal('');
  submitting = signal(false);
  errorMessage = signal('');
  profession = signal('');

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  canSubmit(): boolean {
    return !!(
      this.firstName().trim() &&
      this.lastName().trim() &&
      this.email().trim() &&
      this.password().length >= 6 &&
      this.profession().trim()
    );
  }

  submit(): void {
    if (!this.canSubmit() || this.submitting()) return;
    this.errorMessage.set('');
    this.submitting.set(true);
    this.authService
      .register({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email: this.email().trim(),
        password: this.password(),
        phone: this.phone().trim() || undefined,
        profession: this.profession().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.router.navigate(['/recap']);
        },
        error: (err) => {
          this.submitting.set(false);
          const msg = err?.error?.message ?? err?.message ?? 'Erreur lors de l\'inscription.';
          this.errorMessage.set(typeof msg === 'string' ? msg : 'Erreur lors de l\'inscription.');
        },
      });
  }
}
