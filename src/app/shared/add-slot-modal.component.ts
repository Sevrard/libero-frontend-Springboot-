import { Component, signal, output, OnInit, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { range } from 'rxjs';
import { concatMap, toArray } from 'rxjs/operators';
import {
  AuthService,
  PatientService,
  AppointmentService,
  AppointmentReasonService,
  NomenclatureService,
  type PatientApi,
  type AppointmentReasonApi,
  type AppointmentApi,
  type UpdateAppointmentBody,
} from '../core/services';

type ActeAmo = { code_acte: string; coefficient: number; libelle: string };

/** Ajoute des minutes à une heure "HH:mm", retourne "HH:mm" */
function addMinutesToTime(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const h2 = Math.floor(total / 60) % 24;
  const m2 = total % 60;
  return `${h2.toString().padStart(2, '0')}:${m2.toString().padStart(2, '0')}`;
}

/** Ajoute des jours à une date "YYYY-MM-DD", retourne "YYYY-MM-DD" */
function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-add-slot-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      (click)="close.emit()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-slot-modal-title"
    >
      <div
        class="flex w-full max-w-2xl max-h-[90vh] flex-col rounded-2xl bg-white dark:bg-slate-800 shadow-xl"
        (click)="$event.stopPropagation()"
      >
        <div class="flex-shrink-0 p-6 pb-0">
          <h2 id="add-slot-modal-title" class="text-lg font-semibold text-gray-900 dark:text-white">
            {{ isEditMode() ? 'Modifier le créneau' : 'Ajouter un créneau' }}
          </h2>
          <p class="mt-1 text-sm text-gray-500 dark:text-slate-400">
            {{ isEditMode() ? 'Modifiez la date, les horaires ou les informations du créneau.' : 'Renseignez le patient, le motif, la date et les horaires.' }}
          </p>
        </div>

        <form (ngSubmit)="submit()" class="mt-4 flex flex-1 min-h-0 flex-col overflow-hidden">
          <div class="flex-1 overflow-y-auto min-h-0 px-6 space-y-3">
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Patient</span>
            <select
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="patientId()"
              name="patientId"
              (ngModelChange)="patientId.set($event)"
              required
            >
              <option value="">Choisir…</option>
              @for (p of patients(); track p.id) {
                <option [value]="p.id">{{ p.firstName }} {{ p.lastName }}</option>
              }
            </select>
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Motif</span>
            <select
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="motifId()"
              name="motifId"
              (ngModelChange)="onMotifChange($event)"
            >
              <option value="">Choisir…</option>
              @for (m of motifs(); track m.id) {
                <option [value]="m.id">{{ m.name }} ({{ m.durationMinutes }} min)</option>
              }
            </select>
          </label>
          @if (isBilanSelected()) {
            <div class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Durée du bilan</span>
              <div class="flex flex-wrap gap-2">
                @for (dur of bilanDurations; track dur) {
                  <button
                    type="button"
                    class="rounded-lg border px-3 py-2 text-sm font-medium transition"
                    [class.border-indigo-600]="selectedBilanMinutes() === dur"
                    [class.bg-indigo-600]="selectedBilanMinutes() === dur"
                    [class.text-white]="selectedBilanMinutes() === dur"
                    [class.border-slate-300]="selectedBilanMinutes() !== dur"
                    [class.dark:border-slate-600]="selectedBilanMinutes() !== dur"
                    [class.text-gray-700]="selectedBilanMinutes() !== dur"
                    [class.dark:text-slate-300]="selectedBilanMinutes() !== dur"
                    [class.hover:bg-slate-100]="selectedBilanMinutes() !== dur"
                    [class.dark:hover:bg-slate-600]="selectedBilanMinutes() !== dur"
                    (click)="setBilanDuration(dur)"
                  >
                    {{ dur }} min
                  </button>
                }
              </div>
            </div>
          }
          @if (isSeanceSelected() && !isEditMode()) {
            <div class="block space-y-2">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  class="rounded border-gray-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
                  [ngModel]="recurrenceEnabled()"
                  name="recurrence"
                  (ngModelChange)="recurrenceEnabled.set($event)"
                />
                <span class="text-sm font-medium text-gray-700 dark:text-slate-300">Récurrence</span>
              </label>
              @if (recurrenceEnabled()) {
                <label class="block">
                  <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Durée (en semaines)</span>
                  <select
                    class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    [ngModel]="recurrenceWeeks()"
                    name="recurrenceWeeks"
                    (ngModelChange)="recurrenceWeeks.set($event)"
                  >
                    @for (w of recurrenceWeeksOptions; track w) {
                      <option [ngValue]="w">{{ w }} semaines</option>
                    }
                  </select>
                </label>
              }
            </div>
          }
          <div class="block space-y-2">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">AMO (tarif créneau)</span>
            <div class="flex flex-wrap items-end gap-2">
              <label class="flex-1 min-w-[140px]">
                <span class="sr-only">Acte AMO</span>
                <select
                  class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  [ngModel]="acteCode()"
                  name="acteCode"
                  (ngModelChange)="acteCode.set($event)"
                >
                  <option value="">Aucun</option>
                  @for (group of actesListGrouped(); track group.section) {
                    <optgroup [label]="group.section">
                      @for (a of group.actes; track a.code_acte) {
                        <option [value]="a.code_acte">{{ a.coefficient }} — {{ a.libelle }}</option>
                      }
                    </optgroup>
                  }
                </select>
              </label>
              @if (acteCode()) {
                <label class="w-24">
                  <span class="block text-xs text-gray-500 dark:text-slate-400">Lettre-clé</span>
                  <input
                    type="text"
                    inputmode="decimal"
                    class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-2 text-sm text-gray-900 dark:text-white"
                    [ngModel]="lettreCleAmo()"
                    name="lettreCleAmo"
                    (ngModelChange)="lettreCleAmo.set($event)"
                  />
                </label>
                <p class="text-sm font-medium text-indigo-600 dark:text-indigo-400">Tarif : {{ tarifDisplay() }}</p>
              }
            </div>
          </div>
          <div class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Lieu</span>
            <div class="flex gap-3">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="locationType" value="cabinet" [ngModel]="locationType()" (ngModelChange)="locationType.set('cabinet')" class="text-indigo-600 focus:ring-indigo-500" />
                <span class="text-sm text-gray-700 dark:text-slate-300">Cabinet</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="locationType" value="deplacement" [ngModel]="locationType()" (ngModelChange)="onLocationTypeChange($event)" class="text-indigo-600 focus:ring-indigo-500" />
                <span class="text-sm text-gray-700 dark:text-slate-300">Déplacement</span>
              </label>
            </div>
          </div>
          @if (locationType() === 'deplacement') {
            <div class="rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-4">
              <p class="text-sm font-medium text-slate-700 dark:text-slate-200">Frais de déplacement</p>
              <div>
                <span class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Étape 1 — Forfait de base</span>
                <select
                  class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
                  [ngModel]="baseForfaitType()"
                  name="baseForfaitType"
                  (ngModelChange)="baseForfaitType.set($event)"
                >
                  <option value="IFS">IFS — 4,00 € (patient sorti d’hôpital &lt; 35 jours)</option>
                  <option value="IFN">IFN — 4,00 € (acte neurologie/traumatisme AMO 15.6 / 15.7)</option>
                  <option value="IFD">IFD — 2,50 € (défaut)</option>
                </select>
              </div>
              <div>
                <span class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Étape 2 — Indemnités kilométriques (IK)</span>
                @if (selectedPatient()?.distanceToCabinetKm != null) {
                  <p class="text-sm text-slate-600 dark:text-slate-300">
                    Distance aller-retour : {{ deplacementDistanceAr() }} km. Au-delà de 4 km : {{ deplacementKmAuDela4() }} km × {{ zonePricePerKm }} € = {{ deplacementIkDisplay() }}
                  </p>
                } @else {
                  <p class="text-sm text-amber-600 dark:text-amber-400">Adresse patient non renseignée : pas d’IK calculées.</p>
                }
              </div>
              <p class="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Total déplacement : {{ deplacementTotalDisplay() }}</p>
            </div>
          }
          @if (totalCreneauCents() > 0) {
            <p class="text-base font-semibold text-gray-900 dark:text-white">Total facturable (AMO + déplacement) : {{ totalCreneauDisplay() }}</p>
          }
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Date</span>
            <input
              type="date"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="date()"
              name="date"
              (ngModelChange)="date.set($event)"
              required
            />
          </label>
          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Début</span>
              <input
                type="time"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="startTime()"
                name="startTime"
                (ngModelChange)="onStartTimeChange($event)"
                required
              />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Fin</span>
              <input
                type="time"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="endTime()"
                name="endTime"
                (ngModelChange)="endTime.set($event)"
                required
              />
            </label>
          </div>

          </div>

          <div class="flex-shrink-0 border-t border-gray-200 dark:border-slate-600 px-6 py-4 mt-4 bg-white dark:bg-slate-800">
            @if (errorMessage()) {
              <p class="text-sm text-red-600 dark:text-red-400 mb-2">{{ errorMessage() }}</p>
            }
            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600"
                (click)="close.emit()"
              >
                Annuler
              </button>
              <button
                type="submit"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 dark:bg-indigo-700 dark:hover:bg-indigo-600"
                [disabled]="submitting() || !canSubmit()"
              >
                @if (submitting()) {
                  Enregistrement…
                } @else {
                  {{ isEditMode() ? 'Enregistrer' : 'Ajouter le créneau' }}
                }
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AddSlotModalComponent implements OnInit {
  /** Si fourni, pré-remplit date et horaires (ex. clic sur une case du calendrier) */
  initialSlot = input<{ date: string; startTime: string; endTime: string } | null>(null);
  /** Si fourni, mode édition : pré-remplit tout le formulaire et enregistrement = update. */
  existingAppointment = input<AppointmentApi | null>(null);

  patientId = signal('');
  motifId = signal('');
  date = signal('');
  startTime = signal('');
  endTime = signal('');
  submitting = signal(false);
  errorMessage = signal('');

  patients = signal<PatientApi[]>([]);
  motifs = signal<AppointmentReasonApi[]>([]);
  selectedBilanMinutes = signal<number | null>(null);
  readonly bilanDurations = [60, 90, 120] as const;

  recurrenceEnabled = signal(false);
  recurrenceWeeks = signal(4);
  readonly recurrenceWeeksOptions = [2, 4, 6, 8, 12];

  actesList = signal<ActeAmo[]>([]);
  /** Ordre des sections pour tri : Bilan, Rééduc, Renouvellement, Éducation, puis le reste */
  private readonly sectionOrder = ['Bilan', 'Rééd', 'Rééducation', 'Renouvellement', 'Éducation', 'Education'];
  private getSectionFor(libelle: string): { order: number; label: string } {
    const l = (libelle || '').trim();
    const labels: Record<string, string> = {
      Bilan: 'Bilan',
      Rééd: 'Rééducation',
      Rééducation: 'Rééducation',
      Renouvellement: 'Renouvellement',
      Éducation: 'Éducation',
      Education: 'Éducation',
    };
    for (const key of this.sectionOrder) {
      if (l.startsWith(key)) return { order: this.sectionOrder.indexOf(key), label: labels[key] ?? key };
    }
    return { order: this.sectionOrder.length, label: 'Autres' };
  }
  actesListGrouped = computed(() => {
    const list = [...this.actesList()].sort((a, b) => {
      const sa = this.getSectionFor(a.libelle || '');
      const sb = this.getSectionFor(b.libelle || '');
      if (sa.order !== sb.order) return sa.order - sb.order;
      return (a.libelle || '').localeCompare(b.libelle || '', 'fr');
    });
    const groups: { section: string; actes: ActeAmo[] }[] = [];
    let currentSection: string | null = null;
    let currentActes: ActeAmo[] = [];
    for (const a of list) {
      const { label } = this.getSectionFor(a.libelle || '');
      if (label !== currentSection) {
        if (currentActes.length) groups.push({ section: currentSection!, actes: currentActes });
        currentSection = label;
        currentActes = [a];
      } else {
        currentActes.push(a);
      }
    }
    if (currentActes.length) groups.push({ section: currentSection!, actes: currentActes });
    return groups;
  });
  acteCode = signal('');
  lettreCleAmo = signal('2.60');

  locationType = signal<'cabinet' | 'deplacement'>('cabinet');
  baseForfaitType = signal<'IFS' | 'IFN' | 'IFD'>('IFD');
  readonly forfaitCents: Record<string, number> = { IFS: 400, IFN: 400, IFD: 250 };
  readonly zonePricePerKm = 0.35;

  selectedPatient = computed(() => this.patients().find((p) => p.id === this.patientId()));
  suggestedForfait = computed((): 'IFS' | 'IFN' | 'IFD' => {
    const p = this.selectedPatient();
    const code = (this.acteCode() || '').trim();
    if (p?.dateSortieHopital) {
      const sortie = new Date(p.dateSortieHopital);
      const days = (Date.now() - sortie.getTime()) / (1000 * 60 * 60 * 24);
      if (days < 35) return 'IFS';
    }
    if (code.includes('15.6') || code.includes('15.7')) return 'IFN';
    return 'IFD';
  });
  deplacementDistanceAr = computed(() => {
    const d = this.selectedPatient()?.distanceToCabinetKm;
    if (d == null) return 0;
    return Math.round(d * 2 * 10) / 10;
  });
  deplacementKmAuDela4 = computed(() => Math.max(0, this.deplacementDistanceAr() - 4));
  deplacementIkCents = computed(() => Math.round(this.deplacementKmAuDela4() * this.zonePricePerKm * 100));
  deplacementIkDisplay = computed(() => (this.deplacementIkCents() / 100).toFixed(2) + ' €');
  deplacementTotalDisplay = computed(() => {
    const forfait = this.forfaitCents[this.baseForfaitType()] ?? 0;
    const total = (forfait + this.deplacementIkCents()) / 100;
    return total.toFixed(2) + ' €';
  });

  /** Total créneau en centimes : AMO + forfait déplacement + IK (ce qui sera enregistré) */
  totalCreneauCents = computed(() => {
    const code = this.acteCode()?.trim();
    let amo = 0;
    if (code) {
      const a = this.actesList().find((x) => x.code_acte === code);
      const cle = Number(String(this.lettreCleAmo()).replace(',', '.').trim()) || 2.6;
      if (a) amo = Math.round(a.coefficient * cle * 100);
    }
    const forfait = this.locationType() === 'deplacement' ? (this.forfaitCents[this.baseForfaitType()] ?? 0) : 0;
    const ik = this.locationType() === 'deplacement' ? this.deplacementIkCents() : 0;
    return amo + forfait + ik;
  });
  totalCreneauDisplay = computed(() => (this.totalCreneauCents() / 100).toFixed(2) + ' €');

  tarifDisplay = computed(() => {
    const code = this.acteCode();
    const cle = Number(String(this.lettreCleAmo()).replace(',', '.').trim()) || 2.6;
    if (!code) return '—';
    const a = this.actesList().find((x) => x.code_acte === code);
    if (!a) return '—';
    const tarif = a.coefficient * cle;
    return `${tarif.toFixed(2)} €`;
  });

  isBilanSelected = computed(() => {
    const id = this.motifId();
    if (!id) return false;
    const m = this.motifs().find((x) => x.id === id);
    return m?.name === 'Bilan';
  });

  isSeanceSelected = computed(() => {
    const id = this.motifId();
    if (!id) return false;
    const m = this.motifs().find((x) => x.id === id);
    if (!m?.name) return false;
    return m.name.toLowerCase().includes('consultation');
  });

  close = output<void>();
  created = output<void>();

  isEditMode = computed(() => !!this.existingAppointment());

  constructor(
    private readonly authService: AuthService,
    private readonly patientService: PatientService,
    private readonly appointmentService: AppointmentService,
    private readonly appointmentReasonService: AppointmentReasonService,
    private readonly nomenclatureService: NomenclatureService,
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.errorMessage.set('');
    this.patientService.getAll().subscribe((list) => {
      this.patients.set(list);
      this.applyInitialOrDefault();
    });
    this.appointmentReasonService.getAll().subscribe((res) => {
      this.motifs.set([...res.default, ...res.own]);
      this.applyInitialOrDefault();
    });
    this.nomenclatureService.getActes().subscribe((res) => {
      this.actesList.set([...res.default, ...res.own]);
      this.applyInitialOrDefault();
    });
  }

  private applyInitialOrDefault(): void {
    const existing = this.existingAppointment();
    if (existing) {
      this.patientId.set(existing.patientId ?? '');
      let motifValue = existing.appointmentReasonId ?? existing.appointmentReason?.id ?? '';
      if (!motifValue && (existing.motifName || existing.appointmentReason?.name)) {
        const nameToMatch = (existing.motifName ?? existing.appointmentReason?.name ?? '').trim();
        if (nameToMatch) {
          const found = this.motifs().find((m) => m.name.trim() === nameToMatch);
          if (found) motifValue = found.id;
        }
      }
      this.motifId.set(motifValue);
      this.date.set(existing.startAt.slice(0, 10));
      this.startTime.set(existing.startAt.slice(11, 16));
      this.endTime.set(existing.endAt.slice(11, 16));
      this.locationType.set((existing.locationType === 'deplacement' ? 'deplacement' : 'cabinet'));
      this.baseForfaitType.set(
        (existing.baseForfaitType === 'IFS' || existing.baseForfaitType === 'IFN' || existing.baseForfaitType === 'IFD')
          ? existing.baseForfaitType
          : 'IFD'
      );
      this.acteCode.set(existing.acteOrthophonieCode ?? '');
      const cle = existing.lettreCleAtCreation;
      this.lettreCleAmo.set(cle != null ? String(cle).replace('.', ',') : '2.60');
      if (this.motifId()) {
        const m = this.motifs().find((x) => x.id === this.motifId());
        if (m?.name === 'Bilan') this.selectedBilanMinutes.set(m.durationMinutes ?? 60);
      }
      return;
    }
    const slot = this.initialSlot();
    if (slot) {
      this.date.set(slot.date);
      this.startTime.set(slot.startTime);
      this.endTime.set(slot.endTime);
    } else {
      const d = new Date();
      this.date.set(d.toISOString().slice(0, 10));
      this.startTime.set('09:00');
      this.endTime.set('09:30');
    }
  }

  onLocationTypeChange(value: 'deplacement'): void {
    this.locationType.set(value);
    if (value === 'deplacement') this.baseForfaitType.set(this.suggestedForfait());
  }

  onMotifChange(motifIdValue: string): void {
    this.motifId.set(motifIdValue);
    this.selectedBilanMinutes.set(null);
    this.recurrenceEnabled.set(false);
    if (!motifIdValue) return;
    const m = this.motifs().find((x) => x.id === motifIdValue);
    if (!m) return;
    if (m.name === 'Bilan') {
      this.selectedBilanMinutes.set(60);
      this.endTime.set(addMinutesToTime(this.startTime(), 60));
    } else if (m.durationMinutes) {
      this.endTime.set(addMinutesToTime(this.startTime(), m.durationMinutes));
    }
  }

  setBilanDuration(minutes: number): void {
    this.selectedBilanMinutes.set(minutes);
    this.endTime.set(addMinutesToTime(this.startTime(), minutes));
  }

  onStartTimeChange(value: string): void {
    this.startTime.set(value);
    if (this.isBilanSelected() && this.selectedBilanMinutes()) {
      this.endTime.set(addMinutesToTime(value, this.selectedBilanMinutes()!));
    }
  }

  canSubmit(): boolean {
    return !!(
      this.patientId() &&
      this.date() &&
      this.startTime() &&
      this.endTime() &&
      this.startTime() < this.endTime()
    );
  }

  private buildAmoPayload(): { acteOrthophonieCode?: string; lettreCleAtCreation?: number; tarifCents?: number } {
    const code = this.acteCode()?.trim();
    if (!code) return {};
    const a = this.actesList().find((x) => x.code_acte === code);
    const cle = Number(String(this.lettreCleAmo()).replace(',', '.').trim()) || 2.6;
    if (!a) return { acteOrthophonieCode: code };
    return {
      acteOrthophonieCode: code,
      lettreCleAtCreation: cle,
      tarifCents: Math.round(a.coefficient * cle * 100),
    };
  }

  submit(): void {
    if (!this.canSubmit() || this.submitting()) return;
    const practitionerId = this.authService.currentPractitioner()?.id;
    if (!practitionerId) {
      this.errorMessage.set('Session expirée. Veuillez vous reconnecter.');
      return;
    }

    if (this.isEditMode()) {
      const apt = this.existingAppointment()!;
      const baseDate = this.date();
      const startTime = this.startTime();
      const endTime = this.endTime();
      const startAt = `${baseDate}T${startTime}:00`;
      const endAt = `${baseDate}T${endTime}:00`;
      const payload: Record<string, unknown> = {
        startAt,
        endAt,
        patientId: this.patientId()!,
        appointmentReasonId: this.motifId() || null,
        ...this.buildAmoPayload(),
      };
      this.submitting.set(true);
      this.errorMessage.set('');
      this.appointmentService.update(apt.id, payload as UpdateAppointmentBody).subscribe({
        next: () => {
          this.submitting.set(false);
          this.close.emit();
          this.created.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMessage.set(err?.error?.message ?? 'Erreur lors de la mise à jour du créneau.');
        },
      });
      return;
    }

    const useRecurrence = this.isSeanceSelected() && this.recurrenceEnabled();
    const weeks = useRecurrence ? this.recurrenceWeeks() : 1;
    const baseDate = this.date();
    const startTime = this.startTime();
    const endTime = this.endTime();
    const payloadBase = {
      practitionerId,
      patientId: this.patientId()!,
      ...(this.motifId() ? { appointmentReasonId: this.motifId()! } : {}),
      ...this.buildAmoPayload(),
      locationType: this.locationType(),
    };
    const selectedMotif = this.motifId() ? this.motifs().find((m) => m.id === this.motifId()) : null;
    if (selectedMotif) {
      (payloadBase as Record<string, unknown>)['motifColor'] = selectedMotif.color ?? undefined;
      (payloadBase as Record<string, unknown>)['motifName'] = selectedMotif.name ?? undefined;
    }
    if (this.locationType() === 'deplacement') {
      const payload = payloadBase as Record<string, unknown>;
      payload['baseForfaitType'] = this.baseForfaitType();
      payload['baseForfaitCents'] = this.forfaitCents[this.baseForfaitType()];
      payload['ikCents'] = this.deplacementIkCents();
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    if (useRecurrence && weeks > 1) {
      range(0, weeks).pipe(
        concatMap((i) =>
          this.appointmentService.create({
            ...payloadBase,
            startAt: `${addDays(baseDate, i * 7)}T${startTime}:00`,
            endAt: `${addDays(baseDate, i * 7)}T${endTime}:00`,
          })
        ),
        toArray()
      ).subscribe({
        next: () => {
          this.submitting.set(false);
          this.close.emit();
          this.created.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMessage.set(err?.error?.message ?? 'Erreur lors de la création des créneaux.');
        },
      });
    } else {
      this.appointmentService
        .create({
          ...payloadBase,
          startAt: `${baseDate}T${startTime}:00`,
          endAt: `${baseDate}T${endTime}:00`,
        })
        .subscribe({
          next: () => {
            this.submitting.set(false);
            this.close.emit();
            this.created.emit();
          },
          error: (err) => {
            this.submitting.set(false);
            this.errorMessage.set(err?.error?.message ?? 'Erreur lors de la création du créneau.');
          },
        });
    }
  }
}
