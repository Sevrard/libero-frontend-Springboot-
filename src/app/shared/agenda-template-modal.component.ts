import { Component, output, signal, OnInit, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SchoolHolidaysService, ToastService } from '../core/services';

export interface LunchSlot {
  start: string;
  end: string;
}

export interface AgendaTemplate {
  /** Jours travaillés (0 = dim, 1 = lun, ..., 6 = sam) */
  workingDays: number[];
  slotMinTime: string;
  slotMaxTime: string;
  /** Durée d'un créneau (FullCalendar format) */
  slotDuration: string;
  lunchEnabled: boolean;
  /** 'recurring' = un seul créneau pour tous les jours, 'perDay' = créneau par jour */
  lunchMode?: 'recurring' | 'perDay';
  /** Pause déjeuner par jour (clé = jour 0-6). Utilisé si lunchMode === 'perDay'. */
  lunchByDay?: Record<number, LunchSlot>;
  /** Pause unique (récurrente). Utilisé si lunchMode === 'recurring' ou absent. */
  lunchStart: string;
  lunchEnd: string;
  /** Zone vacances scolaires (A, B, C, Corse) pour afficher les plages sur l'agenda. null = pas d'affichage. */
  schoolZone?: 'A' | 'B' | 'C' | 'Corse' | null;
  /** Afficher les créneaux annulés en hachuré sur l'agenda (sinon ils sont masqués). */
  showCancelledSlots?: boolean;
}

export const SLOT_DURATION_15 = '00:15:00';
export const SLOT_DURATION_30 = '00:30:00';

export const DEFAULT_AGENDA_TEMPLATE: AgendaTemplate = {
  workingDays: [1, 2, 3, 4],
  slotMinTime: '09:30:00',
  slotMaxTime: '18:00:00',
  slotDuration: '00:30:00',
  lunchEnabled: true,
  lunchMode: 'recurring',
  lunchStart: '12:00',
  lunchEnd: '13:00',
  schoolZone: null,
  showCancelledSlots: false,
};

const DAY_LABELS: { value: number; label: string }[] = [
  { value: 0, label: 'Dim' },
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mer' },
  { value: 4, label: 'Jeu' },
  { value: 5, label: 'Ven' },
  { value: 6, label: 'Sam' },
];

