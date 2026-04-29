import { Component, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PatientService, CabinetService, SearchService, ToastService, type PatientApi } from '../core/services';
import { PatientFormModalComponent } from '../shared/patient-form-modal.component';
import { LucideAngularModule } from 'lucide-angular';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-patients-management',
  standalone: true,
  imports: [CommonModule, RouterLink, PatientFormModalComponent, LucideAngularModule, FormsModule],
  template: `
    <div class="p-4 sm:p-6">
      @if (hasCabinetWithAddress() === false) {
        <div class="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-8 text-center">
          <h2 class="text-lg font-semibold text-amber-900 dark:text-amber-100">Cabinet requis</h2>
          <p class="mt-2 text-slate-600 dark:text-slate-300">
            Pour gérer vos patients et calculer la distance au cabinet, créez d’abord un cabinet avec une adresse.
          </p>
          <a
            routerLink="/cabinet"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
          >
            <i-lucide name="building-2" [size]="20" aria-hidden="true"></i-lucide>
            Aller au cabinet
          </a>
        </div>
      } @else if (hasCabinetWithAddress() === true) {
      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Gestion des patients</h1>
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            (click)="openAddModal()"
          >
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Ajouter un patient
          </button>
        </div>
      </div>

      @if (loading()) {
        <p class="text-gray-500 dark:text-slate-400">Chargement des patients…</p>
      } @else if (filteredPatients().length === 0) {
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
          <p class="text-slate-500 dark:text-slate-400">Aucun patient. Ajoutez-en un.</p>
        </div>
      } @else if (displayedPatients().length === 0) {
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
          <p class="text-slate-500 dark:text-slate-400">Aucun patient pour la lettre « {{ selectedLetter() }} » ({{ filterByLastName() ? 'nom' : 'prénom' }}).</p>
          <button
            type="button"
            class="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            (click)="selectLetter(selectedLetter()!)"
          >
            Tout afficher
          </button>
        </div>
      } @else {
        <!-- Barre alphabet : filtrer par première lettre du prénom (ou du nom si case cochée) -->
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <div class="flex flex-nowrap items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-2 py-1.5">
            @for (letter of ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z']; track letter) {
              @if (lettersWithPatients().has(letter)) {
                <button
                  type="button"
                  class="min-w-[1.25rem] flex-shrink-0 rounded px-0.5 py-0.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  [class]="selectedLetter() === letter
                    ? 'bg-indigo-600 text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-600'
                    : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30'"
                  (click)="selectLetter(letter)"
                  [attr.aria-label]="(filterByLastName() ? 'Noms' : 'Prénoms') + ' commençant par ' + letter"
                  [attr.aria-pressed]="selectedLetter() === letter"
                >
                  {{ letter }}
                </button>
              }
            }
            @if (lettersWithPatients().has('#')) {
              <button
                type="button"
                class="min-w-[1.25rem] flex-shrink-0 rounded px-0.5 py-0.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [class]="selectedLetter() === '#'
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-600'
                  : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30'"
                (click)="selectLetter('#')"
                [attr.aria-label]="'Caractères autres que A–Z pour ' + (filterByLastName() ? 'le nom' : 'le prénom')"
                [attr.aria-pressed]="selectedLetter() === '#'"
              >
                #
              </button>
            }
          </div>
          <label class="flex shrink-0 items-center gap-2 cursor-pointer text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700"
              [checked]="filterByLastName()"
              (change)="filterByLastName.set($any($event.target).checked)"
            />
            <span>Filtrer par nom</span>
          </label>
        </div>

        <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
          <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
            <thead class="bg-slate-50 dark:bg-slate-700/50">
              <tr>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Nom</th>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Date de naissance</th>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Âge</th>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Téléphone</th>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Pathologie</th>
                <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Distance cabinet</th>
                <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
              @for (p of displayedPatients(); track p.id) {
                <tr
                  class="hover:bg-slate-50 dark:hover:bg-slate-700/30 cursor-pointer"
                  (click)="goToPatientFiche(p.id)"
                  role="link"
                >
                  <td class="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                    {{ p.firstName }} {{ p.lastName }}
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-slate-300">
                    {{ p.dateNaissance ? (p.dateNaissance | date:'dd/MM/yyyy') : '—' }}
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-slate-300">
                    {{ age(p) != null ? age(p) + ' ans' : '—' }}
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-slate-300">{{ p.phone ?? '—' }}</td>
                  <td class="max-w-[260px] px-4 py-3 text-sm text-gray-600 dark:text-slate-300 truncate" [title]="p.pathology ?? ''">
                    {{ truncatePathology(p.pathology) }}
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-slate-300">
                    {{ p.distanceToCabinetKm != null ? (p.distanceToCabinetKm | number:'1.1-1') + ' km' : '—' }}
                  </td>
                  <td class="px-4 py-3 text-right" (click)="$event.stopPropagation()">
                    <div class="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        class="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                        (click)="openEditModal(p)"
                        aria-label="Modifier le patient"
                      >
                        <i-lucide name="pencil" [size]="18" aria-hidden="true"></i-lucide>
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                        (click)="confirmDelete(p)"
                        aria-label="Supprimer le patient"
                      >
                        <i-lucide name="trash-2" [size]="18" aria-hidden="true"></i-lucide>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
      } @else {
        <p class="text-gray-500 dark:text-slate-400">Chargement…</p>
      }

    </div>

    @if (showModal()) {
      <app-patient-form-modal
        [patient]="editingPatient()"
        (cancel)="closeModal()"
        (saved)="onPatientSaved($event)"
      />
    }

    @if (patientToDelete()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="delete-patient-title">
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl">
          <h2 id="delete-patient-title" class="text-lg font-semibold text-gray-900 dark:text-white">Supprimer le patient</h2>
          <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {{ patientToDelete()!.firstName }} {{ patientToDelete()!.lastName }} n’apparaîtra plus dans la liste. Cette action peut être annulée en base si besoin.
          </p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700" (click)="patientToDelete.set(null)">Annuler</button>
            <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500" (click)="deletePatient()">Supprimer</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PatientsManagementComponent implements OnInit {
  loading = signal(false);
  patients = signal<PatientApi[]>([]);
  /** null = pas encore chargé, true = au moins un cabinet avec adresse, false = aucun */
  hasCabinetWithAddress = signal<boolean | null>(null);
  showModal = signal(false);
  editingPatient = signal<PatientApi | null>(null);
  patientToDelete = signal<PatientApi | null>(null);

  /** Requête de recherche (lue depuis l’URL ?q=) */
  searchQuery = signal('');

  filteredPatients = computed(() => {
    const list = this.patients();
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.firstName?.toLowerCase().includes(q) ||
        p.lastName?.toLowerCase().includes(q) ||
        p.pathology?.toLowerCase().includes(q)
    );
  });

  /** Liste triée par prénom puis nom (ordre alphabétique sur le prénom). */
  sortedPatients = computed(() => {
    const list = [...this.filteredPatients()];
    return list.sort((a, b) => {
      const fnA = (a.firstName ?? '').toLowerCase();
      const fnB = (b.firstName ?? '').toLowerCase();
      if (fnA !== fnB) return fnA.localeCompare(fnB, 'fr');
      return (a.lastName ?? '').toLowerCase().localeCompare((b.lastName ?? '').toLowerCase(), 'fr');
    });
  });

  /** Lettres A–Z (et #) pour lesquelles il existe au moins un patient dans le champ utilisé pour le filtre (prénom ou nom). */
  lettersWithPatients = computed(() => {
    const set = new Set<string>();
    const byLastName = this.filterByLastName();
    for (const p of this.sortedPatients()) {
      const first = byLastName
        ? (p.lastName ?? '').trim().charAt(0).toUpperCase()
        : (p.firstName ?? '').trim().charAt(0).toUpperCase();
      if (first && /[A-Z]/.test(first)) set.add(first);
      else if (first) set.add('#');
    }
    return set;
  });

  /** Lettre sélectionnée pour filtrer le tableau (null = tout afficher). */
  selectedLetter = signal<string | null>(null);

  /** true = filtre alphabet sur le nom (lastName), false = sur le prénom (firstName). */
  filterByLastName = signal(false);

  /** Liste affichée : toujours triée par ordre alphabétique (nom puis prénom), filtrée par lettre sur prénom ou nom selon la checkbox. */
  displayedPatients = computed(() => {
    const list = this.sortedPatients();
    const letter = this.selectedLetter();
    const byLastName = this.filterByLastName();
    if (!letter) return list;
    if (letter === '#') {
      return list.filter((p) => {
        const first = byLastName
          ? (p.lastName ?? '').trim().charAt(0).toUpperCase()
          : (p.firstName ?? '').trim().charAt(0).toUpperCase();
        return first !== '' && !/[A-Z]/.test(first);
      });
    }
    return list.filter((p) => {
      const str = byLastName ? (p.lastName ?? '').trim().toUpperCase() : (p.firstName ?? '').trim().toUpperCase();
      return str.startsWith(letter);
    });
  });

  constructor(
    private readonly patientService: PatientService,
    private readonly cabinetService: CabinetService,
    private readonly toast: ToastService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly searchService: SearchService,
  ) {
    effect(() => {
      if (this.loading()) return;
      const q = this.searchQuery().trim();
      const list = this.filteredPatients();
      if (q && list.length === 1) {
        this.router.navigate(['/patients', list[0].id], { replaceUrl: true });
      }
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const q = params.get('q') ?? '';
      this.searchQuery.set(q);
      this.searchService.setQuery(q);
    });
    this.loadCabinets();
    this.loadPatients();
  }

  loadCabinets(): void {
    this.cabinetService.getAll().subscribe({
      next: (cabinets) => {
        // On considère qu'un cabinet est « configuré » dès qu'il a
        // une adresse ou (ville + code postal). La distance sera
        // calculée uniquement si latitude/longitude sont présents.
        const has = cabinets.some(
          (c) =>
            (c.latitude != null && c.longitude != null) ||
            !!c.address ||
            (!!c.city && !!c.postalCode),
        );
        this.hasCabinetWithAddress.set(has);
      },
      error: () => this.hasCabinetWithAddress.set(false),
    });
  }

  loadPatients(): void {
    this.loading.set(true);
    this.patientService.getAll().subscribe({
      next: (list) => {
        this.patients.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  goToPatientFiche(patientId: string): void {
    this.router.navigate(['/patients', patientId]);
  }

  openAddModal(): void {
    this.editingPatient.set(null);
    this.showModal.set(true);
  }

  openEditModal(patient: PatientApi): void {
    this.editingPatient.set(patient);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingPatient.set(null);
  }

  onPatientSaved(patient: PatientApi): void {
    this.closeModal();
    this.loadPatients();
  }

  confirmDelete(patient: PatientApi): void {
    this.patientToDelete.set(patient);
  }

  deletePatient(): void {
    const p = this.patientToDelete();
    if (!p) return;
    this.patientService.remove(p.id).subscribe({
      next: () => {
        this.patientToDelete.set(null);
        this.loadPatients();
        this.toast.show('Patient supprimé.');
      },
      error: () => {
        this.toast.show('Erreur lors de la suppression.');
      },
    });
  }

  truncatePathology(value: string | undefined): string {
    if (!value) return '—';
    return value.length > 40 ? value.substring(0, 40) + '…' : value;
  }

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

  /** Filtre le tableau par la première lettre du nom. Recliquer sur la même lettre réaffiche tout. */
  selectLetter(letter: string): void {
    this.selectedLetter.set(this.selectedLetter() === letter ? null : letter);
  }
}
