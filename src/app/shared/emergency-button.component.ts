import { Component, signal, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, AppointmentService, PendingSmsService, type AppointmentApi } from '../core/services';

@Component({
  selector: 'app-emergency-button',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div>
      <button
        type="button"
        class="rounded-xl bg-red-600 px-2 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        (click)="openModal()"
      >
        Annuler la journée
      </button>
    </div>

    @if (modalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        (click)="closeModal()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="emergency-modal-title"
      >
        <div
          class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl"
          (click)="$event.stopPropagation()"
        >
          <h2 id="emergency-modal-title" class="text-lg font-semibold text-gray-900 dark:text-white">
            Annuler toute la journée
          </h2>
          <p class="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Choisissez une date. Les créneaux seront annulés et un SMS par patient sera ajouté en liste d'attente (onglet Gestion SMS).
          </p>

          <div class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Date</span>
              <input
                type="date"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="selectedDate()"
                (ngModelChange)="selectedDate.set($event); updatePreview()"
              />
            </label>
          </div>

          @if (previewPatients().length > 0) {
            <div class="mt-4 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700/50 p-3">
              <p class="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
                {{ previewPatients().length }} créneau(x) annulé(s) — SMS en liste d'attente
              </p>
              <ul class="mt-2 max-h-40 space-y-1 overflow-y-auto text-sm text-gray-800 dark:text-slate-200">
                @for (name of previewPatients(); track name) {
                  <li class="flex items-center gap-2">
                    <span class="size-1.5 rounded-full bg-red-500"></span>
                    {{ name }}
                  </li>
                }
              </ul>
            </div>
          } @else if (selectedDate()) {
            <p class="mt-4 text-sm text-gray-500 dark:text-slate-400">Aucun rendez-vous ce jour.</p>
          }

          <div class="mt-6 flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600"
              (click)="closeModal()"
            >
              Fermer
            </button>
            <button
              type="button"
              class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              [disabled]="previewPatients().length === 0 || submitting()"
              (click)="confirmCancelDay()"
            >
              @if (submitting()) {
                Annulation…
              } @else {
                Confirmer l'annulation
              }
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class EmergencyButtonComponent {
  modalOpen = signal(false);
  selectedDate = signal(this.todayStr());
  previewPatients = signal<string[]>([]);
  submitting = signal(false);

  private appointments: AppointmentApi[] = [];

  constructor(
    private readonly authService: AuthService,
    private readonly appointmentService: AppointmentService,
    private readonly pendingSmsService: PendingSmsService,
  ) {}

  openModal(): void {
    this.modalOpen.set(true);
    this.selectedDate.set(this.todayStr());
    this.previewPatients.set([]);
    this.appointmentService.getAll().subscribe((list) => {
      this.appointments = list;
      this.updatePreview();
    });
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  updatePreview(): void {
    const pid = this.authService.currentPractitioner()?.id;
    const date = this.selectedDate();
    if (!pid || !date) {
      this.previewPatients.set([]);
      return;
    }
    const dayStart = new Date(date + 'T00:00:00');
    const dayEnd = new Date(date + 'T23:59:59.999');
    const names = new Set<string>();
    for (const a of this.appointments) {
      if (a.status !== 'SCHEDULED' || a.practitionerId !== pid) continue;
      const start = new Date(a.startAt);
      if (start >= dayStart && start <= dayEnd && a.patient) {
        names.add(`${a.patient.firstName} ${a.patient.lastName}`);
      }
    }
    this.previewPatients.set(Array.from(names));
  }

  confirmCancelDay(): void {
    const date = this.selectedDate();
    if (!date || this.previewPatients().length === 0) return;
    this.submitting.set(true);
    this.appointmentService.cancelDay(date).subscribe({
      next: () => {
        this.submitting.set(false);
        this.closeModal();
        this.pendingSmsService.refreshCount();
        this.cancelDayDone.emit();
      },
      error: () => {
        this.submitting.set(false);
      },
    });
  }

  cancelDayDone = output<void>();

  private todayStr(): string {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }
}