@Component({
  selector: 'app-agenda-template-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      (click)="close.emit()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agenda-template-modal-title"
    >
      <div
        class="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl"
        (click)="$event.stopPropagation()"
      >
        <h2 id="agenda-template-modal-title" class="text-lg font-semibold text-gray-900 dark:text-white">
          Template de l'agenda
        </h2>
        <p class="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Jours affichés, plage horaire et pause déjeuner récurrente.
        </p>

        <form (ngSubmit)="submit()" class="mt-4 space-y-4">
          <fieldset class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Semaine (jours affichés)</span>
            <div class="flex flex-wrap gap-2">
              @for (d of dayOptions; track d.value) {
                <label class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 cursor-pointer transition"
                  [class.border-indigo-600]="isDaySelected(d.value)"
                  [class.bg-indigo-50]="isDaySelected(d.value)"
                  [class.dark:bg-indigo-900/20]="isDaySelected(d.value)"
                  [class.border-slate-200]="!isDaySelected(d.value)"
                  [class.dark:border-slate-600]="!isDaySelected(d.value)">
                  <input type="checkbox" [checked]="isDaySelected(d.value)" (change)="toggleDay(d.value)" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm font-medium text-gray-700 dark:text-slate-300">{{ d.label }}</span>
                </label>
              }
            </div>
          </fieldset>

          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Ouverture</span>
              <input
                type="time"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="slotMinTimeDisplay()"
                name="slotMinTime"
                (ngModelChange)="slotMinTimeDisplay.set($event)"
              />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Fermeture</span>
              <input
                type="time"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="slotMaxTimeDisplay()"
                name="slotMaxTime"
                (ngModelChange)="slotMaxTimeDisplay.set($event)"
              />
            </label>
          </div>

          <fieldset class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Taille des créneaux</span>
            <div class="flex gap-2">
              <label class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition flex-1 justify-center"
                [class.border-indigo-600]="slotDuration() === SLOT_DURATION_15"
                [class.bg-indigo-50]="slotDuration() === SLOT_DURATION_15"
                [class.dark:bg-indigo-900/20]="slotDuration() === SLOT_DURATION_15"
                [class.border-slate-200]="slotDuration() !== SLOT_DURATION_15"
                [class.dark:border-slate-600]="slotDuration() !== SLOT_DURATION_15">
                <input type="radio" name="slotDuration" [value]="SLOT_DURATION_15" [ngModel]="slotDuration()" (ngModelChange)="slotDuration.set($event)" class="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                <span class="text-sm font-medium text-gray-700 dark:text-slate-300">15 min</span>
              </label>
              <label class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition flex-1 justify-center"
                [class.border-indigo-600]="slotDuration() === SLOT_DURATION_30"
                [class.bg-indigo-50]="slotDuration() === SLOT_DURATION_30"
                [class.dark:bg-indigo-900/20]="slotDuration() === SLOT_DURATION_30"
                [class.border-slate-200]="slotDuration() !== SLOT_DURATION_30"
                [class.dark:border-slate-600]="slotDuration() !== SLOT_DURATION_30">
                <input type="radio" name="slotDuration" [value]="SLOT_DURATION_30" [ngModel]="slotDuration()" (ngModelChange)="slotDuration.set($event)" class="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                <span class="text-sm font-medium text-gray-700 dark:text-slate-300">30 min</span>
              </label>
            </div>
          </fieldset>

          <fieldset class="block">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" [ngModel]="lunchEnabled()" name="lunchEnabled" (ngModelChange)="lunchEnabled.set($event)" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              <span class="text-sm font-medium text-gray-700 dark:text-slate-300">Pause déjeuner</span>
            </label>
            @if (lunchEnabled()) {
              <div class="mt-2 flex gap-2 mb-2">
                <label class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition flex-1 justify-center"
                  [class.border-indigo-600]="lunchMode() === 'recurring'"
                  [class.bg-indigo-50]="lunchMode() === 'recurring'"
                  [class.dark:bg-indigo-900/20]="lunchMode() === 'recurring'"
                  [class.border-slate-200]="lunchMode() !== 'recurring'"
                  [class.dark:border-slate-600]="lunchMode() !== 'recurring'">
                  <input type="radio" name="lunchMode" value="recurring" [ngModel]="lunchMode()" (ngModelChange)="lunchMode.set($event)" class="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm font-medium text-gray-700 dark:text-slate-300">Pause récurrente</span>
                </label>
                <label class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition flex-1 justify-center"
                  [class.border-indigo-600]="lunchMode() === 'perDay'"
                  [class.bg-indigo-50]="lunchMode() === 'perDay'"
                  [class.dark:bg-indigo-900/20]="lunchMode() === 'perDay'"
                  [class.border-slate-200]="lunchMode() !== 'perDay'"
                  [class.dark:border-slate-600]="lunchMode() !== 'perDay'">
                  <input type="radio" name="lunchMode" value="perDay" [ngModel]="lunchMode()" (ngModelChange)="lunchMode.set($event)" class="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm font-medium text-gray-700 dark:text-slate-300">Pause par jour</span>
                </label>
              </div>
              @if (lunchMode() === 'recurring') {
                <div class="grid grid-cols-2 gap-3">
                  <label class="block">
                    <span class="block text-xs text-gray-500 dark:text-slate-400">Début</span>
                    <input type="time" name="lunchRecurringStart" class="mt-0.5 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      [ngModel]="lunchStart()" (ngModelChange)="lunchStart.set($event)" />
                  </label>
                  <label class="block">
                    <span class="block text-xs text-gray-500 dark:text-slate-400">Fin</span>
                    <input type="time" name="lunchRecurringEnd" class="mt-0.5 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      [ngModel]="lunchEnd()" (ngModelChange)="lunchEnd.set($event)" />
                  </label>
                </div>
              }
              @if (lunchMode() === 'perDay') {
                <div class="space-y-2">
                @for (d of workingDaysForLunch(); track d.value) {
                  <div class="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-600 p-2">
                    <span class="w-10 text-sm font-medium text-gray-700 dark:text-slate-300">{{ d.label }}</span>
                    <input
                      type="time"
                      name="lunchStart-{{ d.value }}"
                      class="flex-1 rounded border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1.5 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      [ngModel]="getLunchForDay(d.value).start"
                      (ngModelChange)="setLunchForDay(d.value, $event, getLunchForDay(d.value).end)"
                    />
                    <span class="text-slate-400">→</span>
                    <input
                      type="time"
                      name="lunchEnd-{{ d.value }}"
                      class="flex-1 rounded border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1.5 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      [ngModel]="getLunchForDay(d.value).end"
                      (ngModelChange)="setLunchForDay(d.value, getLunchForDay(d.value).start, $event)"
                    />
                  </div>
                }
              </div>
            }
            }
          </fieldset>

          <fieldset class="block">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" [ngModel]="showCancelledSlots()" name="showCancelledSlots" (ngModelChange)="showCancelledSlots.set($event)" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              <span class="text-sm font-medium text-gray-700 dark:text-slate-300">Afficher les créneaux annulés (hachurés)</span>
            </label>
            <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">Quand activé, les rendez-vous annulés restent visibles sur l'agenda en hachuré.</p>
          </fieldset>

          <fieldset class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Vacances scolaires (zone)</span>
            <p class="text-xs text-gray-500 dark:text-slate-400 mb-2">Affiche les plages de vacances sur l'agenda selon votre académie.</p>
            <div class="flex gap-2 items-end">
              <select
                class="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="schoolZone()"
                name="schoolZone"
                (ngModelChange)="schoolZone.set($event)"
              >
                <option [ngValue]="null">Aucune</option>
                <option value="A">Zone A</option>
                <option value="B">Zone B</option>
                <option value="C">Zone C</option>
                <option value="Corse">Corse</option>
              </select>
              <button
                type="button"
                class="shrink-0 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600 disabled:opacity-60 disabled:pointer-events-none inline-flex items-center gap-2"
                (click)="updateHolidays()"
                [disabled]="syncing()"
              >
                @if (syncing()) {
                  <span class="inline-block size-4 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" aria-hidden="true"></span>
                  <span>Mise à jour…</span>
                } @else {
                  <span>Mettre à jour</span>
                }
              </button>
            </div>
          </fieldset>

          <div class="mt-6 flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600"
              (click)="close.emit()"
            >
              Annuler
            </button>
            <button
              type="submit"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AgendaTemplateModalComponent implements OnInit {
  readonly dayOptions = DAY_LABELS;
  readonly SLOT_DURATION_15 = SLOT_DURATION_15;
  readonly SLOT_DURATION_30 = SLOT_DURATION_30;

  initialTemplate = input<AgendaTemplate | null>(null);

  workingDays = signal<number[]>([]);
  slotMinTimeDisplay = signal('09:30');
  slotMaxTimeDisplay = signal('18:00');
  slotDuration = signal(SLOT_DURATION_30);
  lunchEnabled = signal(true);
  lunchMode = signal<'recurring' | 'perDay'>('recurring');
  lunchByDay = signal<Record<number, LunchSlot>>({});
  lunchStart = signal('12:00');
  lunchEnd = signal('13:00');
  schoolZone = signal<'A' | 'B' | 'C' | 'Corse' | null>(null);
  showCancelledSlots = signal(false);
  syncing = signal(false);

  workingDaysForLunch = computed(() => {
    const days = this.workingDays();
    return DAY_LABELS.filter((d) => days.includes(d.value));
  });

  close = output<void>();
  save = output<AgendaTemplate>();
  holidaysUpdated = output<void>();

  constructor(
    private readonly schoolHolidaysService: SchoolHolidaysService,
    private readonly toast: ToastService,
  ) {}

  ngOnInit(): void {
    const t = this.initialTemplate();
    if (t) this.setTemplate(t);
    else this.setTemplate(DEFAULT_AGENDA_TEMPLATE);
  }

  setTemplate(t: AgendaTemplate): void {
    this.workingDays.set([...t.workingDays]);
    this.slotMinTimeDisplay.set(t.slotMinTime.slice(0, 5));
    this.slotMaxTimeDisplay.set(t.slotMaxTime.slice(0, 5));
    this.slotDuration.set(t.slotDuration ?? SLOT_DURATION_30);
    this.lunchEnabled.set(t.lunchEnabled);
    this.lunchMode.set(t.lunchMode ?? 'recurring');
    this.lunchStart.set(t.lunchStart);
    this.lunchEnd.set(t.lunchEnd);
    this.schoolZone.set(t.schoolZone ?? null);
    this.showCancelledSlots.set(t.showCancelledSlots ?? false);
    if (t.lunchByDay && Object.keys(t.lunchByDay).length > 0) {
      this.lunchByDay.set({ ...t.lunchByDay });
    } else {
      const fallback: LunchSlot = { start: t.lunchStart, end: t.lunchEnd };
      const byDay: Record<number, LunchSlot> = {};
      t.workingDays.forEach((d) => (byDay[d] = { ...fallback }));
      this.lunchByDay.set(byDay);
    }
  }

  getLunchForDay(day: number): LunchSlot {
    const byDay = this.lunchByDay();
    if (byDay[day]) return byDay[day];
    return { start: this.lunchStart(), end: this.lunchEnd() };
  }

  setLunchForDay(day: number, start: string, end: string): void {
    this.lunchByDay.update((prev) => ({ ...prev, [day]: { start, end } }));
  }

  isDaySelected(day: number): boolean {
    return this.workingDays().includes(day);
  }

  toggleDay(day: number): void {
    const current = this.workingDays();
    if (current.includes(day)) {
      this.workingDays.set(current.filter((d) => d !== day));
    } else {
      this.workingDays.set([...current, day].sort((a, b) => a - b));
    }
  }

  submit(): void {
    const min = this.slotMinTimeDisplay();
    const max = this.slotMaxTimeDisplay();
    const mode = this.lunchMode();
    const payload: AgendaTemplate = {
      workingDays: this.workingDays().length ? [...this.workingDays()] : [1, 2, 3, 4, 5],
      slotMinTime: min.length === 5 ? `${min}:00` : '09:30:00',
      slotMaxTime: max.length === 5 ? `${max}:00` : '18:00:00',
      slotDuration: this.slotDuration(),
      lunchEnabled: this.lunchEnabled(),
      lunchMode: mode,
      lunchByDay: this.lunchEnabled() && mode === 'perDay' ? { ...this.lunchByDay() } : undefined,
      lunchStart: this.lunchStart(),
      lunchEnd: this.lunchEnd(),
      schoolZone: this.schoolZone() ?? null,
      showCancelledSlots: this.showCancelledSlots(),
    };
    this.save.emit(payload);
    this.close.emit();
  }

  updateHolidays(): void {
    this.syncing.set(true);
    this.schoolHolidaysService.syncFromGouv().subscribe({
      next: (res) => {
        this.syncing.set(false);
        this.toast.show(`Vacances mises à jour (${res.count} périodes).`);
        this.holidaysUpdated.emit();
      },
      error: () => {
        this.syncing.set(false);
        this.toast.show('Impossible de mettre à jour les vacances.');
      },
    });
  }
}
