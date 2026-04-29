import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  RecapService,
  PatientService,
  DashboardTodoService,
  PendingSmsService,
  SchoolHolidaysService,
  type RecurringTodoItem,
  type OneTimeTodoItem,
  type RecapSheet,
  type PatientApi,
  type SchoolHolidayPeriod,
} from '../core/services';
import type { AgendaTemplate } from '../shared/agenda-template-modal.component';

/** Lundi 00h00 de la semaine de d */
function getWeekStart(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

const TEMPLATE_STORAGE_KEY = 'libero_agenda_template';

@Component({
  selector: 'app-recap-sheet-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="min-h-screen bg-slate-50 px-4 py-6 dark:bg-slate-900 sm:px-6 sm:py-8">
      <header class="mb-6 sm:mb-8">
        <h1 class="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
          Fiche de synthèse
        </h1>
        @if (recap(); as sheet) {
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400 sm:text-base">
            {{ formatDate(sheet.forDate) }}
          </p>
        }
      </header>

      <!-- Grid 2 colonnes : gauche = timeline du jour | droite = todos + anniversaires -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <!-- Colonne gauche : timeline des séances du jour uniquement -->
        <div class="min-w-0">
          @if (loading()) {
            <div class="flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-12">
              <p class="text-slate-500 dark:text-slate-400">Chargement de la fiche…</p>
            </div>
          } @else if (error()) {
            <div class="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-800 dark:text-red-200">
              Impossible de charger la fiche. Réessayez plus tard.
            </div>
          } @else if (recap(); as sheet) {
            @if (sheet.byPractitioner.length === 0) {
              <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6">
                <p class="text-slate-500 dark:text-slate-400">Aucun rendez-vous prévu aujourd’hui.</p>
              </div>
            } @else {
              <div class="space-y-10 sm:space-y-12">
                @for (block of sheet.byPractitioner; track block.practitionerId) {
                  <section>
                    <div class="relative">
                      <div class="space-y-0">
                        @for (patient of block.patients; track patient.patientId; let i = $index) {
                          <div class="relative flex gap-4 sm:gap-6">
                            @if (i < block.patients.length - 1) {
                              <div
                                class="absolute left-[27px] top-12 bottom-0 w-px bg-slate-200 dark:bg-slate-600 sm:left-[31px]"
                                aria-hidden="true"
                              ></div>
                            }
                            <div class="relative z-10 flex shrink-0 flex-col items-center pt-0.5">
                              <span
                                class="flex h-9 w-14 items-center justify-center rounded-lg bg-indigo-600 text-xs font-semibold text-white sm:h-10 sm:w-16 sm:text-sm"
                                aria-hidden="true"
                              >
                                {{ formatTime(patient.appointmentAt) }}
                              </span>
                            </div>
                            <div class="min-w-0 flex-1 pb-6 sm:pb-8">
                              <a [routerLink]="['/patients', patient.patientId]" class="text-base font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 hover:underline sm:text-lg">
                                {{ patient.patientName }}
                              </a>
                            </div>
                          </div>
                        }
                      </div>
                    </div>
                  </section>
                }
              </div>
            }
          }
        </div>

        <!-- Colonne droite : Todo récurrente + Todo ponctuelle + Rappel vacances + Anniversaires -->
        <div class="min-w-0 flex flex-col gap-6">
          <section class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Todo récurrente
            </h2>
            <p class="mb-3 text-xs text-slate-500 dark:text-slate-400">Cochée ce mois, elle revient le mois suivant.</p>
            <div class="space-y-2">
              @for (item of recurringTodos(); track item.id) {
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-300 dark:border-slate-600 transition hover:bg-slate-100 dark:hover:bg-slate-700"
                    [class.bg-indigo-600]="item.checkedThisMonth"
                    [class.border-indigo-600]="item.checkedThisMonth"
                    [class.text-white]="item.checkedThisMonth"
                    (click)="toggleRecurring(item)"
                  >
                    @if (item.checkedThisMonth) {
                      <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    }
                  </button>
                  <span
                    class="flex-1 text-sm text-slate-900 dark:text-white"
                    [class.line-through]="item.checkedThisMonth"
                    [class.opacity-60]="item.checkedThisMonth"
                  >
                    {{ item.title }}
                  </span>
                </div>
              }
            </div>
            <div class="mt-3 flex gap-2">
              <input
                type="text"
                class="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ajouter une tâche récurrente…"
                [(ngModel)]="newRecurringTitle"
                (keydown.enter)="addRecurring()"
              />
              <button
                type="button"
                class="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
                (click)="addRecurring()"
              >
                Ajouter
              </button>
            </div>
          </section>

          @if (vacationReminder(); as vr) {
            <section class="rounded-xl border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 shadow-sm">
              <h2 class="mb-1 text-sm font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                Rappel des vacances
              </h2>
              <p class="text-sm text-amber-900 dark:text-amber-100">
                Prochaines vacances : <strong>{{ vr.name }}</strong>
              </p>
              <p class="mt-1 text-xs text-amber-900/80 dark:text-amber-100/80">
                Début le {{ vr.start | date:'EEEE d MMMM' }} — dans {{ vr.daysLeft }} jour{{ vr.daysLeft > 1 ? 's' : '' }}.
              </p>
            </section>
          }

          <section class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Todo ponctuelle
            </h2>
            <p class="mb-3 text-xs text-slate-500 dark:text-slate-400">Cochée, elle disparaît définitivement.</p>
            <div class="space-y-2">
              @for (item of oneTimeTodos(); track item.id) {
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-300 dark:border-slate-600 transition hover:bg-slate-100 dark:hover:bg-slate-700"
                    [class.bg-emerald-600]="true"
                    [class.border-emerald-600]="true"
                    [class.text-white]="true"
                    (click)="markOneTimeDone(item)"
                  >
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                  </button>
                  <span class="flex-1 text-sm text-slate-700 dark:text-slate-200">{{ item.title }}</span>
                </div>
              }
            </div>
            <div class="mt-3 flex gap-2">
              <input
                type="text"
                class="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ajouter une tâche ponctuelle…"
                [(ngModel)]="newOneTimeTitle"
                (keydown.enter)="addOneTime()"
              />
              <button
                type="button"
                class="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                (click)="addOneTime()"
              >
                Ajouter
              </button>
            </div>
          </section>

          @if (birthdaysThisWeek().length > 0) {
            <section class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
              <div class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 px-4 py-3">
                <h2 class="text-sm font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-base">
                  Anniversaires de la semaine
                </h2>
              </div>
              <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead class="bg-slate-50 dark:bg-slate-700/50">
                    <tr>
                      <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Patient</th>
                      <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Date</th>
                      <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Âge</th>
                      <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                    @for (item of birthdaysThisWeek(); track item.patient.id) {
                      <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td class="px-4 py-3">
                          <a [routerLink]="['/patients', item.patient.id]" class="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                            {{ item.patient.firstName }} {{ item.patient.lastName }}
                          </a>
                        </td>
                        <td class="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{{ item.birthdayLabel }}</td>
                        <td class="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{{ item.age }} ans</td>
                        <td class="px-4 py-3">
                          <button
                            type="button"
                            class="rounded-lg px-3 py-1.5 text-xs font-medium text-white transition"
                            [class.bg-slate-400]="isBirthdaySmsQueued(item.patient.id)"
                            [class.cursor-not-allowed]="isBirthdaySmsQueued(item.patient.id)"
                            [class.bg-indigo-600]="!isBirthdaySmsQueued(item.patient.id)"
                            [class.hover:bg-indigo-500]="!isBirthdaySmsQueued(item.patient.id)"
                            [disabled]="isBirthdaySmsQueued(item.patient.id)"
                            (click)="queueBirthdaySms(item.patient.id)"
                          >
                            {{ isBirthdaySmsQueued(item.patient.id) ? 'Template ajouté' : 'Générer & ajouter au pending SMS' }}
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          } @else {
            <section class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm">
              <h2 class="mb-2 text-sm font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-base">
                Anniversaires de la semaine
              </h2>
              <p class="text-sm text-slate-500 dark:text-slate-400">Aucun anniversaire cette semaine.</p>
            </section>
          }
        </div>
      </div>
  `,
})
export class RecapSheetDashboardComponent implements OnInit {
  recap = signal<RecapSheet | null>(null);
  loading = signal(true);
  error = signal(false);
  patients = signal<PatientApi[]>([]);

  /** Patients dont l’anniversaire tombe cette semaine (lundi–dimanche), avec libellé date et âge */
  birthdaysThisWeek = signal<{ patient: PatientApi; birthdayLabel: string; age: number }[]>([]);
  pendingBirthdaySmsPatientIds = signal<Set<string>>(new Set<string>());

  recurringTodos = signal<RecurringTodoItem[]>([]);
  oneTimeTodos = signal<OneTimeTodoItem[]>([]);
  newRecurringTitle = '';
  newOneTimeTitle = '';

  /** Prochaines vacances (si zone configurée et début dans <= 45 jours). */
  vacationReminder = signal<{ name: string; start: Date; daysLeft: number } | null>(null);

  constructor(
    private readonly recapService: RecapService,
    private readonly patientService: PatientService,
    private readonly dashboardTodoService: DashboardTodoService,
    private readonly schoolHolidaysService: SchoolHolidaysService,
    private readonly pendingSmsService: PendingSmsService,
  ) {}

  ngOnInit(): void {
    this.recapService.getToday().subscribe({
      next: (sheet: RecapSheet) => {
        this.recap.set(sheet);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
    this.patientService.getAll().subscribe({
      next: (list) => {
        this.patients.set(list);
        this.buildBirthdaysThisWeek(list);
      },
    });
    this.loadRecurringTodos();
    this.loadOneTimeTodos();
    this.loadVacationReminder();
    this.loadPendingBirthdaySmsMarkers();
  }

  loadRecurringTodos(): void {
    this.dashboardTodoService.getRecurring().subscribe({
      next: (list) => this.recurringTodos.set(list),
      error: () => this.recurringTodos.set([]),
    });
  }

  loadOneTimeTodos(): void {
    this.dashboardTodoService.getOneTime().subscribe({
      next: (list) => this.oneTimeTodos.set(list),
      error: () => this.oneTimeTodos.set([]),
    });
  }

  addRecurring(): void {
    const title = this.newRecurringTitle.trim();
    if (!title) return;
    this.newRecurringTitle = '';
    this.dashboardTodoService.createRecurring(title).subscribe({
      next: () => this.loadRecurringTodos(),
    });
  }

  addOneTime(): void {
    const title = this.newOneTimeTitle.trim();
    if (!title) return;
    this.newOneTimeTitle = '';
    this.dashboardTodoService.createOneTime(title).subscribe({
      next: () => this.loadOneTimeTodos(),
    });
  }

  toggleRecurring(item: RecurringTodoItem): void {
    this.dashboardTodoService.toggleRecurringCheck(item.id).subscribe({
      next: () => this.loadRecurringTodos(),
    });
  }

  markOneTimeDone(item: OneTimeTodoItem): void {
    this.dashboardTodoService.markOneTimeDone(item.id).subscribe({
      next: () => this.loadOneTimeTodos(),
    });
  }

  queueBirthdaySms(patientId: string): void {
    if (!patientId || this.isBirthdaySmsQueued(patientId)) return;
    this.pendingBirthdaySmsPatientIds.update((current) => {
      const next = new Set(current);
      next.add(patientId); // verrouille le bouton tout de suite
      return next;
    });
    this.pendingSmsService.createBirthdayTemplate(patientId).subscribe({
      next: () => {},
      error: () => {
        this.pendingBirthdaySmsPatientIds.update((current) => {
          const next = new Set(current);
          next.delete(patientId);
          return next;
        });
      },
    });
  }

  isBirthdaySmsQueued(patientId: string): boolean {
    return this.pendingBirthdaySmsPatientIds().has(patientId);
  }

  private loadPendingBirthdaySmsMarkers(): void {
    this.pendingSmsService.getList().subscribe({
      next: (list) => {
        const set = new Set<string>();
        for (const item of list ?? []) {
          if (!item.patientId) continue;
          const body = (item.body || '').toLowerCase();
          if (body.includes('anniversaire')) {
            set.add(item.patientId);
          }
        }
        this.pendingBirthdaySmsPatientIds.set(set);
      },
      error: () => this.pendingBirthdaySmsPatientIds.set(new Set<string>()),
    });
  }

  private loadVacationReminder(): void {
    const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (!raw) {
      this.vacationReminder.set(null);
      return;
    }
    let template: AgendaTemplate | null = null;
    try {
      template = JSON.parse(raw) as AgendaTemplate;
    } catch {
      template = null;
    }
    const zone = template?.schoolZone;
    if (!zone) {
      this.vacationReminder.set(null);
      return;
    }
    const today = new Date();
    const year = today.getFullYear();
    this.schoolHolidaysService.getHolidays(zone, year, year + 1).subscribe({
      next: (periods: SchoolHolidayPeriod[]) => {
        const upcoming = periods
          .filter((p) => p.start >= today)
          .sort((a, b) => a.start.getTime() - b.start.getTime())[0];
        if (!upcoming) {
          this.vacationReminder.set(null);
          return;
        }
        const diffMs = upcoming.start.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        if (daysLeft <= 45 && daysLeft >= 0) {
          this.vacationReminder.set({
            name: upcoming.name,
            start: upcoming.start,
            daysLeft,
          });
        } else {
          this.vacationReminder.set(null);
        }
      },
      error: () => this.vacationReminder.set(null),
    });
  }

  private buildBirthdaysThisWeek(list: PatientApi[]): void {
    const now = new Date();
    const start = getWeekStart(now);
    const weekDates: { month: number; date: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      weekDates.push({ month: d.getMonth(), date: d.getDate() });
    }
    const items: { patient: PatientApi; birthdayLabel: string; age: number }[] = [];
    for (const p of list) {
      const raw = p.dateNaissance;
      if (!raw) continue;
      const birth = new Date(typeof raw === 'string' ? raw : (raw as unknown as string));
      if (Number.isNaN(birth.getTime())) continue;
      const birthMonth = birth.getMonth();
      const birthDate = birth.getDate();
      const inWeek = weekDates.some((w) => w.month === birthMonth && w.date === birthDate);
      if (!inWeek) continue;
      const birthdayThisYear = new Date(now.getFullYear(), birthMonth, birthDate);
      const birthdayLabel = birthdayThisYear.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      let age = now.getFullYear() - birth.getFullYear();
      if (
        now.getMonth() < birthMonth ||
        (now.getMonth() === birthMonth && now.getDate() < birthDate)
      ) {
        age -= 1;
      }
      items.push({ patient: p, birthdayLabel, age: Math.max(0, age) });
    }
    items.sort((a, b) => {
      const dA = new Date(now.getFullYear(), new Date(a.patient.dateNaissance as string).getMonth(), new Date(a.patient.dateNaissance as string).getDate());
      const dB = new Date(now.getFullYear(), new Date(b.patient.dateNaissance as string).getMonth(), new Date(b.patient.dateNaissance as string).getDate());
      const dayIndexA = (dA.getDay() + 6) % 7;
      const dayIndexB = (dB.getDay() + 6) % 7;
      return dayIndexA !== dayIndexB ? dayIndexA - dayIndexB : dA.getTime() - dB.getTime();
    });
    this.birthdaysThisWeek.set(items);
  }

  formatDate(isoDate: string): string {
    const d = new Date(isoDate + 'T12:00:00');
    return d.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  formatTime(isoDate: string): string {
    const d = new Date(isoDate);
    return d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
