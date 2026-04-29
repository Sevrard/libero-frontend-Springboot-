import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DirectoryService, ToastService, type DirectoryContactApi } from '../core/services';
import { LucideAngularModule } from 'lucide-angular';
import { AddressPickerComponent } from '../shared/address-picker.component';

@Component({
  selector: 'app-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, AddressPickerComponent],
  template: `
    <div class="p-4 sm:p-6 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Annuaire professionnel</h1>
        <button
          type="button"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600"
          (click)="openAddModal()"
        >
          <i-lucide name="plus" [size]="18" class="inline mr-1.5" aria-hidden="true"></i-lucide>
          Ajouter un contact
        </button>
      </div>

      @if (loading()) {
        <p class="text-slate-500 dark:text-slate-400">Chargement…</p>
      } @else {
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Nom</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Spécialité</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Adresse</th>
                  <th scope="col" class="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Téléphone</th>
                  <th scope="col" class="px-4 py-3 text-right text-xs font-medium uppercase text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (c of contacts(); track c.id) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td class="px-4 py-3 text-sm">
                      <span class="font-medium text-slate-900 dark:text-white">{{ c.lastName }} {{ c.firstName }}</span>
                    </td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ c.specialty ?? '—' }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ formatAddress(c) || '—' }}</td>
                    <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ c.phone ?? '—' }}</td>
                    <td class="px-4 py-3 text-right">
                      <button type="button" class="rounded p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:hover:text-blue-400" (click)="openEditModal(c)" aria-label="Modifier">
                        <i-lucide name="pencil" [size]="16" aria-hidden="true"></i-lucide>
                      </button>
                      <button type="button" class="rounded p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400" (click)="confirmDelete(c)" aria-label="Supprimer">
                        <i-lucide name="trash-2" [size]="16" aria-hidden="true"></i-lucide>
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Aucun contact. Ajoutez-en un.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (showModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="closeModal()" role="dialog" aria-modal="true">
          <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl" (click)="$event.stopPropagation()">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white">{{ isEdit() ? 'Modifier le contact' : 'Nouveau contact' }}</h2>
            <form (ngSubmit)="submit()" class="mt-4 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <label class="block">
                  <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Nom</span>
                  <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="formLastName()" name="lastName" (ngModelChange)="formLastName.set($event)" placeholder="Dupont" required />
                </label>
                <label class="block">
                  <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Prénom</span>
                  <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="formFirstName()" name="firstName" (ngModelChange)="formFirstName.set($event)" placeholder="Jean" required />
                </label>
              </div>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Spécialité</span>
                <input type="text" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="formSpecialty()" name="specialty" (ngModelChange)="formSpecialty.set($event)" placeholder="Ex. Pédiatre, Kinésithérapeute" />
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Adresse</span>
                <app-address-picker
                  [value]="formAddressPicker()"
                  placeholder="Rechercher une adresse"
                  (addressSelected)="onAddressSelected($event)"
                />
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Pays</span>
                <select class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="formCountry()" name="country" (ngModelChange)="formCountry.set($event)">
                  <option value="France">France</option>
                  <option value="Belgique">Belgique</option>
                  <option value="Suisse">Suisse</option>
                  <option value="Luxembourg">Luxembourg</option>
                  <option value="Monaco">Monaco</option>
                  <option value="Autre">Autre</option>
                </select>
              </label>
              <label class="block">
                <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Téléphone</span>
                <input type="tel" class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-gray-900 dark:text-white" [ngModel]="formPhone()" name="phone" (ngModelChange)="formPhone.set($event)" placeholder="06 12 34 56 78" />
              </label>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700" (click)="closeModal()">Annuler</button>
                <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 dark:bg-indigo-700">{{ isEdit() ? 'Enregistrer' : 'Ajouter' }}</button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (contactToDelete()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl">
            <p class="text-slate-700 dark:text-slate-200">Supprimer ce contact ?</p>
            <div class="mt-4 flex justify-end gap-2">
              <button type="button" class="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200" (click)="contactToDelete.set(null)">Annuler</button>
              <button type="button" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500" (click)="deleteContact()">Supprimer</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DirectoryComponent implements OnInit {
  loading = signal(true);
  contacts = signal<DirectoryContactApi[]>([]);

  showModal = signal(false);
  isEdit = signal(false);
  editId = signal<string | null>(null);
  formFirstName = signal('');
  formLastName = signal('');
  formSpecialty = signal('');
  formAddressPicker = signal('');
  formCountry = signal('France');
  formPhone = signal('');

  contactToDelete = signal<DirectoryContactApi | null>(null);

  constructor(
    private readonly directoryService: DirectoryService,
    private readonly toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadContacts();
  }

  loadContacts(): void {
    this.loading.set(true);
    this.directoryService.getAll().subscribe({
      next: (list) => {
        this.contacts.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  formatAddress(c: DirectoryContactApi): string {
    return c.address ?? [c.street, c.postalCode && c.city ? `${c.postalCode} ${c.city}` : (c.postalCode || c.city), c.country].filter(Boolean).join(', ') ?? '';
  }

  openAddModal(): void {
    this.isEdit.set(false);
    this.editId.set(null);
    this.formFirstName.set('');
    this.formLastName.set('');
    this.formSpecialty.set('');
    this.formAddressPicker.set('');
    this.formCountry.set('France');
    this.formPhone.set('');
    this.showModal.set(true);
  }

  openEditModal(c: DirectoryContactApi): void {
    this.isEdit.set(true);
    this.editId.set(c.id);
    this.formFirstName.set(c.firstName);
    this.formLastName.set(c.lastName);
    this.formSpecialty.set(c.specialty ?? '');
    this.formAddressPicker.set(c.address ?? this.formatAddress(c));
    this.formCountry.set(c.country ?? 'France');
    this.formPhone.set(c.phone ?? '');
    this.showModal.set(true);
  }

  onAddressSelected(s: { label: string }): void {
    this.formAddressPicker.set(s.label);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    const firstName = this.formFirstName().trim();
    const lastName = this.formLastName().trim();
    const specialty = this.formSpecialty().trim() || undefined;
    const address = this.formAddressPicker().trim() || undefined;
    const country = this.formCountry().trim() || undefined;
    const phone = this.formPhone().trim() || undefined;
    if (!firstName || !lastName) {
      this.toast.show('Nom et prénom sont requis.');
      return;
    }
    const id = this.editId();
    if (id) {
      this.directoryService.update(id, { firstName, lastName, specialty, address, country, phone }).subscribe({
        next: () => {
          this.loadContacts();
          this.closeModal();
          this.toast.show('Contact mis à jour.');
        },
        error: () => this.toast.show('Erreur lors de la mise à jour.'),
      });
    } else {
      this.directoryService.create({ firstName, lastName, specialty, address, country, phone }).subscribe({
        next: () => {
          this.loadContacts();
          this.closeModal();
          this.toast.show('Contact ajouté.');
        },
        error: () => this.toast.show('Erreur lors de l\'ajout.'),
      });
    }
  }

  confirmDelete(c: DirectoryContactApi): void {
    this.contactToDelete.set(c);
  }

  deleteContact(): void {
    const c = this.contactToDelete();
    if (!c) return;
    this.directoryService.remove(c.id).subscribe({
      next: () => {
        this.contactToDelete.set(null);
        this.loadContacts();
        this.toast.show('Contact supprimé.');
      },
      error: () => this.toast.show('Erreur lors de la suppression.'),
    });
  }
}
