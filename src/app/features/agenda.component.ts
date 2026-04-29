import { Component, OnInit, ViewChild, signal, computed, AfterViewInit, effect } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FullCalendarModule, FullCalendarComponent } from '@fullcalendar/angular';
import { CalendarOptions, EventDropArg, EventClickArg, DateSelectArg, DatesSetArg } from '@fullcalendar/core';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
  AppointmentService,
  AuthService,
  ToastService,
  SchoolHolidaysService,
  PendingSmsService,
  type SchoolHolidayPeriod,
  type AppointmentApi,
} from '../core/services';
import { EmergencyButtonComponent } from '../shared/emergency-button.component';
import { AppointmentDetailModalComponent, type CancelPayload } from '../shared/appointment-detail-modal.component';
import { AddSlotModalComponent } from '../shared/add-slot-modal.component';
import {
  AgendaTemplateModalComponent,
  DEFAULT_AGENDA_TEMPLATE,
  type AgendaTemplate,
} from '../shared/agenda-template-modal.component';

const TEMPLATE_STORAGE_KEY = 'libero_agenda_template';

/** Calcule le dimanche de Pâques (algorithme grégorien, type Meeus/Computus). */
function getEasterSunday(year: number): Date {
  const C = Math.floor(year / 100);
  const N = year - 19 * Math.floor(year / 19);
  const K = Math.floor((C - 17) / 25);
  let I = C - Math.floor(C / 4) - Math.floor((C - K) / 3) + 19 * N + 15;
  I = I - 30 * Math.floor(I / 30);
  I = I - Math.floor(I / 28) * (1 - Math.floor(I / 28) * Math.floor(29 / (I + 1)) * Math.floor((21 - N) / 11));
  let J = year + Math.floor(year / 4) + I + 2 - C + Math.floor(C / 4);
  J = J - 7 * Math.floor(J / 7);
  const L = I - J;
  const M = 3 + Math.floor((L + 40) / 44);
  const D = L + 28 - 31 * Math.floor(M / 4);
  return new Date(year, M - 1, D);
}

/** Jours fériés français pour une année (dates fixes + Pâques, Ascension, Pentecôte). */
function getFrenchPublicHolidays(year: number): Array<{ date: string; name: string }> {
  const easter = getEasterSunday(year);
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d: Date, n: number) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };
  const holidays: Array<{ date: string; name: string }> = [
    { date: `${year}-01-01`, name: 'Jour de l\'an' },
    { date: fmt(addDays(easter, 1)), name: 'Lundi de Pâques' },
    { date: `${year}-05-01`, name: 'Fête du travail' },
    { date: `${year}-05-08`, name: 'Victoire 1945' },
    { date: fmt(addDays(easter, 39)), name: 'Ascension' },
    { date: fmt(addDays(easter, 50)), name: 'Lundi de Pentecôte' },
    { date: `${year}-07-14`, name: 'Fête nationale' },
    { date: `${year}-08-15`, name: 'Assomption' },
    { date: `${year}-11-01`, name: 'Toussaint' },
    { date: `${year}-11-11`, name: 'Armistice 1918' },
    { date: `${year}-12-25`, name: 'Noël' },
  ];
  return holidays;
}

const MOTIF_COLOR_MAP: Record<string, string> = {
  indigo: '#6366f1', red: '#ef4444', slate: '#64748b', emerald: '#10b981',
  amber: '#f59e0b', violet: '#8b5cf6', blue: '#3b82f6', green: '#22c55e',
  orange: '#f97316', pink: '#ec4899', cyan: '#06b6d4', teal: '#14b8a6',
};
function motifColorToHex(color: string | undefined): string {
  if (!color) return MOTIF_COLOR_MAP['indigo'] ?? '#6366f1';
  const c = color.toLowerCase().trim();
  return MOTIF_COLOR_MAP[c] ?? (c.startsWith('#') ? c : MOTIF_COLOR_MAP['indigo']);
}

