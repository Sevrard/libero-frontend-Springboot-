import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PatientService, AppointmentService, SessionNoteService, type AppointmentApi, type PatientApi } from '../core/services';
import { PatientFormModalComponent } from '../shared/patient-form-modal.component';

@Component({
  selector: 'app-patient-fiche',
  standalone: true,
  imports: [CommonModule, RouterLink, PatientFormModalComponent],
  template: `
    <div class="p-4 sm:p-6">
      @if (loading()) {
        <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
      } @else if (patient()) {
        <div class="mb-6 flex flex-wrap items-center gap-3">
          <a
            routerLink="/patients"
            class="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Liste des patients
          </a>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            (click)="openEditModal()"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Modifier
          </button>
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
          <div class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 px-4 py-3">
            <h1 class="text-xl font-semibold text-gray-900 dark:text-white">
              {{ patient()!.firstName }} {{ patient()!.lastName }}
            </h1>
          </div>

          <!-- Section déroulante : Détails (placée juste sous le header avec le nom du patient) -->
          <div class="border-b border-slate-200 dark:border-slate-700">
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
              (click)="detailsExpanded.set(!detailsExpanded())"
              [attr.aria-expanded]="detailsExpanded()"
              aria-controls="patient-details-content"
            >
              <span class="text-sm font-semibold text-slate-700 dark:text-slate-200">Informations détaillées</span>
              <svg
                class="h-5 w-5 text-slate-500 dark:text-slate-400 transition-transform"
                [class.rotate-180]="detailsExpanded()"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div id="patient-details-content" class="border-t border-slate-200 dark:border-slate-700" [class.hidden]="!detailsExpanded()">
              <dl class="divide-y divide-slate-200 dark:divide-slate-700">
                <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Numéro de sécu</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2 font-mono">
                {{ patient()!.numeroSecu ?? '—' }}
              </dd>
                </div>
                <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Date de naissance</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">
                {{ patient()!.dateNaissance ? (patient()!.dateNaissance | date:'dd/MM/yyyy') : '—' }}
              </dd>
            </div>
            @if (patient()!.dateNaissance && age(patient()!) != null) {
              <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Âge</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">
                  {{ age(patient()!) }} ans
                </dd>
              </div>
                }
                <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Téléphone</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">
                @if (patient()!.phone) {
                  <a [href]="'tel:' + patient()!.phone" class="text-indigo-600 dark:text-indigo-400 hover:underline">{{ patient()!.phone }}</a>
                } @else {
                  <span class="text-slate-400">—</span>
                }
              </dd>
            </div>
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Email</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">
                @if (patient()!.email) {
                  <a [href]="'mailto:' + patient()!.email" class="text-indigo-600 dark:text-indigo-400 hover:underline">{{ patient()!.email }}</a>
                } @else {
                  <span class="text-slate-400">—</span>
                }
              </dd>
            </div>
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Scolarité (classe / école)</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">
                @if (patient()!.schoolClass || patient()!.school) {
                  {{ formatScolarite(patient()!) }}
                } @else {
                  <span class="text-slate-400">—</span>
                }
              </dd>
                </div>
                @if (patient()!.address) {
              <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Adresse</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">{{ patient()!.address }}</dd>
              </div>
                }
                @if (patient()!.distanceToCabinetKm != null) {
              <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Distance cabinet</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2">{{ patient()!.distanceToCabinetKm }} km <span class="text-slate-400">(trajet voiture)</span></dd>
              </div>
                }
                <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt class="text-sm font-medium text-slate-500 dark:text-slate-400">Pathologie</dt>
              <dd class="mt-1 text-sm text-gray-900 dark:text-slate-200 sm:mt-0 sm:col-span-2 whitespace-pre-wrap">{{ patient()!.pathology ?? '—' }}</dd>
                </div>
                <!-- Champs Notion / audio supprimés -->
              </dl>
            </div>
          </div>

          <!-- Cadre séparé : Bilan des séances -->
          <div class="border-b border-slate-200 dark:border-slate-700 px-4 py-4 bg-slate-50/50 dark:bg-slate-800/80">
            <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Bilan des séances</h2>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Séances planifiées</p>
                <p class="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{{ patient()!.plannedSessionsCount ?? '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Séances assurées</p>
                <p class="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{{ patient()!.assuredSessionsCount ?? '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Prévenue justifiée</p>
                <p class="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{{ patient()!.cancelledWithJustifCount ?? '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Prévenue non justifiée</p>
                <p class="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{{ patient()!.prevenueNonJustifieeCount ?? '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Non prévenue</p>
                <p class="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{{ patient()!.nonPrevenueCount ?? '—' }}</p>
              </div>
            </div>
          </div>

          <!-- Cadre : Créneaux planifiés -->
          <div class="border-b border-slate-200 dark:border-slate-700 px-4 py-4 bg-white dark:bg-slate-800">
            <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Créneaux planifiés</h2>
            @if (plannedAppointments().length > 0) {
              <div class="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead class="bg-slate-50 dark:bg-slate-700/60">
                    <tr>
                      <th class="px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-300">Date / heure</th>
                      <th class="px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-300">Motif</th>
                      <th class="px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-300">Objectifs de séance</th>
                      <th class="px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-300">Note</th>
                      <th class="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-300 w-28">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-800">
                    @for (apt of plannedAppointments(); track apt.id) {
                      <tr class="align-top hover:bg-slate-50 dark:hover:bg-slate-800/70">
                        <td class="px-3 py-2 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {{ apt.startAt | date:'dd/MM/yyyy' }}<br />
                          <span class="text-[11px] text-slate-500 dark:text-slate-400">
                            {{ apt.startAt | date:'HH:mm' }} – {{ apt.endAt | date:'HH:mm' }}
                          </span>
                        </td>
                        <td class="px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                          {{ apt.appointmentReason?.name || apt.motifName || '—' }}
                        </td>
                        <td class="px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                          <textarea
                            rows="2"
                            class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            [value]="apt.sessionNote?.goals || ''"
                            (blur)="onSessionGoalsBlur(apt, $any($event.target).value)"
                            placeholder="Ex. travailler la compréhension, la mémoire…"
                          ></textarea>
                        </td>
                        <td class="px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                          <textarea
                            rows="2"
                            class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            [value]="apt.sessionNote?.content || ''"
                            (blur)="onSessionNoteBlur(apt, $any($event.target).value)"
                            placeholder="Note de séance (facultative)…"
                          ></textarea>
                        </td>
                        <td class="px-3 py-2 text-right align-top">
                          @if (isPastAppointment(apt)) {
                            <button
                              type="button"
                              class="rounded-lg bg-emerald-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-700 dark:hover:bg-emerald-600 disabled:opacity-50"
                              [disabled]="markingAssuredId() === apt.id"
                              (click)="markAsAssured(apt)"
                            >
                              {{ markingAssuredId() === apt.id ? 'Enregistrement…' : 'Séance assurée' }}
                            </button>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <p class="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Les objectifs et notes sont enregistrés automatiquement quand vous quittez le champ.
              </p>
            } @else {
              <p class="text-xs text-slate-500 dark:text-slate-400">Aucun créneau planifié pour l’instant.</p>
            }
          </div>
        </div>
      } @else {
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
          <p class="text-slate-500 dark:text-slate-400">Patient introuvable.</p>
          <a routerLink="/patients" class="mt-3 inline-block text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Retour à la liste</a>
        </div>
      }
    </div>

    @if (showModal()) {
      <app-patient-form-modal
        [patient]="patient()"
        (cancel)="closeModal()"
        (saved)="onPatientSaved($event)"
      />
    }
  `,
})
export class PatientFicheComponent implements OnInit {
  loading = signal(true);
  patient = signal<PatientApi | null>(null);
  showModal = signal(false);
  /** Section « Informations détaillées » ouverte (true) ou repliée (false). */
  detailsExpanded = signal(false);
  plannedAppointments = signal<AppointmentApi[]>([]);
  /** ID du rendez-vous en cours de marquage « Séance assurée » (pour désactiver le bouton). */
  markingAssuredId = signal<string | null>(null);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly patientService: PatientService,
    private readonly appointmentService: AppointmentService,
    private readonly sessionNoteService: SessionNoteService,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.patientService.getOne(id).subscribe({
      next: (p) => {
        this.patient.set(p);
        this.loadPlannedAppointments(p.id);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadPlannedAppointments(patientId: string): void {
    this.appointmentService.getForPatient(patientId).subscribe({
      next: (list) => this.plannedAppointments.set(list),
      error: () => this.plannedAppointments.set([]),
    });
  }

  openEditModal(): void {
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onPatientSaved(updated: PatientApi): void {
    this.closeModal();
    this.patient.set(updated);
    this.loadPlannedAppointments(updated.id);
  }

  /** Affichage scolarité : "Classe / École" ou l’un des deux. */
  formatScolarite(p: PatientApi): string {
    const c = p.schoolClass?.trim();
    const s = p.school?.trim();
    if (c && s) return `${c} / ${s}`;
    if (c) return c;
    if (s) return s;
    return '—';
  }

  /** Âge en années à partir de la date de naissance, ou null si absente. */
  age(p: PatientApi): number | null {
    const raw = p.dateNaissance;
    if (!raw) return null;
    const birth = new Date(typeof raw === 'string' ? raw : (raw as unknown as string));
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let a = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) a -= 1;
    return a >= 0 ? a : null;
  }

  onSessionGoalsBlur(apt: AppointmentApi, value: string): void {
    const existing = apt.sessionNote;
    const trimmed = value.trim();
    if (!existing && !trimmed) return;
    if (existing) {
      this.sessionNoteService
        .update(existing.id, { goals: trimmed || undefined })
        .subscribe({ next: () => this.loadPlannedAppointments(apt.patientId) });
    } else {
      this.sessionNoteService
        .create({ appointmentId: apt.id, content: '', goals: trimmed })
        .subscribe({ next: () => this.loadPlannedAppointments(apt.patientId) });
    }
  }

  onSessionNoteBlur(apt: AppointmentApi, value: string): void {
    const existing = apt.sessionNote;
    const trimmed = value.trim();
    if (!existing && !trimmed) return;
    if (existing) {
      this.sessionNoteService
        .update(existing.id, { content: trimmed || undefined })
        .subscribe({ next: () => this.loadPlannedAppointments(apt.patientId) });
    } else {
      this.sessionNoteService
        .create({ appointmentId: apt.id, content: trimmed, goals: '' })
        .subscribe({ next: () => this.loadPlannedAppointments(apt.patientId) });
    }
  }

  /** True si le créneau est déjà passé (fin passée). */
  isPastAppointment(apt: AppointmentApi): boolean {
    const end = new Date(apt.endAt).getTime();
    return end < Date.now();
  }

  /** Marque le créneau comme « Séance assurée » (status COMPLETED), masque la ligne et met à jour les compteurs. */
  markAsAssured(apt: AppointmentApi): void {
    if (!this.patient() || !this.isPastAppointment(apt)) return;
    this.markingAssuredId.set(apt.id);
    this.appointmentService.update(apt.id, { status: 'COMPLETED' }).subscribe({
      next: () => {
        this.loadPlannedAppointments(apt.patientId);
        this.patientService.getOne(apt.patientId).subscribe({
          next: (p) => this.patient.set(p),
        });
        this.markingAssuredId.set(null);
      },
      error: () => this.markingAssuredId.set(null),
    });
  }
}
