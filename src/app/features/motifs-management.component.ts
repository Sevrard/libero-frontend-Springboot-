import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AppointmentReasonService,
  AbsenceReasonService,
  NomenclatureService,
  type NomenclatureUpdateResult,
  type AppointmentReasonApi,
  type DefaultAppointmentReasonApi,
  type AbsenceReasonApi,
} from '../core/services';
import { LucideAngularModule } from 'lucide-angular';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const COLOR_CLASSES: Record<string, string> = {
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-600/40 dark:text-slate-200',
  green: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
};

@Component({
  selector: 'app-motifs-management',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="p-4 sm:p-6 space-y-10">
      <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Gestion des motifs</h1>

      <!-- Motifs de RDV -->
      <section>
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200 mb-4">Motifs de RDV</h2>
        @if (loadingRdv()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Nom</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Durée</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">En ligne</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Réglages</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (m of rdvMerged(); track m.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3">
                      <span class="inline-flex rounded-full px-3 py-1 text-sm font-medium" [class]="pillClass(m.color)">{{ m.name }}</span>
                    </td>
                    <td class="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{{ m.durationMinutes }} min</td>
                    <td class="px-4 py-3">
                      <span class="inline-flex h-2.5 w-2.5 rounded-full" [class.bg-blue-500]="m.isOnline" [class.bg-red-500]="!m.isOnline" [attr.aria-label]="m.isOnline ? 'En ligne' : 'Hors ligne'"></span>
                    </td>
                    <td class="px-4 py-3">
                      @if (m.hasComment) {
                        <i-lucide name="message-circle" [size]="18" class="text-slate-500 dark:text-slate-400" aria-hidden="true"></i-lucide>
                      } @else {
                        <span class="text-slate-400">—</span>
                      }
                    </td>
                    <td class="px-4 py-3 text-right">
                      @if (!m.isDefault) {
                        <button type="button" class="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="editRdv(m)" aria-label="Modifier">
                          <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                        <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteRdv(m)" aria-label="Supprimer">
                          <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                      } @else {
                        <span class="text-slate-400 text-sm">—</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun motif. Ajoutez-en un.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="mt-4">
            <button type="button" class="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300" (click)="openAddRdvModal()">+ Ajouter un motif de RDV</button>
          </div>
        }
      </section>

      <!-- Motifs d'absence -->
      <section>
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200 mb-4">Motifs d'absence</h2>
        @if (loadingAbsence()) {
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
                @for (m of absenceReasonsFiltered(); track m.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3">
                      <span class="inline-flex rounded-full px-3 py-1 text-sm font-medium" [class]="pillClass(m.color)">
                        {{ m.name }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" class="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="editAbsence(m)" aria-label="Modifier">
                        <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                      </button>
                      @if (m.practitionerId) {
                        <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteAbsence(m)" aria-label="Supprimer">
                          <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="mt-4">
            <button type="button" class="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300" (click)="openAddAbsenceModal()">+ Ajouter un motif d'absence</button>
          </div>
        }
      </section>

      <!-- Nomenclature actes orthophonie (en bas) -->
      <section class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">Nomenclature actes orthophonie (AMO)</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-4">
          Ajoutez des actes à la main ou importez un CSV (format : Code;Coefficient;Libellé, séparateur ;). Liste en base, modifiable à la volée.
        </p>
        <div class="flex flex-wrap gap-2 mb-4">
          <button type="button" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600" (click)="openAddAmoModal()">
            Ajouter un AMO à la main
          </button>
          <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600" (click)="openImportCsvModal()">
            Importer depuis un CSV
          </button>
          <div class="flex flex-wrap items-center gap-2">
            <label class="text-sm text-slate-600 dark:text-slate-400">Lettre-clé AMO</label>
            <input type="text" inputmode="decimal" class="w-20 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white" [(ngModel)]="lettreCleAmo" name="lettreCleAmo" placeholder="2.60" />
            <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50" [disabled]="nomenclatureLoading()" (click)="updateNomenclatureAndDownloadPdf()">
              @if (nomenclatureLoading()) { Téléchargement… } @else { Télécharger le rapport PDF }
            </button>
          </div>
        </div>
        @if (nomenclatureError()) {
          <p class="mb-4 text-sm text-red-600 dark:text-red-400">{{ nomenclatureError() }}</p>
        }
        @if (actesLoading()) {
          <p class="text-slate-500 dark:text-slate-400">Chargement des actes…</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Code acte</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Coefficient</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Libellé</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (a of actesMerged(); track a.isDefault ? 'd-' + a.code_acte : 'o-' + a.code_acte) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">{{ a.code_acte }}</td>
                    <td class="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{{ a.coefficient }}</td>
                    <td class="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 max-w-xs truncate" [title]="a.libelle">{{ a.libelle }}</td>
                    <td class="px-4 py-3 text-right">
                      @if (!a.isDefault) {
                        <button type="button" class="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="editAmo(a)" aria-label="Modifier">
                          <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                        <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteAmo(a)" aria-label="Supprimer">
                          <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                        </button>
                      } @else {
                        <span class="text-slate-400 text-sm">—</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun acte. Ajoutez-en ou importez un CSV.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    @if (showRdvModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeRdvModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ editingRdv() ? 'Modifier le motif' : 'Ajouter un motif de RDV' }}</h3>
          <form (ngSubmit)="saveRdv()" class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Nom</span>
              <input type="text" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="rdvForm.name" name="name" required />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Durée (min)</span>
              <input type="number" min="5" step="5" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="rdvForm.durationMinutes" name="durationMinutes" />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Couleur</span>
              <div class="mt-1 flex flex-wrap gap-2">
                @for (c of colorOptions; track c) {
                  <button type="button" (click)="rdvForm.color = c" [class]="pillClass(c) + (rdvForm.color === c ? ' ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500' : '')" class="rounded-full px-3 py-1.5 text-sm font-medium capitalize transition-all">
                    {{ c }}
                  </button>
                }
              </div>
            </label>
            <label class="flex items-center gap-2">
              <input type="checkbox" class="rounded border-slate-300" [(ngModel)]="rdvForm.isOnline" name="isOnline" />
              <span class="text-sm text-slate-700 dark:text-slate-300">En ligne</span>
            </label>
            <label class="flex items-center gap-2">
              <input type="checkbox" class="rounded border-slate-300" [(ngModel)]="rdvForm.hasComment" name="hasComment" />
              <span class="text-sm text-slate-700 dark:text-slate-300">Commentaire / réglage</span>
            </label>
            <div class="flex justify-end gap-2 pt-4">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closeRdvModal()">Annuler</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (showAbsenceModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeAbsenceModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ editingAbsence() ? 'Modifier le motif' : "Ajouter un motif d'absence" }}</h3>
          <form (ngSubmit)="saveAbsence()" class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Nom</span>
              <input type="text" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="absenceForm.name" name="name" required />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Couleur</span>
              <div class="mt-1 flex flex-wrap gap-2">
                @for (c of colorOptions; track c) {
                  <button type="button" (click)="absenceForm.color = c" [class]="pillClass(c) + (absenceForm.color === c ? ' ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500' : '')" class="rounded-full px-3 py-1.5 text-sm font-medium capitalize transition-all">
                    {{ c }}
                  </button>
                }
              </div>
            </label>
            <div class="flex justify-end gap-2 pt-4">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closeAbsenceModal()">Annuler</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (deleteConfirm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="cancelDelete()" role="dialog" aria-modal="true">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <p class="text-slate-700 dark:text-slate-200">Supprimer ce motif ?</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="cancelDelete()">Annuler</button>
            <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500" (click)="doDelete()">Supprimer</button>
          </div>
        </div>
      </div>
    }

    <!-- Modal ajout AMO à la main -->
    @if (showAddAmoModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeAddAmoModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ editingAmo() ? 'Modifier l\'AMO' : 'Ajouter un AMO' }}</h3>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Format : ex. AMO 24, coefficient 24.0, libellé.</p>
          <form (ngSubmit)="submitAddAmo()" class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Code acte</span>
              <input type="text" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="amoForm.code_acte" name="code_acte" placeholder="AMO 24" required [readonly]="!!editingAmo()" />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Coefficient</span>
              <input type="number" step="0.01" min="0" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="amoForm.coefficient" name="coefficient" placeholder="24" required />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Libellé</span>
              <textarea rows="3" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-slate-900 dark:text-white" [(ngModel)]="amoForm.libelle" name="libelle" placeholder="Bilan des troubles…" required></textarea>
            </label>
            @if (amoError()) {
              <p class="text-sm text-red-600 dark:text-red-400">{{ amoError() }}</p>
            }
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closeAddAmoModal()">Annuler</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" [disabled]="amoSubmitting()">{{ editingAmo() ? 'Enregistrer' : 'Enregistrer' }}</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Modal validation AMO enregistré -->
    @if (showAmoSuccessModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeAmoSuccessModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl text-center" (click)="$event.stopPropagation()">
          <p class="text-slate-800 dark:text-slate-200 font-medium">AMO enregistré avec succès.</p>
          <button type="button" class="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" (click)="closeAmoSuccessModal()">OK</button>
        </div>
      </div>
    }

    <!-- Modal confirmation suppression AMO -->
    @if (deleteAmoConfirm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="cancelDeleteAmo()" role="dialog" aria-modal="true">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
          <p class="text-slate-700 dark:text-slate-200">Supprimer l'acte {{ deleteAmoConfirm()?.code_acte }} ?</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="cancelDeleteAmo()">Annuler</button>
            <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500" (click)="doDeleteAmo()">Supprimer</button>
          </div>
        </div>
      </div>
    }

    <!-- Modal import CSV -->
    @if (showImportCsvModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeImportCsvModal()" role="dialog" aria-modal="true">
        <div class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl max-h-[90vh] overflow-y-auto" (click)="$event.stopPropagation()">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Importer des AMO depuis un CSV</h3>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Format : une ligne par acte, séparateur point-virgule (;). Ex. : AMO 24;24.0;Bilan des troubles de la communication…</p>
          <div class="mt-4 space-y-3">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Fichier CSV</span>
              <input type="file" accept=".csv,.txt" class="mt-1 block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-indigo-600 dark:file:bg-indigo-900/30 dark:file:text-indigo-300" (change)="onCsvFileSelected($event)" />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 dark:text-slate-300">Ou coller le contenu</span>
              <textarea rows="8" class="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono" [(ngModel)]="csvContent" name="csvContent" placeholder="AMO 24;24.0;Bilan des troubles...&#10;AMO 34;34.0;Bilan de la phonation"></textarea>
            </label>
            @if (csvImportError()) {
              <p class="text-sm text-red-600 dark:text-red-400">{{ csvImportError() }}</p>
            }
            @if (csvImportSuccess()) {
              <p class="text-sm text-green-600 dark:text-green-400">{{ csvImportSuccess() }}</p>
            }
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" (click)="closeImportCsvModal()">Fermer</button>
              <button type="button" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" [disabled]="csvImportSubmitting()" (click)="submitImportCsv()">
                @if (csvImportSubmitting()) { Import… } @else { Importer }
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class MotifsManagementComponent implements OnInit {
  loadingRdv = signal(false);
  loadingAbsence = signal(false);
  rdvDefault = signal<DefaultAppointmentReasonApi[]>([]);
  rdvOwn = signal<AppointmentReasonApi[]>([]);
  absenceReasons = signal<AbsenceReasonApi[]>([]);
  rdvDefaultFiltered = computed(() => this.rdvDefault().filter((m) => m.name?.trim()));
  rdvOwnFiltered = computed(() => this.rdvOwn().filter((m) => m.name?.trim()));
  /** Motifs visibles : uniquement ceux du praticien (les motifs par défaut ne sont plus listés). */
  rdvMerged = computed(() =>
    this.rdvOwnFiltered().map((m) => ({ ...m, isDefault: !!m.sourceDefaultId })),
  );
  /** Motifs d'absence avec un nom non vide */
  absenceReasonsFiltered = computed(() => this.absenceReasons().filter((m) => m.name?.trim()));
  showRdvModal = signal(false);
  showAbsenceModal = signal(false);
  editingRdv = signal<AppointmentReasonApi | null>(null);
  editingAbsence = signal<AbsenceReasonApi | null>(null);
  deleteConfirm = signal<'rdv' | 'absence' | null>(null);
  toDeleteRdv = signal<AppointmentReasonApi | null>(null);
  toDeleteAbsence = signal<AbsenceReasonApi | null>(null);

  nomenclatureLoading = signal(false);
  nomenclatureError = signal('');

  showAddAmoModal = signal(false);
  showImportCsvModal = signal(false);
  showAmoSuccessModal = signal(false);
  editingAmo = signal<{ code_acte: string; coefficient: number; libelle: string } | null>(null);
  deleteAmoConfirm = signal<{ code_acte: string; coefficient: number; libelle: string } | null>(null);
  actesDefault = signal<Array<{ code_acte: string; coefficient: number; libelle: string }>>([]);
  actesOwn = signal<Array<{ code_acte: string; coefficient: number; libelle: string; practitioner_id: string }>>([]);
  actesLoading = signal(false);
  /** Actes visibles : uniquement ceux du praticien (les actes par défaut ne sont plus listés). */
  actesMerged = computed(() => this.actesOwn().map((a) => ({ ...a, isDefault: false as const })));

  amoForm = { code_acte: '', coefficient: 0, libelle: '' };
  amoError = signal('');
  amoSubmitting = signal(false);
  /** Valeur lettre-clé AMO pour le rapport PDF (par défaut 2.60) */
  lettreCleAmo = '2.60';
  csvContent = '';
  csvImportError = signal('');
  csvImportSuccess = signal('');
  csvImportSubmitting = signal(false);

  rdvForm = { name: '', color: 'indigo', durationMinutes: 30, isOnline: true, hasComment: false };
  absenceForm = { name: '', color: 'slate' };

  colorOptions = ['indigo', 'blue', 'purple', 'red', 'amber', 'slate', 'green', 'orange', 'yellow'];

  constructor(
    private readonly rdvService: AppointmentReasonService,
    private readonly absenceService: AbsenceReasonService,
    private readonly nomenclatureService: NomenclatureService,
  ) {}

  ngOnInit(): void {
    this.loadRdv();
    this.loadAbsence();
    this.loadActes();
  }

  pillClass(color: string): string {
    return COLOR_CLASSES[color] ?? COLOR_CLASSES['slate'];
  }

  loadRdv(): void {
    this.loadingRdv.set(true);
    this.rdvService.getAll().subscribe({
      next: (res) => {
        this.rdvDefault.set(res.default);
        this.rdvOwn.set(res.own);
        this.loadingRdv.set(false);
      },
      error: () => this.loadingRdv.set(false),
    });
  }

  loadAbsence(): void {
    this.loadingAbsence.set(true);
    this.absenceService.getAll().subscribe({
      next: (list) => { this.absenceReasons.set(list); this.loadingAbsence.set(false); },
      error: () => this.loadingAbsence.set(false),
    });
  }

  openAddRdvModal(): void {
    this.editingRdv.set(null);
    this.rdvForm = { name: '', color: 'indigo', durationMinutes: 30, isOnline: true, hasComment: false };
    this.showRdvModal.set(true);
  }

  editRdv(m: AppointmentReasonApi): void {
    this.editingRdv.set(m);
    this.rdvForm = { name: m.name, color: m.color, durationMinutes: m.durationMinutes, isOnline: m.isOnline, hasComment: m.hasComment };
    this.showRdvModal.set(true);
  }

  closeRdvModal(): void {
    this.showRdvModal.set(false);
    this.editingRdv.set(null);
  }

  saveRdv(): void {
    const name = this.rdvForm.name?.trim();
    if (!name) return;
    const id = this.editingRdv()?.id;
    const body = { ...this.rdvForm, name };
    if (id) {
      this.rdvService.update(id, body).subscribe({
        next: () => { this.closeRdvModal(); this.loadRdv(); },
      });
    } else {
      this.rdvService.create(body).subscribe({
        next: () => { this.closeRdvModal(); this.loadRdv(); },
      });
    }
  }

  confirmDeleteRdv(m: AppointmentReasonApi): void {
    this.toDeleteRdv.set(m);
    this.toDeleteAbsence.set(null);
    this.deleteConfirm.set('rdv');
  }

  openAddAbsenceModal(): void {
    this.editingAbsence.set(null);
    this.absenceForm = { name: '', color: 'slate' };
    this.showAbsenceModal.set(true);
  }

  editAbsence(m: AbsenceReasonApi): void {
    this.editingAbsence.set(m);
    this.absenceForm = { name: m.name, color: m.color };
    this.showAbsenceModal.set(true);
  }

  closeAbsenceModal(): void {
    this.showAbsenceModal.set(false);
    this.editingAbsence.set(null);
  }

  saveAbsence(): void {
    const name = this.absenceForm.name?.trim();
    if (!name) return;
    const id = this.editingAbsence()?.id;
    const body = { ...this.absenceForm, name };
    if (id) {
      this.absenceService.update(id, body).subscribe({
        next: () => { this.closeAbsenceModal(); this.loadAbsence(); },
      });
    } else {
      this.absenceService.create(body).subscribe({
        next: () => { this.closeAbsenceModal(); this.loadAbsence(); },
      });
    }
  }

  confirmDeleteAbsence(m: AbsenceReasonApi): void {
    this.toDeleteAbsence.set(m);
    this.toDeleteRdv.set(null);
    this.deleteConfirm.set('absence');
  }

  cancelDelete(): void {
    this.deleteConfirm.set(null);
    this.toDeleteRdv.set(null);
    this.toDeleteAbsence.set(null);
  }

  doDelete(): void {
    const rdv = this.toDeleteRdv();
    const absence = this.toDeleteAbsence();
    if (rdv) {
      this.rdvService.delete(rdv.id).subscribe({
        next: () => { this.cancelDelete(); this.loadRdv(); },
      });
    } else if (absence) {
      this.absenceService.delete(absence.id).subscribe({
        next: () => { this.cancelDelete(); this.loadAbsence(); },
      });
    }
  }

  updateNomenclatureAndDownloadPdf(): void {
    this.nomenclatureError.set('');
    this.nomenclatureLoading.set(true);
    this.nomenclatureService.update().subscribe({
      next: (result) => {
        this.nomenclatureLoading.set(false);
        this.downloadResultPdf(result);
      },
      error: (err) => {
        this.nomenclatureLoading.set(false);
        this.nomenclatureError.set(err?.error?.message ?? err?.message ?? 'Erreur lors du téléchargement.');
      },
    });
  }

  openAddAmoModal(): void {
    this.editingAmo.set(null);
    this.amoForm = { code_acte: '', coefficient: 0, libelle: '' };
    this.amoError.set('');
    this.showAddAmoModal.set(true);
  }

  editAmo(a: { code_acte: string; coefficient: number; libelle: string }): void {
    this.editingAmo.set(a);
    this.amoForm = { code_acte: a.code_acte, coefficient: a.coefficient, libelle: a.libelle };
    this.amoError.set('');
    this.showAddAmoModal.set(true);
  }

  closeAddAmoModal(): void {
    this.showAddAmoModal.set(false);
    this.editingAmo.set(null);
  }

  closeAmoSuccessModal(): void {
    this.showAmoSuccessModal.set(false);
  }

  loadActes(): void {
    this.actesLoading.set(true);
    this.nomenclatureService.getActes().subscribe({
      next: (res) => {
        this.actesDefault.set(res.default);
        this.actesOwn.set(res.own);
        this.actesLoading.set(false);
      },
      error: () => this.actesLoading.set(false),
    });
  }

  confirmDeleteAmo(a: { code_acte: string; coefficient: number; libelle: string }): void {
    this.deleteAmoConfirm.set(a);
  }

  cancelDeleteAmo(): void {
    this.deleteAmoConfirm.set(null);
  }

  doDeleteAmo(): void {
    const a = this.deleteAmoConfirm();
    if (!a) return;
    this.nomenclatureService.deleteActe(a.code_acte).subscribe({
      next: () => {
        this.cancelDeleteAmo();
        this.loadActes();
      },
      error: (err) => {
        this.nomenclatureError.set(err?.error?.message ?? 'Erreur lors de la suppression.');
      },
    });
  }

  submitAddAmo(): void {
    const code = this.amoForm.code_acte?.trim();
    const libelle = this.amoForm.libelle?.trim();
    const coef = Number(this.amoForm.coefficient);
    if (!code || !libelle || Number.isNaN(coef) || coef < 0) {
      this.amoError.set('Renseignez le code, un coefficient valide et le libellé.');
      return;
    }
    this.amoError.set('');
    this.amoSubmitting.set(true);
    this.nomenclatureService.createActe({ code_acte: code, coefficient: coef, libelle }).subscribe({
      next: () => {
        this.amoSubmitting.set(false);
        this.closeAddAmoModal();
        this.showAmoSuccessModal.set(true);
        this.loadActes();
      },
      error: (err) => {
        this.amoSubmitting.set(false);
        this.amoError.set(err?.error?.message ?? err?.message ?? 'Erreur lors de l\'enregistrement.');
      },
    });
  }

  openImportCsvModal(): void {
    this.csvContent = '';
    this.csvImportError.set('');
    this.csvImportSuccess.set('');
    this.showImportCsvModal.set(true);
  }

  closeImportCsvModal(): void {
    this.showImportCsvModal.set(false);
  }

  onCsvFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.csvContent = (reader.result as string) ?? '';
    };
    reader.readAsText(file, 'UTF-8');
  }

  submitImportCsv(): void {
    const csv = this.csvContent?.trim();
    if (!csv) {
      this.csvImportError.set('Sélectionnez un fichier ou collez le contenu CSV.');
      return;
    }
    this.csvImportError.set('');
    this.csvImportSuccess.set('');
    this.csvImportSubmitting.set(true);
    this.nomenclatureService.importCsv(csv).subscribe({
      next: (result) => {
        this.csvImportSubmitting.set(false);
        this.csvImportSuccess.set(`${result.inserted} insérés, ${result.updated} mis à jour. Total : ${result.total} actes.`);
        if (result.error) this.csvImportError.set(result.error);
        this.loadActes();
      },
      error: (err) => {
        this.csvImportSubmitting.set(false);
        this.csvImportError.set(err?.error?.message ?? err?.message ?? 'Erreur lors de l\'import.');
      },
    });
  }

  private downloadResultPdf(result: NomenclatureUpdateResult): void {
    const doc = new jsPDF();
    const yStart = 20;
    let y = yStart;
    doc.setFontSize(16);
    doc.text('Tarifs AMO — Nomenclature actes orthophonie', 20, y);
    y += 14;
    doc.setFontSize(11);
    doc.text(`Date : ${new Date().toLocaleString('fr-FR')}`, 20, y);
    y += 10;
    const lettreCle = (this.lettreCleAmo ?? '').trim() || '2.60';
    doc.text(`Lettre-clé AMO : ${lettreCle}`, 20, y);
    y += 10;
    doc.text(`Actes insérés : ${result.inserted}`, 20, y);
    y += 8;
    doc.text(`Actes mis à jour : ${result.updated}`, 20, y);
    y += 8;
    doc.text(`Total en base : ${result.total}`, 20, y);
    if (result.error) {
      y += 10;
      doc.setTextColor(180, 0, 0);
      doc.text(`Erreur : ${result.error}`, 20, y);
      doc.setTextColor(0, 0, 0);
      y += 10;
    }
    if (result.actes && result.actes.length > 0) {
      y += 12;
      doc.setFontSize(12);
      doc.text('Liste des actes (code, coefficient, libellé)', 20, y);
      y += 8;
      autoTable(doc, {
        startY: y,
        head: [['Code acte', 'Coefficient', 'Libellé']],
        body: result.actes.map((a) => [a.code_acte, String(a.coefficient), a.libelle]),
        margin: { left: 20 },
        headStyles: { fillColor: [79, 70, 229] },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { cellWidth: 28 },
          2: { cellWidth: 'auto' },
        },
      });
    }
    doc.save(`tarifs-AMO-orthophonie-${new Date().toISOString().slice(0, 10)}.pdf`);
  }
}