/** SVG Lucide Building2 (cabinet) — 20×20, stroke currentColor */
const LUCIDE_BUILDING2_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="fc-location-svg"><path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/></svg>';
/** SVG Lucide Car (déplacement) — 20×20, stroke currentColor */
const LUCIDE_CAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="fc-location-svg"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [
    FullCalendarModule,
    RouterLink,
    EmergencyButtonComponent,
    AppointmentDetailModalComponent,
    AddSlotModalComponent,
    AgendaTemplateModalComponent,
  ],
  template: `
    <div class="flex min-h-0 flex-1 flex-col bg-slate-50 dark:bg-slate-900 agenda-page">
      <header class="flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
        <span class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ auth.currentPractitioner()?.name ?? 'Agenda' }}</span>

        <div class="flex items-center gap-1">
          <button type="button" class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700" (click)="navPrev()" aria-label="Période précédente">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button type="button" class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700" (click)="navNext()" aria-label="Période suivante">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
          </button>
          <button type="button" class="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700" (click)="goToday()">Aujourd'hui</button>
          
        </div>

        <h2 class="flex-1 text-center text-lg font-bold text-slate-900 dark:text-white min-w-[200px]">{{ calendarTitle() }}</h2>

       

        <div class="flex flex-col items-end gap-2">
          <app-emergency-button (cancelDayDone)="loadAppointments()" />
        </div>

        <a
          routerLink="/motifs"
          class="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          title="Gestion des motifs"
        >
          Motifs
        </a>

        <button
          type="button"
          class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
          (click)="openTemplateModal()"
          aria-label="Configurer le template de l'agenda"
          title="Configurer le template de l'agenda"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        <div class="flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
          @for (v of viewModes; track v.id + v.label) {
            <button type="button" class="px-3 py-2 text-sm font-medium transition"
              [class.bg-indigo-100]="selectedViewMode() === v.id"
              [class.text-indigo-700]="selectedViewMode() === v.id"
              [class.dark:bg-indigo-600/20]="selectedViewMode() === v.id"
              [class.dark:text-indigo-400]="selectedViewMode() === v.id"
              [class.text-slate-700]="selectedViewMode() !== v.id"
              [class.hover:bg-slate-100]="selectedViewMode() !== v.id"
              [class.dark:text-slate-300]="selectedViewMode() !== v.id"
              [class.dark:hover:bg-slate-700]="selectedViewMode() !== v.id"
              (click)="setView(v)">
              {{ v.label }}
            </button>
          }
        </div>
      </header>

      <div class="agenda-calendar-wrapper flex min-h-0 flex-1 flex-col p-4">
        @if (loading()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement des rendez-vous…</p>
        } @else {
          <full-calendar #calendar [options]="calendarOptions" [events]="allEvents()"></full-calendar>
        }
      </div>
      <!-- Bouton flottant mobile : ouvrir la modale création sans sélectionner sur le calendrier -->
      <button
        type="button"
        class="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 md:hidden"
        (click)="openAddSlotModal(null)"
        aria-label="Ajouter un créneau"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>

    @if (showAddSlotModal()) {
      <app-add-slot-modal
        [initialSlot]="clickedSlot()"
        [existingAppointment]="editAppointment()"
        (close)="closeAddSlotModal()"
        (created)="onSlotCreated()"
      />
    }

    @if (selectedAppointment()) {
      <app-appointment-detail-modal
        [appointment]="selectedAppointment()"
        (close)="selectedAppointment.set(null)"
        (modifySlot)="onModifySlot($event)"
        (cancelSession)="onCancelSession($event)"
      />
    }

    @if (showTemplateModal()) {
      <app-agenda-template-modal
        [initialTemplate]="template()"
        (close)="showTemplateModal.set(false)"
        (save)="onTemplateSave($event)"
        (holidaysUpdated)="onHolidaysUpdated()"
      />
    }
  `,
  styleUrl: './agenda.component.css',
})
export class AgendaComponent implements OnInit, AfterViewInit {
  @ViewChild('calendar') calendarRef!: FullCalendarComponent;

