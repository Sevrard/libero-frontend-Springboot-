import { Component, input, output, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SmsManagementService, type AppointmentApi } from '../core/services';

/** Motif avec body pour la modale d’annulation (motifs en base + premier pattern). */
type SmsCancellationMotifApi = { id: string; name: string; body: string };

/** Type d'annulation : Prévenue justifiée, Prévenue non justifiée, Non prévenue, ou Annulé par le praticien (SMS). */
export type CancellationCategory =
  | 'PREVENUE_JUSTIFIEE'
  | 'PREVENUE_NON_JUSTIFIEE'
  | 'NON_PREVENU'
  | 'ANNULE_PAR_PRATICIEN';

export interface CancelPayload {
  id: string;
  category: CancellationCategory;
  /** Motif personnalisé (optionnel, pour Prévenue) */
  reason?: string;
  /** Id du motif SMS (pour Annuler par le praticien → ajout en liste d'attente) */
  smsMotifId?: string;
}

@Component({
  selector: 'app-appointment-detail-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (appointment()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        (click)="close.emit()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl bg-slate-900 text-slate-50 shadow-2xl border border-slate-700"
          (click)="$event.stopPropagation()"
        >
          <div class="px-5 py-4 border-b border-slate-700 flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <h2 id="detail-modal-title" class="text-base font-semibold text-slate-50">
                Annulation du rendez-vous
              </h2>
              <p class="mt-0.5 text-xs text-slate-400">
                {{ formatRange(appointment()!.startAt, appointment()!.endAt) }}
              </p>
            </div>
            @if (isFutureAppointment()) {
              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  (click)="modifySlot.emit(appointment()!)"
                >
                  Modifier le créneau
                </button>
              </div>
            }
          </div>

          <div class="px-5 py-4 space-y-4">
            <div class="rounded-lg bg-slate-800/70 border border-slate-700 px-4 py-3">
              <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
                Patient
              </p>
              <p class="mt-1 text-sm font-semibold text-slate-50">
                {{ appointment()!.patient ? appointment()!.patient!.firstName + ' ' + appointment()!.patient!.lastName : '—' }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">
                Type d'annulation
              </p>
              <div class="space-y-2">
                <label class="flex items-start gap-3 rounded-xl border px-3 py-3 cursor-pointer transition"
                  [class.border-indigo-500]="cancelType === 'prevenue'"
                  [class.bg-indigo-600/10]="cancelType === 'prevenue'"
                  [class.border-slate-700]="cancelType !== 'prevenue'"
                  [class.bg-slate-800/60]="cancelType !== 'prevenue'">
                  <input type="radio" name="cancelType" value="prevenue" [(ngModel)]="cancelType" (change)="onTypeChange()" class="mt-1 h-4 w-4 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                  <div>
                    <span class="font-semibold text-slate-50">Prévenue</span>
                    <span class="mt-0.5 block text-xs text-slate-400">Le patient a prévenu à l'avance.</span>
                  </div>
                </label>
                <label class="flex items-start gap-3 rounded-xl border px-3 py-3 cursor-pointer transition"
                  [class.border-indigo-500]="cancelType === 'non_prevenue'"
                  [class.bg-indigo-600/10]="cancelType === 'non_prevenue'"
                  [class.border-slate-700]="cancelType !== 'non_prevenue'"
                  [class.bg-slate-800/60]="cancelType !== 'non_prevenue'">
                  <input type="radio" name="cancelType" value="non_prevenue" [(ngModel)]="cancelType" (change)="onTypeChange()" class="mt-1 h-4 w-4 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                  <div class="flex-1 min-w-0">
                    <span class="font-semibold text-slate-50">Non prévenue</span>
                    <span class="mt-0.5 block text-xs text-slate-400">Absence sans justificatif.</span>
                  </div>
                  <span class="flex items-center justify-center shrink-0 text-xl" aria-hidden="true">🐰</span>
                </label>
                <label class="flex items-start gap-3 rounded-xl border px-3 py-3 cursor-pointer transition"
                  [class.border-indigo-500]="cancelType === 'praticien'"
                  [class.bg-indigo-600/10]="cancelType === 'praticien'"
                  [class.border-slate-700]="cancelType !== 'praticien'"
                  [class.bg-slate-800/60]="cancelType !== 'praticien'">
                  <input type="radio" name="cancelType" value="praticien" [(ngModel)]="cancelType" (change)="onTypeChange()" class="mt-1 h-4 w-4 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                  <div class="flex-1 min-w-0">
                    <span class="font-semibold text-slate-50">Annuler par le praticien</span>
                    <span class="mt-0.5 block text-xs text-slate-400">Ouvrir l’app SMS pour envoyer un message au patient.</span>
                  </div>
                </label>
              </div>
            </div>

            @if (cancelType === 'praticien') {
              <div class="space-y-3">
                <p class="text-xs font-medium uppercase tracking-wide text-slate-400">Motif du message SMS</p>
                <select
                  class="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  [ngModel]="selectedSmsMotifId()"
                  (ngModelChange)="selectedSmsMotifId.set($event)"
                  name="smsMotif"
                >
                  <option value="">Choisir un motif…</option>
                  @for (m of smsMotifs(); track m.id) {
                    <option [value]="m.id">{{ m.name }}</option>
                  }
                </select>
                <button
                  type="button"
                  class="w-full rounded-lg border border-indigo-500 bg-indigo-600/20 px-4 py-2.5 text-sm font-medium text-indigo-300 hover:bg-indigo-600/30 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:pointer-events-none"
                  [disabled]="!selectedSmsMotifId()"
                  (click)="openSmsApp()"
                  aria-label="Ouvrir l’application Messages avec le texte pré-rempli"
                >
                  Ouvrir l’app SMS
                </button>
              </div>
            }

            @if (cancelType === 'prevenue') {
              <div>
                <p class="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">
                  Justificatif
                </p>
                <div class="flex gap-3 mb-3">
                  <label class="flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer flex-1 transition"
                    [class.border-indigo-500]="prevenueJustif === 'justifiee'"
                    [class.bg-indigo-600/10]="prevenueJustif === 'justifiee'"
                    [class.border-slate-700]="prevenueJustif !== 'justifiee'"
                    [class.bg-slate-800/60]="prevenueJustif !== 'justifiee'">
                    <input type="radio" name="prevenueJustif" value="justifiee" [(ngModel)]="prevenueJustif" class="h-3.5 w-3.5 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                    <span class="text-sm text-slate-50">Motif valable</span>
                  </label>
                  <label class="flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer flex-1 transition"
                    [class.border-indigo-500]="prevenueJustif === 'non_justifiee'"
                    [class.bg-indigo-600/10]="prevenueJustif === 'non_justifiee'"
                    [class.border-slate-700]="prevenueJustif !== 'non_justifiee'"
                    [class.bg-slate-800/60]="prevenueJustif !== 'non_justifiee'">
                    <input type="radio" name="prevenueJustif" value="non_justifiee" [(ngModel)]="prevenueJustif" class="h-3.5 w-3.5 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                    <span class="text-sm text-slate-50">Motif non valable</span>
                  </label>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-400 mb-1">Motif personnalisé (optionnel)</label>
                  <textarea
                    rows="2"
                    class="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    [value]="reason"
                    (input)="reason = $any($event.target).value"
                    placeholder="Ex. Maladie enfant, réunion imprévue…"
                  ></textarea>
                </div>
              </div>
            }
          </div>

          <div class="px-5 py-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-900">
            <button
              type="button"
              class="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800"
              (click)="close.emit()"
            >
              Annuler
            </button>
            <button
              type="button"
              class="rounded-lg bg-red-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-red-500"
              (click)="confirm()"
            >
              Confirmer l'annulation
            </button>
          </div>
        </div>

      </div>
    }
  `,
})
export class AppointmentDetailModalComponent implements OnInit {
  appointment = input<AppointmentApi | null>(null);
  close = output<void>();
  cancelSession = output<CancelPayload>();
  modifySlot = output<AppointmentApi>();

  /** 'prevenue' | 'non_prevenue' | 'praticien' */
  cancelType: 'prevenue' | 'non_prevenue' | 'praticien' = 'prevenue';
  /** 'justifiee' | 'non_justifiee' (quand prévenue) */
  prevenueJustif: 'justifiee' | 'non_justifiee' = 'justifiee';
  reason = '';

  smsMotifs = signal<SmsCancellationMotifApi[]>([]);
  selectedSmsMotifId = signal<string>('');

  constructor(private readonly smsManagementService: SmsManagementService) {}

  ngOnInit(): void {
    this.smsManagementService.getMotifsForCancellation().subscribe((list) => {
      this.smsMotifs.set(list);
      if (list.length > 0 && !this.selectedSmsMotifId()) {
        this.selectedSmsMotifId.set(list[0].id);
      }
    });
  }

  onTypeChange(): void {
    if (this.cancelType === 'non_prevenue') {
      this.reason = '';
    }
  }

  confirm(): void {
    const apt = this.appointment();
    if (!apt) return;

    let category: CancellationCategory;
    if (this.cancelType === 'praticien') {
      category = 'ANNULE_PAR_PRATICIEN';
    } else if (this.cancelType === 'non_prevenue') {
      category = 'NON_PREVENU';
    } else {
      category = this.prevenueJustif === 'justifiee' ? 'PREVENUE_JUSTIFIEE' : 'PREVENUE_NON_JUSTIFIEE';
    }
    const finalReason = this.cancelType === 'prevenue' ? (this.reason?.trim() || undefined) : undefined;

    this.cancelSession.emit({
      id: apt.id,
      category,
      reason: finalReason,
      smsMotifId: this.cancelType === 'praticien' ? this.selectedSmsMotifId() || undefined : undefined,
    });
  }

  /** Ouvre l’app SMS avec le corps pré-rempli (patient, date, heure). */
  openSmsApp(): void {
    const apt = this.appointment();
    const motifId = this.selectedSmsMotifId();
    if (!apt || !motifId) return;

    const motif = this.smsMotifs().find((m) => m.id === motifId);
    if (!motif?.body) return;

    const patientName = apt.patient
      ? `${apt.patient.firstName} ${apt.patient.lastName}`.trim()
      : 'Patient';
    const start = new Date(apt.startAt);
    const dateStr = start.toLocaleDateString('fr-FR');
    const timeStr = start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    const body = motif.body
      .replace(/\{\{patientName\}\}/g, patientName)
      .replace(/\{\{date\}\}/g, dateStr)
      .replace(/\{\{time\}\}/g, timeStr);

    const phone = apt.patient?.phone?.trim();
    const encodedBody = encodeURIComponent(body);
    const smsUrl = phone
      ? `sms:${encodeURIComponent(phone)}?body=${encodedBody}`
      : `sms:?body=${encodedBody}`;
    window.location.href = smsUrl;
  }

  formatRange(startAt: string, endAt: string): string {
    const s = new Date(startAt);
    const e = new Date(endAt);
    return `${s.toLocaleDateString('fr-FR')} · ${s.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${e.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  }

  /** True si le créneau n’est pas encore passé (début dans le futur). */
  isFutureAppointment(): boolean {
    const apt = this.appointment();
    if (!apt?.startAt) return false;
    return new Date(apt.startAt) > new Date();
  }
}
