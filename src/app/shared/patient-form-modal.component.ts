import {
  Component,
  signal,
  computed,
  OnInit,
  output,
  input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PatientService, AuthService, type PatientApi } from '../core/services';
import { AddressPickerComponent } from './address-picker.component';

@Component({
  selector: 'app-patient-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, AddressPickerComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      (click)="cancel.emit()"
      role="dialog"
      aria-modal="true"
      [attr.aria-labelledby]="isEdit() ? 'edit-patient-title' : 'add-patient-title'"
    >
      <div
        class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl max-h-[90vh] overflow-y-auto"
        (click)="$event.stopPropagation()"
      >
        <h2
          [id]="isEdit() ? 'edit-patient-title' : 'add-patient-title'"
          class="text-lg font-semibold text-gray-900 dark:text-white"
        >
          {{ isEdit() ? 'Modifier le patient' : 'Nouveau patient' }}
        </h2>

        <form (ngSubmit)="submit()" class="mt-4 space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Prénom</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="firstName()"
                name="firstName"
                (ngModelChange)="firstName.set($event)"
                required
              />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Nom</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="lastName()"
                name="lastName"
                (ngModelChange)="lastName.set($event)"
                required
              />
            </label>
          </div>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Numéro de sécu</span>
            <input
              type="text"
              inputmode="numeric"
              maxlength="15"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white font-mono focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="numeroSecu()"
              name="numeroSecu"
              (ngModelChange)="numeroSecu.set($event)"
              placeholder="15 chiffres"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Date de naissance</span>
            <input
              type="date"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="dateNaissance()"
              name="dateNaissance"
              (ngModelChange)="dateNaissance.set($event)"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Date de sortie d'hôpital (optionnel)</span>
            <input
              type="date"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="dateSortieHopital()"
              name="dateSortieHopital"
              (ngModelChange)="dateSortieHopital.set($event)"
            />
            <span class="mt-1 block text-xs text-slate-500 dark:text-slate-400">Si renseignée et &lt; 35 jours : forfait IFS (4 €) proposé en déplacement.</span>
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Adresse</span>
            <app-address-picker
              [value]="address()"
              placeholder="Rechercher une adresse (France)"
              (addressSelected)="onAddressSelected($event)"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Téléphone</span>
            <input
              type="tel"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="phone()"
              name="phone"
              (ngModelChange)="phone.set($event)"
            />
          </label>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Email (optionnel)</span>
            <input
              type="email"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="email()"
              name="email"
              (ngModelChange)="email.set($event)"
              placeholder="email@exemple.fr"
            />
          </label>
          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Classe (optionnel)</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="schoolClass()"
                name="schoolClass"
                (ngModelChange)="schoolClass.set($event)"
                placeholder="Ex. CP, 6e"
              />
            </label>
            <label class="block">
              <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">École (optionnel)</span>
              <input
                type="text"
                class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                [ngModel]="school()"
                name="school"
                (ngModelChange)="school.set($event)"
                placeholder="Nom de l'école"
              />
            </label>
          </div>
          <label class="block">
            <span class="block text-sm font-medium text-gray-700 dark:text-slate-300">Pathologie</span>
            <textarea
              rows="2"
              class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              [ngModel]="pathology()"
              name="pathology"
              (ngModelChange)="pathology.set($event)"
              placeholder="Ex. lombalgie chronique, anxiété…"
            ></textarea>
          </label>
          <!-- Champs Notion / audio supprimés -->

          @if (errorMessage()) {
            <p class="text-sm text-red-600 dark:text-red-400">{{ errorMessage() }}</p>
          }

          <div class="mt-6 flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600"
              (click)="cancel.emit()"
            >
              Annuler
            </button>
            <button
              type="submit"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 dark:bg-indigo-700 dark:hover:bg-indigo-600"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                Enregistrement…
              } @else {
                {{ isEdit() ? 'Enregistrer' : 'Ajouter' }}
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class PatientFormModalComponent implements OnInit {
  patient = input<PatientApi | null>(null);

  firstName = signal('');
  lastName = signal('');
  numeroSecu = signal('');
  dateNaissance = signal('');
  dateSortieHopital = signal('');
  address = signal('');
  latitude = signal<number | undefined>(undefined);
  longitude = signal<number | undefined>(undefined);
  phone = signal('');
  email = signal('');
  pathology = signal('');
  schoolClass = signal('');
  school = signal('');
  submitting = signal(false);
  errorMessage = signal('');

  cancel = output<void>();
  saved = output<PatientApi>();

  isEdit = computed(() => !!this.patient());

  constructor(
    private readonly patientService: PatientService,
    private readonly authService: AuthService,
  ) {}

  ngOnInit(): void {
    const p = this.patient();
    if (p) {
      this.firstName.set(p.firstName);
      this.lastName.set(p.lastName);
      this.phone.set(p.phone ?? '');
      this.email.set(p.email ?? '');
      this.numeroSecu.set(p.numeroSecu ?? '');
      this.dateNaissance.set(p.dateNaissance ? String(p.dateNaissance).slice(0, 10) : '');
      this.dateSortieHopital.set(p.dateSortieHopital ? String(p.dateSortieHopital).slice(0, 10) : '');
      this.address.set(p.address ?? '');
      this.latitude.set(p.latitude);
      this.longitude.set(p.longitude);
      this.pathology.set(p.pathology ?? '');
      this.schoolClass.set(p.schoolClass ?? '');
      this.school.set(p.school ?? '');
    }
  }

  onAddressSelected(s: { label: string; latitude: number; longitude: number }): void {
    this.address.set(s.label);
    this.latitude.set(s.latitude);
    this.longitude.set(s.longitude);
  }

  submit(): void {
    if (this.submitting()) return;
    const p = this.patient();
    this.submitting.set(true);
    this.errorMessage.set('');
    if (p) {
      this.patientService
        .update(p.id, {
          firstName: this.firstName(),
          lastName: this.lastName(),
          phone: this.phone() || undefined,
          email: this.email() || undefined,
          numeroSecu: this.numeroSecu()?.replace(/\s/g, '') || undefined,
          dateNaissance: this.dateNaissance() || undefined,
          dateSortieHopital: this.dateSortieHopital() || undefined,
          pathology: this.pathology() || undefined,
          address: this.address() || undefined,
          latitude: this.latitude(),
          longitude: this.longitude(),
          schoolClass: this.schoolClass() || undefined,
          school: this.school() || undefined,
        })
        .subscribe({
          next: (updated) => {
            this.submitting.set(false);
            this.saved.emit(updated);
          },
          error: (err) => {
            this.submitting.set(false);
            const msg = err?.error?.message ?? err?.error?.error ?? err?.message ?? 'Erreur lors de la mise à jour.';
            this.errorMessage.set(typeof msg === 'string' ? msg : 'Erreur lors de la mise à jour.');
          },
        });
    } else {
      const practitionerId = this.authService.currentPractitioner()?.id;
      this.patientService
        .create({
          firstName: this.firstName(),
          lastName: this.lastName(),
          phone: this.phone() || undefined,
          email: this.email() || undefined,
          practitionerId: practitionerId ?? undefined,
          numeroSecu: this.numeroSecu()?.replace(/\s/g, '') || undefined,
          dateNaissance: this.dateNaissance() || undefined,
          dateSortieHopital: this.dateSortieHopital() || undefined,
          pathology: this.pathology() || undefined,
          address: this.address() || undefined,
          latitude: this.latitude(),
          longitude: this.longitude(),
          schoolClass: this.schoolClass() || undefined,
          school: this.school() || undefined,
        })
        .subscribe({
          next: (created) => {
            this.submitting.set(false);
            this.saved.emit(created);
          },
          error: (err) => {
            this.submitting.set(false);
            const msg = err?.error?.message ?? err?.error?.error ?? err?.message ?? 'Erreur lors de la création.';
            this.errorMessage.set(typeof msg === 'string' ? msg : 'Erreur lors de la création.');
          },
        });
    }
  }
}