  loading = signal(false);
  fullAppointments = signal<AppointmentApi[]>([]);
  selectedAppointment = signal<AppointmentApi | null>(null);
  /** Rendez-vous à éditer (modale add-slot en mode édition). */
  editAppointment = signal<AppointmentApi | null>(null);
  showAddSlotModal = signal(false);
  calendarTitle = signal('');
  currentView = signal('timeGridWeek');
  datePickerValue = signal('');
  selectedViewMode = signal('timeGridWeek');
  /** Créneau pré-rempli au clic sur une case (date + startTime + endTime) */
  clickedSlot = signal<{ date: string; startTime: string; endTime: string } | null>(null);

  showTemplateModal = signal(false);
  template = signal<AgendaTemplate>(DEFAULT_AGENDA_TEMPLATE);
  /** Incrémenté après une mise à jour des vacances pour forcer le rechargement des plages. */
  holidaysRefreshVersion = signal(0);
  visibleRangeStart = signal<Date | null>(null);
  visibleRangeEnd = signal<Date | null>(null);

  viewModes = [
    { id: 'dayGridMonth', label: 'Mois' },
    { id: 'timeGridWeek', label: 'Semaine' },
    { id: 'timeGridDay', label: 'Jour' },
  ];

  events = computed(() => {
    const list = this.fullAppointments();
    const showCancelled = this.template().showCancelledSlots ?? false;
    return list
      .filter((a) => a.status === 'SCHEDULED' || (showCancelled && (a.status === 'CANCELLED' || a.status === 'ABSENCE_TARDIVE')))
      .map((a) => {
        const color = a.motifColor ?? a.appointmentReason?.color;
        const hex = motifColorToHex(color ?? undefined);
        const isCancelled = a.status === 'CANCELLED' || a.status === 'ABSENCE_TARDIVE';
        return {
          id: a.id,
          title: this.buildEventTitle(a),
          start: a.startAt,
          end: a.endAt,
          backgroundColor: hex,
          borderColor: hex,
          classNames: isCancelled ? ['fc-cancelled'] : [],
          extendedProps: {
            locationType: a.locationType === 'deplacement' ? 'deplacement' : 'cabinet',
          },
        };
      });
  });

