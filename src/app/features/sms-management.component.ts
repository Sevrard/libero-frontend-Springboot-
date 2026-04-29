import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  SmsManagementService,
  PendingSmsService,
  type SmsMotifApi,
  type SmsPatternApi,
  type PendingSmsApi,
} from '../core/services';
import { LucideAngularModule } from 'lucide-angular';

const PLACEHOLDER_HINT = 'Ex. {{patientName}}, {{date}}, {{time}}, {{motif}}';

@Component({
  selector: 'app-sms-management',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="p-4 sm:p-6 space-y-10">
      <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Gestion SMS</h1>
      <p class="text-slate-600 dark:text-slate-400">
        Créez des motifs SMS (ex. annulation de séance, rappel RDV) et associez-leur des patterns de message envoyés aux patients.
      </p>

      <!-- SMS en liste d'attente -->
      <section>
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200 mb-4">SMS en liste d'attente</h2>
        @if (loadingPending()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
        } @else if (pendingList().length === 0) {
          <p class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun SMS en attente. Les annulations de créneaux (ou de journée) y sont ajoutées pour envoi manuel.</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Patient</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Téléphone</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Message</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (item of pendingList(); track item.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3 font-medium text-slate-900 dark:text-white">{{ item.patientFirstName }} {{ item.patientLastName }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ item.phone ?? '—' }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300 max-w-xs truncate" [title]="item.body">{{ item.body }}</td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" class="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400" (click)="openSmsDraft(item)" aria-label="Ouvrir l'app SMS">Ouvrir l'app SMS</button>
                      <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="removePending(item)" aria-label="Retirer de la liste">Retirer</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <div class="flex flex-col lg:flex-row gap-6 lg:gap-4">
      <!-- Motifs SMS (30 %) -->
      <section class="w-full lg:w-[30%] lg:min-w-0 lg:shrink-0">
        <div class="flex items-center justify-between gap-3 mb-4">
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200">Motifs SMS</h2>
          <button type="button" class="shrink-0 font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300" (click)="openAddMotifModal()">+ Ajouter un motif SMS</button>
        </div>
        @if (loadingMotifs()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Nom</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (m of motifs(); track m.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3 font-medium text-slate-900 dark:text-white">{{ m.name }}</td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" class="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400" (click)="editMotif(m)" aria-label="Modifier">
                        <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                      </button>
                      @if (!m.sourceDefaultId) {
                        <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteMotif(m)" aria-label="Supprimer">
                          <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="2" class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun motif SMS. Ajoutez-en un (ex. Annulation de séance, Rappel RDV).</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <!-- Patterns SMS (70 %) -->
      <section class="w-full lg:w-[70%] lg:min-w-0">
        <div class="flex items-center justify-between gap-3 mb-4">
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200">Patterns de message</h2>
          <button type="button" class="shrink-0 font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300" (click)="openAddPatternModal()">+ Ajouter un pattern SMS</button>
        </div>
        @if (loadingPatterns()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Motif</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Libellé</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Texte du SMS</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (p of patterns(); track p.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-300">{{ getMotifName(p.smsMotifId) }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ p.name || '—' }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300 max-w-xs truncate" [title]="p.body">{{ p.body }}</td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" class="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400" (click)="editPattern(p)" aria-label="Modifier">
                        <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                      </button>
                      @if (!p.sourceDefaultId) {
                        <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeletePattern(p)" aria-label="Supprimer">
                          <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun pattern. Créez d’abord un motif SMS puis ajoutez des patterns (texte avec placeholders {{ '{{patientName}}' }}, {{ '{{date}}' }}, etc.).</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
      </div>
    </div>

    <!-- Modal motif -->
    @if (showMotifModal()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" (click)="closeMotifModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ editingMotif() ? 'Modifier le motif SMS' : 'Ajouter un motif SMS' }}</h3>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Ex. Annulation de séance, Rappel RDV, Confirmation.</p>
          <form (ngSubmit)="saveMotif()" class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Nom</span>
              <input type="text" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="motifForm.name" name="motifName" required placeholder="Annulation de séance" />
            </label>
            <div class="flex justify-end gap-2 pt-4">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closeMotifModal()">Annuler</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Modal pattern -->
    @if (showPatternModal()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" (click)="closePatternModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl max-h-[90vh] overflow-y-auto" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ editingPattern() ? 'Modifier le pattern SMS' : 'Ajouter un pattern SMS' }}</h3>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Utilisez des placeholders : {{ placeholderHint }}</p>
          <form (ngSubmit)="savePattern()" class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Motif SMS</span>
              <select class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="patternForm.smsMotifId" name="smsMotifId" required>
                <option value="">Choisir un motif…</option>
                @for (m of motifs(); track m.id) {
                  <option [value]="m.id">{{ m.name }}</option>
                }
              </select>
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Libellé (optionnel)</span>
              <input type="text" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="patternForm.name" name="patternName" placeholder="Courte, Avec motif…" />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Texte du SMS</span>
              <div class="mt-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50 disabled:opacity-50 disabled:pointer-events-none"
                  (click)="generatePatternWithAi()"
                  [disabled]="generatingWithAi() || !patternForm.smsMotifId"
                  aria-label="Générer le texte par IA"
                >
                  @if (generatingWithAi()) {
                    Génération…
                  } @else {
                    Générer par IA
                  }
                </button>
              </div>
              <textarea rows="4" class="mt-2 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="patternForm.body" name="body" required [placeholder]="'Bonjour {{patientName}}, votre RDV du {{date}} à {{time}} est annulé.'"></textarea>
              @if (generateError()) {
                <p class="mt-1 text-sm text-red-600 dark:text-red-400">{{ generateError() }}</p>
              }
            </label>
            <div class="flex justify-end gap-2 pt-4">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closePatternModal()">Annuler</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Confirmation suppression motif -->
    @if (deleteMotifConfirm()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" (click)="cancelDeleteMotif()" role="dialog" aria-modal="true">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <p class="text-slate-700 dark:text-slate-200">Supprimer le motif « {{ deleteMotifConfirm()?.name }} » et tous ses patterns ?</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="cancelDeleteMotif()">Annuler</button>
            <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500" (click)="doDeleteMotif()">Supprimer</button>
          </div>
        </div>
      </div>
    }

    <!-- Confirmation suppression pattern -->
    @if (deletePatternConfirm()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" (click)="cancelDeletePattern()" role="dialog" aria-modal="true">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <p class="text-slate-700 dark:text-slate-200">Supprimer ce pattern ?</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="cancelDeletePattern()">Annuler</button>
            <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500" (click)="doDeletePattern()">Supprimer</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class SmsManagementComponent implements OnInit {
  readonly placeholderHint = PLACEHOLDER_HINT;

  loadingMotifs = signal(false);
  loadingPatterns = signal(false);
  loadingPending = signal(false);
  motifs = signal<SmsMotifApi[]>([]);
  patterns = signal<SmsPatternApi[]>([]);
  pendingList = signal<PendingSmsApi[]>([]);

  showMotifModal = signal(false);
  showPatternModal = signal(false);
  editingMotif = signal<SmsMotifApi | null>(null);
  editingPattern = signal<SmsPatternApi | null>(null);
  deleteMotifConfirm = signal<SmsMotifApi | null>(null);
  deletePatternConfirm = signal<SmsPatternApi | null>(null);

  generatingWithAi = signal(false);
  generateError = signal('');

  motifForm = { name: '' };
  patternForm = { smsMotifId: '', name: '', body: '' };

  private motifsMap = computed(() => {
    const map = new Map<string, SmsMotifApi>();
    for (const m of this.motifs()) map.set(m.id, m);
    return map;
  });

  constructor(
    private readonly smsService: SmsManagementService,
    private readonly pendingSmsService: PendingSmsService,
  ) {}

  ngOnInit(): void {
    this.loadMotifs();
    this.loadPatterns();
    this.loadPending();
  }

  loadPending(): void {
    this.loadingPending.set(true);
    this.pendingSmsService.getList().subscribe({
      next: (list) => {
        this.pendingList.set(list);
        this.pendingSmsService.refreshCount();
        this.loadingPending.set(false);
      },
      error: () => this.loadingPending.set(false),
    });
  }

  openSmsDraft(item: PendingSmsApi): void {
    const body = encodeURIComponent(item.body);
    const smsUrl = item.phone
      ? `sms:${encodeURIComponent(item.phone)}?body=${body}`
      : `sms:?body=${body}`;
    window.location.href = smsUrl;
    this.pendingSmsService.remove(item.id).subscribe({
      next: () => this.loadPending(),
    });
  }

  removePending(item: PendingSmsApi): void {
    this.pendingSmsService.remove(item.id).subscribe({
      next: () => this.loadPending(),
    });
  }

  getMotifName(smsMotifId: string): string {
    return this.motifsMap().get(smsMotifId)?.name ?? '—';
  }

  loadMotifs(): void {
    this.loadingMotifs.set(true);
    this.smsService.getMotifs().subscribe({
      next: (list) => {
        this.motifs.set(list);
        this.loadingMotifs.set(false);
      },
      error: () => this.loadingMotifs.set(false),
    });
  }

  loadPatterns(): void {
    this.loadingPatterns.set(true);
    this.smsService.getPatterns().subscribe({
      next: (list) => {
        this.patterns.set(list);
        this.loadingPatterns.set(false);
      },
      error: () => this.loadingPatterns.set(false),
    });
  }

  openAddMotifModal(): void {
    this.editingMotif.set(null);
    this.motifForm = { name: '' };
    this.showMotifModal.set(true);
  }

  editMotif(m: SmsMotifApi): void {
    this.editingMotif.set(m);
    this.motifForm = { name: m.name };
    this.showMotifModal.set(true);
  }

  closeMotifModal(): void {
    this.showMotifModal.set(false);
    this.editingMotif.set(null);
  }

  saveMotif(): void {
    const name = this.motifForm.name?.trim();
    if (!name) return;
    const id = this.editingMotif()?.id;
    if (id) {
      this.smsService.updateMotif(id, { name }).subscribe({
        next: () => {
          this.closeMotifModal();
          this.loadMotifs();
          this.loadPatterns();
        },
      });
    } else {
      this.smsService.createMotif({ name }).subscribe({
        next: () => {
          this.closeMotifModal();
          this.loadMotifs();
        },
      });
    }
  }

  confirmDeleteMotif(m: SmsMotifApi): void {
    this.deleteMotifConfirm.set(m);
  }

  cancelDeleteMotif(): void {
    this.deleteMotifConfirm.set(null);
  }

  doDeleteMotif(): void {
    const m = this.deleteMotifConfirm();
    if (!m) return;
    this.smsService.deleteMotif(m.id).subscribe({
      next: () => {
        this.cancelDeleteMotif();
        this.loadMotifs();
        this.loadPatterns();
      },
    });
  }

  openAddPatternModal(): void {
    this.editingPattern.set(null);
    this.generateError.set('');
    const firstMotifId = this.motifs()[0]?.id ?? '';
    this.patternForm = { smsMotifId: firstMotifId, name: '', body: '' };
    this.showPatternModal.set(true);
  }

  editPattern(p: SmsPatternApi): void {
    this.editingPattern.set(p);
    this.generateError.set('');
    this.patternForm = {
      smsMotifId: p.smsMotifId,
      name: p.name ?? '',
      body: p.body,
    };
    this.showPatternModal.set(true);
  }

  closePatternModal(): void {
    this.showPatternModal.set(false);
    this.editingPattern.set(null);
    this.generateError.set('');
  }

  savePattern(): void {
    const body = this.patternForm.body?.trim();
    const smsMotifId = this.patternForm.smsMotifId;
    if (!body || !smsMotifId) return;
    const id = this.editingPattern()?.id;
    const payload = {
      smsMotifId,
      name: this.patternForm.name?.trim() || undefined,
      body,
    };
    if (id) {
      this.smsService.updatePattern(id, payload).subscribe({
        next: () => {
          this.closePatternModal();
          this.loadPatterns();
          this.loadMotifs();
        },
      });
    } else {
      this.smsService.createPattern(payload).subscribe({
        next: () => {
          this.closePatternModal();
          this.loadPatterns();
          this.loadMotifs();
        },
      });
    }
  }

  confirmDeletePattern(p: SmsPatternApi): void {
    this.deletePatternConfirm.set(p);
  }

  cancelDeletePattern(): void {
    this.deletePatternConfirm.set(null);
  }

  generatePatternWithAi(): void {
    const motifId = this.patternForm.smsMotifId;
    if (!motifId) return;
    const motifName = this.getMotifName(motifId);
    if (!motifName || motifName === '—') return;
    this.generateError.set('');
    this.generatingWithAi.set(true);
    this.smsService.generatePatternBody(motifName).subscribe({
      next: (res) => {
        this.patternForm.body = res.body ?? '';
        this.generatingWithAi.set(false);
      },
      error: (err) => {
        this.generatingWithAi.set(false);
        this.generateError.set(
          err?.error?.message ?? err?.message ?? 'Erreur lors de la génération. Vérifiez GEMINI_API_KEY dans le .env du backend.',
        );
      },
    });
  }

  doDeletePattern(): void {
    const p = this.deletePatternConfirm();
    if (!p) return;
    this.smsService.deletePattern(p.id).subscribe({
      next: () => {
        this.cancelDeletePattern();
        this.loadPatterns();
        this.loadMotifs();
      },
    });
  }
}
