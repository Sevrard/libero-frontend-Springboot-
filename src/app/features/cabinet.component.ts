import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CabinetService, ToastService, type CabinetApi, type CabinetGameApi } from '../core/services';
import { LucideAngularModule } from 'lucide-angular';
import { AddressPickerComponent } from '../shared/address-picker.component';
import { NgxEditorModule, Editor } from 'ngx-editor';

@Component({
  selector: 'app-cabinet',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, AddressPickerComponent, NgxEditorModule],
  template: `
    <div class="p-4 sm:p-6 space-y-6">
      @if (fromPatientsRedirect()) {
        <p class="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Configurez un cabinet avec une adresse pour accéder à la gestion des patients.
        </p>
      }
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Cabinet</h1>
        <button
          type="button"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
          (click)="openAddCabinetModal()"
        >
          <i-lucide name="plus" [size]="18" class="inline mr-1.5" aria-hidden="true"></i-lucide>
          Ajouter un cabinet
        </button>
      </div>

      @if (loading()) {
        <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-1 space-y-2">
            @for (c of cabinets(); track c.id) {
              <button
                type="button"
                class="w-full text-left rounded-xl border px-4 py-3 transition"
                [class.border-indigo-500]="selectedCabinet()?.id === c.id"
                [class.bg-indigo-50]="selectedCabinet()?.id === c.id"
                [class.dark:bg-indigo-900/20]="selectedCabinet()?.id === c.id"
                [class.border-slate-200]="selectedCabinet()?.id !== c.id"
                [class.dark:border-slate-700]="selectedCabinet()?.id !== c.id"
                [class.hover:bg-slate-50]="selectedCabinet()?.id !== c.id"
                [class.dark:hover:bg-slate-700/50]="selectedCabinet()?.id !== c.id"
                (click)="selectCabinet(c)"
              >
                <p class="font-medium text-slate-900 dark:text-white">{{ c.name || 'Sans nom' }}</p>
                <p class="text-sm text-slate-500 dark:text-slate-400 truncate">{{ formatAddress(c) }}</p>
              </button>
            } @empty {
              <p class="text-sm text-slate-500 dark:text-slate-400 py-4">Aucun cabinet. Ajoutez-en un.</p>
            }
          </div>

          <div class="lg:col-span-2">
            @if (selectedCabinet(); as cab) {
              <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
                <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 class="font-semibold text-slate-900 dark:text-white">{{ cab.name || 'Cabinet' }}</h2>
                    <p class="text-sm text-slate-600 dark:text-slate-300">{{ formatAddress(cab) }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <button type="button" class="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="openEditCabinetModal(cab)" aria-label="Modifier le cabinet">
                      <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                    </button>
                    <button type="button" class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteCabinet(cab)" aria-label="Supprimer le cabinet">
                      <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                    </button>
                  </div>
                </div>
                <div class="p-4">
                  <h3 class="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Jeux liés aux pathologies</h3>
                  <div class="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                    <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                      <thead class="bg-slate-50 dark:bg-slate-700/50">
                        <tr>
                          <th scope="col" class="px-4 py-2 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Jeu</th>
                          <th scope="col" class="px-4 py-2 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Pathologie</th>
                          <th scope="col" class="px-4 py-2 text-right text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Actions</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                        @for (g of cab.games; track g.id) {
                          <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                            <td class="px-4 py-2 text-sm text-slate-900 dark:text-white">{{ g.name }}</td>
                            <td class="px-4 py-2 text-sm text-slate-600 dark:text-slate-300">{{ g.pathology }}</td>
                            <td class="px-4 py-2 text-right">
                              <button type="button" class="rounded p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="openEditGameModal(g)" aria-label="Modifier">
                                <i-lucide name="pencil" [size]="16" aria-hidden="true"></i-lucide>
                              </button>
                              <button type="button" class="rounded p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDeleteGame(g)" aria-label="Supprimer">
                                <i-lucide name="trash-2" [size]="16" aria-hidden="true"></i-lucide>
                              </button>
                            </td>
                          </tr>
                        } @empty {
                          <tr>
                            <td colspan="3" class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun jeu. Ajoutez-en un.</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                  <button type="button" class="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400" (click)="openAddGameModal()">
                    + Ajouter un jeu
                  </button>
                </div>

                <!-- Charte du cabinet -->
                <div class="border-t border-slate-200 dark:border-slate-700 p-4">
                  <h3 class="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Charte du cabinet</h3>
                  <div class="NgxEditor__Wrapper rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden bg-white dark:bg-slate-700">
                    <ngx-editor-menu [editor]="charterEditor"></ngx-editor-menu>
                    <ngx-editor
                      [editor]="charterEditor"
                      [ngModel]="charterText()"
                      (ngModelChange)="charterText.set($event)"
                      outputFormat="html"
                      placeholder="Saisissez la charte du cabinet (règles, engagements, informations pratiques…)"
                    ></ngx-editor>
                  </div>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      class="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-50"
                      [disabled]="charterSaving() || charterText() === (cab.charter ?? '')"
                      (click)="saveCharter(cab)"
                    >
                      @if (charterSaving()) { Enregistrement… } @else { Enregistrer la charte }
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600"
                      (click)="printCharter(cab)"
                    >
                      <i-lucide name="printer" [size]="16" class="inline mr-1" aria-hidden="true"></i-lucide>
                      Imprimer la charte
                    </button>
                  </div>
                </div>
              </div>
            } @else {
              <p class="text-slate-500 dark:text-slate-400 py-8 text-center">Sélectionnez un cabinet ou ajoutez-en un.</p>
            }
          </div>
        </div>
      }

      @if (showCabinetModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeCabinetModal()" role="dialog" aria-modal="true">
          <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white">{{ isEditCabinet() ? 'Modifier le cabinet' : 'Nouveau cabinet' }}</h2>
            <form (ngSubmit)="submitCabinet()" class="mt-4 space-y-4">
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Nom du cabinet (optionnel)</span>
                <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="cabinetFormName()" name="cabinetName" (ngModelChange)="cabinetFormName.set($event)" placeholder="Ex. Cabinet centre-ville" />
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Adresse</span>
                <app-address-picker
                  [value]="cabinetFormAddressPicker()"
                  placeholder="Rechercher une adresse"
                  (addressSelected)="onCabinetAddressSelected($event)"
                />
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Pays</span>
                <select class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="cabinetFormCountry()" name="cabinetCountry" (ngModelChange)="cabinetFormCountry.set($event)">
                  <option value="France">France</option>
                  <option value="Belgique">Belgique</option>
                  <option value="Suisse">Suisse</option>
                  <option value="Luxembourg">Luxembourg</option>
                  <option value="Monaco">Monaco</option>
                  <option value="Autre">Autre</option>
                </select>
              </label>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700" (click)="closeCabinetModal()">Annuler</button>
                <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700">{{ isEditCabinet() ? 'Enregistrer' : 'Ajouter' }}</button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (showGameModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeGameModal()" role="dialog" aria-modal="true">
          <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white">{{ isEditGame() ? 'Modifier le jeu' : 'Nouveau jeu' }}</h2>
            <form (ngSubmit)="submitGame()" class="mt-4 space-y-4">
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Nom du jeu</span>
                <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="gameFormName()" name="gameName" (ngModelChange)="gameFormName.set($event)" placeholder="Ex. Memory des sons" required />
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Pathologie</span>
                <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="gameFormPathology()" name="gamePathology" (ngModelChange)="gameFormPathology.set($event)" placeholder="Ex. Langage, Bégaiement, Dyslexie" required />
              </label>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700" (click)="closeGameModal()">Annuler</button>
                <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700">{{ isEditGame() ? 'Enregistrer' : 'Ajouter' }}</button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (cabinetToDelete()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl">
            <p class="text-slate-700 dark:text-slate-200">Supprimer ce cabinet et tous ses jeux ?</p>
            <div class="mt-4 flex justify-end gap-2">
              <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200" (click)="cabinetToDelete.set(null)">Annuler</button>
              <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500" (click)="deleteCabinet()">Supprimer</button>
            </div>
          </div>
        </div>
      }

      @if (gameToDelete()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl">
            <p class="text-slate-700 dark:text-slate-200">Supprimer ce jeu ?</p>
            <div class="mt-4 flex justify-end gap-2">
              <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200" (click)="gameToDelete.set(null)">Annuler</button>
              <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500" (click)="deleteGame()">Supprimer</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CabinetComponent implements OnInit, OnDestroy {
  loading = signal(true);
  cabinets = signal<CabinetApi[]>([]);
  selectedCabinet = signal<CabinetApi | null>(null);

  charterEditor: Editor = new Editor();

  showCabinetModal = signal(false);
  isEditCabinet = signal(false);
  cabinetEditId = signal<string | null>(null);
  cabinetFormName = signal('');
  cabinetFormCountry = signal('France');
  cabinetFormAddressPicker = signal('');
  cabinetFormLat = signal<number | undefined>(undefined);
  cabinetFormLng = signal<number | undefined>(undefined);

  showGameModal = signal(false);
  isEditGame = signal(false);
  gameEditId = signal<string | null>(null);
  gameFormName = signal('');
  gameFormPathology = signal('');

  cabinetToDelete = signal<CabinetApi | null>(null);
  gameToDelete = signal<CabinetGameApi | null>(null);
  fromPatientsRedirect = signal(false);
  charterText = signal('');
  charterSaving = signal(false);

  constructor(
    private readonly cabinetService: CabinetService,
    private readonly toast: ToastService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.loadCabinets();
    this.fromPatientsRedirect.set(this.route.snapshot.queryParamMap.get('from') === 'patients');
  }

  ngOnDestroy(): void {
    this.charterEditor.destroy();
  }

  loadCabinets(): void {
    this.loading.set(true);
    this.cabinetService.getAll().subscribe({
      next: (list) => {
        this.cabinets.set(list);
        const current = this.selectedCabinet();
        if (current) {
          const updated = list.find((c) => c.id === current.id);
          this.selectedCabinet.set(updated ?? null);
        } else if (list.length > 0) {
          this.selectedCabinet.set(list[0]);
        }
        const selected = this.selectedCabinet();
        this.charterText.set(selected?.charter ?? '');
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  selectCabinet(c: CabinetApi): void {
    this.selectedCabinet.set(c);
    this.charterText.set(c.charter ?? '');
  }

  openAddCabinetModal(): void {
    this.isEditCabinet.set(false);
    this.cabinetEditId.set(null);
    this.cabinetFormName.set('');
    this.cabinetFormCountry.set('France');
    this.cabinetFormAddressPicker.set('');
    this.cabinetFormLat.set(undefined);
    this.cabinetFormLng.set(undefined);
    this.showCabinetModal.set(true);
  }

  openEditCabinetModal(cab: CabinetApi): void {
    this.isEditCabinet.set(true);
    this.cabinetEditId.set(cab.id);
    this.cabinetFormName.set(cab.name ?? '');
    this.cabinetFormCountry.set(cab.country ?? 'France');
    this.cabinetFormAddressPicker.set(cab.address ?? this.formatAddress(cab));
    this.cabinetFormLat.set(cab.latitude ?? undefined);
    this.cabinetFormLng.set(cab.longitude ?? undefined);
    this.showCabinetModal.set(true);
  }

  onCabinetAddressSelected(s: { label: string; latitude: number; longitude: number }): void {
    this.cabinetFormAddressPicker.set(s.label);
    this.cabinetFormLat.set(s.latitude);
    this.cabinetFormLng.set(s.longitude);
  }

  /** Affiche l'adresse complète (address ou champs structurés) + pays. */
  formatAddress(cab: CabinetApi): string {
    const addr = cab.address ?? (cab.street || cab.postalCode || cab.city
      ? [cab.street, cab.postalCode && cab.city ? `${cab.postalCode} ${cab.city}` : (cab.postalCode || cab.city), cab.country].filter(Boolean).join(', ')
      : '');
    return cab.country ? `${addr || ''}${addr ? ', ' : ''}${cab.country}` : addr;
  }

  closeCabinetModal(): void {
    this.showCabinetModal.set(false);
  }

  submitCabinet(): void {
    const name = this.cabinetFormName().trim() || undefined;
    const address = this.cabinetFormAddressPicker().trim();
    const country = this.cabinetFormCountry().trim() || undefined;
    const lat = this.cabinetFormLat();
    const lng = this.cabinetFormLng();
    if (!address) {
      this.toast.show('Sélectionnez une adresse dans la recherche.');
      return;
    }
    const editId = this.cabinetEditId();
    if (editId) {
      this.cabinetService.update(editId, { name, address, country, latitude: lat, longitude: lng }).subscribe({
        next: (updated) => {
          this.loadCabinets();
          this.selectedCabinet.set(updated);
          this.closeCabinetModal();
          this.toast.show('Cabinet mis à jour.');
        },
        error: () => this.toast.show('Erreur lors de la mise à jour.'),
      });
    } else {
      this.cabinetService.create({ name, address, country, latitude: lat, longitude: lng }).subscribe({
        next: (created) => {
          this.loadCabinets();
          this.selectedCabinet.set(created);
          this.closeCabinetModal();
          this.toast.show('Cabinet ajouté.');
        },
        error: () => this.toast.show('Erreur lors de l\'ajout.'),
      });
    }
  }

  confirmDeleteCabinet(cab: CabinetApi): void {
    this.cabinetToDelete.set(cab);
  }

  deleteCabinet(): void {
    const cab = this.cabinetToDelete();
    if (!cab) return;
    this.cabinetService.remove(cab.id).subscribe({
      next: () => {
        this.cabinetToDelete.set(null);
        if (this.selectedCabinet()?.id === cab.id) this.selectedCabinet.set(null);
        this.loadCabinets();
        this.toast.show('Cabinet supprimé.');
      },
      error: () => this.toast.show('Erreur lors de la suppression.'),
    });
  }

  openAddGameModal(): void {
    this.isEditGame.set(false);
    this.gameEditId.set(null);
    this.gameFormName.set('');
    this.gameFormPathology.set('');
    this.showGameModal.set(true);
  }

  openEditGameModal(g: CabinetGameApi): void {
    this.isEditGame.set(true);
    this.gameEditId.set(g.id);
    this.gameFormName.set(g.name);
    this.gameFormPathology.set(g.pathology);
    this.showGameModal.set(true);
  }

  closeGameModal(): void {
    this.showGameModal.set(false);
  }

  submitGame(): void {
    const cab = this.selectedCabinet();
    if (!cab) return;
    const name = this.gameFormName().trim();
    const pathology = this.gameFormPathology().trim();
    if (!name || !pathology) return;
    const editId = this.gameEditId();
    if (editId) {
      this.cabinetService.updateGame(cab.id, editId, { name, pathology }).subscribe({
        next: () => {
          this.loadCabinets();
          this.closeGameModal();
          this.toast.show('Jeu mis à jour.');
        },
        error: () => this.toast.show('Erreur lors de la mise à jour.'),
      });
    } else {
      this.cabinetService.addGame(cab.id, { name, pathology }).subscribe({
        next: () => {
          this.loadCabinets();
          this.closeGameModal();
          this.toast.show('Jeu ajouté.');
        },
        error: () => this.toast.show('Erreur lors de l\'ajout.'),
      });
    }
  }

  confirmDeleteGame(g: CabinetGameApi): void {
    this.gameToDelete.set(g);
  }

  deleteGame(): void {
    const g = this.gameToDelete();
    const cab = this.selectedCabinet();
    if (!g || !cab) return;
    this.cabinetService.removeGame(cab.id, g.id).subscribe({
      next: () => {
        this.gameToDelete.set(null);
        this.loadCabinets();
        this.toast.show('Jeu supprimé.');
      },
      error: () => this.toast.show('Erreur lors de la suppression.'),
    });
  }

  saveCharter(cab: CabinetApi): void {
    this.charterSaving.set(true);
    this.cabinetService.update(cab.id, { charter: this.charterText() || null }).subscribe({
      next: (updated) => {
        this.charterSaving.set(false);
        this.selectedCabinet.set(updated);
        this.charterText.set(updated.charter ?? '');
        this.loadCabinets();
        this.toast.show('Charte enregistrée.');
      },
      error: () => {
        this.charterSaving.set(false);
        this.toast.show('Erreur lors de l\'enregistrement de la charte.');
      },
    });
  }

  printCharter(cab: CabinetApi): void {
    const content = this.charterText() || cab.charter || '<p>Aucun contenu.</p>';
    const title = cab.name || 'Cabinet';
    const printWindow = window.open('', '_blank', 'noopener,noreferrer');
    if (!printWindow) {
      this.toast.show('Autorisez les fenêtres popup pour imprimer.');
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Charte du cabinet - ${title}</title>
          <style>
            body { font-family: system-ui, sans-serif; max-width: 700px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; }
            h1 { font-size: 1.875rem; font-weight: 700; line-height: 1.2; margin: 0.75em 0 0.25em; }
            h2 { font-size: 1.5rem; font-weight: 600; line-height: 1.3; margin: 0.6em 0 0.2em; }
            h3 { font-size: 1.25rem; font-weight: 600; line-height: 1.4; margin: 0.5em 0 0.2em; }
            h4 { font-size: 1.125rem; font-weight: 600; line-height: 1.4; margin: 0.5em 0 0.2em; }
            h5 { font-size: 1rem; font-weight: 600; line-height: 1.5; margin: 0.4em 0 0.2em; }
            h6 { font-size: 0.875rem; font-weight: 600; line-height: 1.5; margin: 0.4em 0 0.2em; }
            .charte-content { line-height: 1.6; }
          </style>
        </head>
        <body>
          <h1>Charte du cabinet – ${title}</h1>
          <div class="charte-content">${content}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  }
}