  lunchEvents = computed(() => {
    const t = this.template();
    if (!t.lunchEnabled) return [];
    const start = this.visibleRangeStart();
    const end = this.visibleRangeEnd();
    if (!start || !end) return [];
    const out: { start: Date; end: Date; display: 'background'; classNames: string[] }[] = [];
    const cur = new Date(start);
    cur.setHours(0, 0, 0, 0);
    const endDate = new Date(end);
    endDate.setHours(23, 59, 59, 999);
    const defaultSlot = { start: t.lunchStart, end: t.lunchEnd };
    const usePerDay = t.lunchMode === 'perDay' && t.lunchByDay && Object.keys(t.lunchByDay).length > 0;
    while (cur <= endDate) {
      const day = cur.getDay();
      if (t.workingDays.includes(day)) {
        const slot = usePerDay && t.lunchByDay![day] ? t.lunchByDay![day] : defaultSlot;
        const [sh, sm] = slot.start.split(':').map(Number);
        const [eh, em] = slot.end.split(':').map(Number);
        out.push({
          start: new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), sh, sm),
          end: new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), eh, em),
          display: 'background',
          classNames: ['!bg-slate-200', 'dark:!bg-slate-600'],
        });
      }
      cur.setDate(cur.getDate() + 1);
    }
    return out;
  });

  /** Jours fériés français en arrière-plan sur la plage visible. */
  holidayEvents = computed(() => {
    const start = this.visibleRangeStart();
    const end = this.visibleRangeEnd();
    if (!start || !end) return [];
    const out: Array<{ start: Date; end: Date; display: 'background'; classNames: string[]; title?: string; extendedProps?: { title: string } }> = [];
    const startYear = start.getFullYear();
    const endYear = end.getFullYear();
    const rangeStart = start.getTime();
    const rangeEnd = end.getTime();
    for (let y = startYear; y <= endYear; y++) {
      for (const h of getFrenchPublicHolidays(y)) {
        const d = new Date(h.date + 'T00:00:00');
        const dayStart = d.getTime();
        const dayEnd = d.getTime() + 24 * 60 * 60 * 1000 - 1;
        if (dayEnd >= rangeStart && dayStart <= rangeEnd) {
          out.push({
            start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0),
            end: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59),
            display: 'background',
            classNames: ['fc-jour-ferie'],
            title: h.name,
            extendedProps: { title: h.name },
          });
        }
      }
    }
    return out;
  });

  /** Données vacances scolaires (remplies par effet selon la zone). */
  schoolHolidaysData = signal<SchoolHolidayPeriod[]>([]);

  /** Vacances scolaires en arrière-plan sur la plage visible. */
  schoolHolidayEvents = computed(() => {
    const start = this.visibleRangeStart();
    const end = this.visibleRangeEnd();
    const periods = this.schoolHolidaysData();
    if (!start || !end || !periods.length) return [];
    const rangeStart = start.getTime();
    const rangeEnd = end.getTime();
    const out: Array<{ start: Date; end: Date; display: 'background'; classNames: string[]; title?: string; extendedProps?: { title: string } }> = [];
    for (const p of periods) {
      const ps = p.start.getTime();
      const pe = p.end.getTime();
      if (pe >= rangeStart && ps <= rangeEnd) {
        out.push({
          start: p.start,
          end: p.end,
          display: 'background',
          classNames: ['fc-vacances-scolaires'],
          title: p.name,
          extendedProps: { title: p.name },
        });
      }
    }
    return out;
  });

  allEvents = computed(() => [
    ...this.holidayEvents(),
    ...this.schoolHolidayEvents(),
    ...this.lunchEvents(),
    ...this.events(),
  ]);

  calendarOptions: CalendarOptions = {
    initialView: 'timeGridWeek',
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    locale: 'fr',
    headerToolbar: false,
    allDaySlot: false,
    expandRows: true,
    views: {},
    dayHeaderFormat: { weekday: 'short', day: 'numeric' },
    slotMinTime: DEFAULT_AGENDA_TEMPLATE.slotMinTime,
    slotMaxTime: DEFAULT_AGENDA_TEMPLATE.slotMaxTime,
    hiddenDays: [0, 5, 6],
    slotDuration: DEFAULT_AGENDA_TEMPLATE.slotDuration,
    nowIndicator: true,
    editable: true,
    selectable: true,
    /** Sur tactile, la sélection nécessite un long-press par défaut ; 1 ms permet un tap rapide comme sur desktop */
    selectLongPressDelay: 1,
    eventStartEditable: true,
    eventDurationEditable: true,
    select: (arg) => this.onDateSelect(arg),
    eventDrop: (arg) => this.onEventDrop(arg),
    eventClick: (arg) => this.onEventClick(arg),
    eventDidMount: (arg) => this.onEventDidMount(arg),
    datesSet: (arg) => this.onDatesSet(arg),
  };

  constructor(
    private readonly appointmentService: AppointmentService,
    private readonly toastService: ToastService,
    private readonly schoolHolidaysService: SchoolHolidaysService,
    readonly auth: AuthService,
    private readonly pendingSmsService: PendingSmsService,
  ) {
    effect(() => {
      const zone = this.template().schoolZone ?? null;
      const start = this.visibleRangeStart();
      const end = this.visibleRangeEnd();
      this.holidaysRefreshVersion(); // force refetch when holidays are synced
      if (!zone || !start || !end) {
        this.schoolHolidaysData.set([]);
        return;
      }
      const startYear = start.getFullYear();
      const endYear = end.getFullYear();
      this.schoolHolidaysService.getHolidays(zone, startYear, endYear).subscribe({
        next: (periods) => this.schoolHolidaysData.set(periods),
        error: () => this.schoolHolidaysData.set([]),
      });
    });
  }

  ngOnInit(): void {
    this.loadTemplateFromStorage();
    this.loadAppointments();
  }

  private loadTemplateFromStorage(): void {
    try {
      const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AgendaTemplate;
        if (parsed.workingDays?.length != null && parsed.slotMinTime && parsed.slotMaxTime) {
          if (!parsed.slotDuration) parsed.slotDuration = '00:30:00';
          if (!parsed.lunchMode) parsed.lunchMode = 'recurring';
          this.template.set(parsed);
          this.applyTemplateToOptions(parsed);
        }
      } else {
        this.applyTemplateToOptions(DEFAULT_AGENDA_TEMPLATE);
      }
    } catch {
      this.applyTemplateToOptions(DEFAULT_AGENDA_TEMPLATE);
    }
  }

  private applyTemplateToOptions(t: AgendaTemplate): void {
    this.calendarOptions.slotMinTime = t.slotMinTime;
    this.calendarOptions.slotMaxTime = t.slotMaxTime;
    this.calendarOptions.slotDuration = t.slotDuration ?? '00:30:00';
    this.calendarOptions.hiddenDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => !t.workingDays.includes(d));
  }

  ngAfterViewInit(): void {}

  onDatesSet(arg: DatesSetArg): void {
    const view = arg.view;
    this.calendarTitle.set(view.title);
    this.currentView.set(view.type);
    const start = arg.start;
    const end = arg.end;
    if (start) this.datePickerValue.set(start.toISOString().slice(0, 10));
    if (start) this.visibleRangeStart.set(start);
    if (end) this.visibleRangeEnd.set(end);
  }

  navPrev(): void {
    this.calendarRef?.getApi()?.prev();
  }

  navNext(): void {
    this.calendarRef?.getApi()?.next();
  }

  goToday(): void {
    this.calendarRef?.getApi()?.today();
  }

  onDatePickerChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    if (!value) return;
    this.calendarRef?.getApi()?.gotoDate(value);
  }

  setView(viewIdOrOption: string | { id: string; viewId?: string }): void {
    const v = typeof viewIdOrOption === 'string'
      ? { id: viewIdOrOption, viewId: viewIdOrOption }
      : viewIdOrOption;
    const apiViewId = v.viewId ?? v.id;
    this.calendarRef?.getApi()?.changeView(apiViewId);
    this.selectedViewMode.set(v.id);
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.appointmentService.getAll().subscribe({
      next: (appointments) => {
        this.fullAppointments.set(appointments);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private buildEventTitle(a: AppointmentApi): string {
    const patient = a.patient;
    const namePart = patient
      ? `${patient.lastName} ${patient.firstName.charAt(0).toUpperCase()}.`
      : 'Rendez-vous';
    const motif = a.appointmentReason?.name;
    let title = motif ? `${namePart} · ${motif}` : namePart;
    const total = (a.totalCents != null && a.totalCents > 0) ? a.totalCents : (a.tarifCents ?? 0) + (a.baseForfaitCents ?? 0) + (a.ikCents ?? 0);
    if (total > 0) {
      title += ` — ${(total / 100).toFixed(2)} €`;
    }
    return title;
  }

  /** Affiche l’icône Lucide cabinet/voiture dans le coin supérieur droit du créneau. */
  private onEventDidMount(arg: { el: HTMLElement; event: { extendedProps?: Record<string, unknown> } }): void {
    const locationType = arg.event.extendedProps?.['locationType'] as string | undefined;
    if (!locationType || (locationType !== 'cabinet' && locationType !== 'deplacement')) return;
    const main = arg.el.querySelector('.fc-event-main') as HTMLElement | null;
    if (!main) return;
    main.style.position = 'relative';
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.classList.add('fc-event-location-icon');
    span.innerHTML = locationType === 'deplacement' ? LUCIDE_CAR_SVG : LUCIDE_BUILDING2_SVG;
    main.appendChild(span);
  }

  private onEventDrop(arg: EventDropArg): void {
    const id = arg.event.id;
    if (!id) return;
    const start = arg.event.start;
    const end = arg.event.end;
    if (!start || !end) return;

    this.appointmentService.update(id, {
      startAt: start.toISOString(),
      endAt: end.toISOString(),
    }).subscribe({
      next: () => {
        this.loadAppointments();
      },
      error: () => {
        arg.revert();
      },
    });
  }

  private onEventClick(arg: EventClickArg): void {
    const id = arg.event.id;
    if (!id) return;
    const apt = this.fullAppointments().find((a) => a.id === id) ?? null;
    this.selectedAppointment.set(apt);
  }

  /** Clic sur une case vide du calendrier : ouvre la modale avec date/heure pré-remplies */
  private onDateSelect(arg: DateSelectArg): void {
    const start = arg.start;
    const end = arg.end;
    const date = start.toISOString().slice(0, 10);
    const startTime = start.toTimeString().slice(0, 5);
    const endTime = end.toTimeString().slice(0, 5);
    this.clickedSlot.set({ date, startTime, endTime });
    this.showAddSlotModal.set(true);
  }

  openAddSlotModal(slot: { date: string; startTime: string; endTime: string } | null): void {
    this.clickedSlot.set(slot);
    this.showAddSlotModal.set(true);
  }

  closeAddSlotModal(): void {
    this.showAddSlotModal.set(false);
    this.clickedSlot.set(null);
    this.editAppointment.set(null);
  }

  onSlotCreated(): void {
    this.closeAddSlotModal();
    this.loadAppointments();
  }

  onModifySlot(apt: AppointmentApi): void {
    this.selectedAppointment.set(null);
    this.editAppointment.set(apt);
    this.clickedSlot.set({
      date: apt.startAt.slice(0, 10),
      startTime: apt.startAt.slice(11, 16),
      endTime: apt.endAt.slice(11, 16),
    });
    this.showAddSlotModal.set(true);
  }

  onCancelSession(payload: CancelPayload): void {
    const { id, category, reason, smsMotifId } = payload;
    this.appointmentService.update(id, {
      status: 'CANCELLED',
      cancellationCategory: category,
      cancellationReason: reason ?? undefined,
      smsMotifId,
    }).subscribe({
      next: () => {
        this.selectedAppointment.set(null);
        this.loadAppointments();
        this.pendingSmsService.refreshCount();
        this.toastService.show('Annulation enregistrée.');
      },
      error: () => {},
    });
  }

  openTemplateModal(): void {
    this.showTemplateModal.set(true);
  }

  onTemplateSave(t: AgendaTemplate): void {
    this.template.set(t);
    try {
      localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(t));
    } catch {}
    this.applyTemplateToOptions(t);
    const api = this.calendarRef?.getApi();
    if (api) {
      api.setOption('slotMinTime', t.slotMinTime);
      api.setOption('slotMaxTime', t.slotMaxTime);
      api.setOption('slotDuration', t.slotDuration ?? '00:30:00');
      api.setOption('hiddenDays', [0, 1, 2, 3, 4, 5, 6].filter((d) => !t.workingDays.includes(d)));
      api.refetchEvents();
    }
    this.showTemplateModal.set(false);
  }

  onHolidaysUpdated(): void {
    this.holidaysRefreshVersion.update((v) => v + 1);
  }
}
