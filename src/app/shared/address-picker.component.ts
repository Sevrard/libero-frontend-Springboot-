import {
  Component,
  signal,
  output,
  input,
  viewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  effect,
  afterNextRender,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';

const API_SEARCH = 'https://api-adresse.data.gouv.fr/search/';

export interface AddressSuggestion {
  label: string;
  latitude: number;
  longitude: number;
}

interface GouvFeature {
  geometry: { coordinates: [number, number] };
  properties: { label: string };
}

@Component({
  selector: 'app-address-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="relative">
      <input
        #inputRef
        type="text"
        class="mt-1 block w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        [placeholder]="placeholder()"
        [ngModel]="valueSignal()"
        (ngModelChange)="onInput($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
        autocomplete="off"
      />
      @if (loading()) {
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">Recherche…</span>
      }
      @if (suggestions().length > 0 && showDropdown()) {
        <ul
          class="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-lg max-h-48 overflow-y-auto"
          role="listbox"
        >
          @for (s of suggestions(); track s.label) {
            <li
              role="option"
              class="cursor-pointer px-3 py-2 text-sm text-gray-900 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border-b border-slate-100 dark:border-slate-700 last:border-0"
              (mousedown)="select(s)"
            >
              {{ s.label }}
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class AddressPickerComponent implements AfterViewInit, OnDestroy {
  inputRef = viewChild<ElementRef<HTMLInputElement>>('inputRef');

  placeholder = input<string>('Rechercher une adresse…');
  value = input<string>('');

  addressSelected = output<AddressSuggestion>();

  valueSignal = signal('');
  suggestions = signal<AddressSuggestion[]>([]);
  loading = signal(false);
  showDropdown = signal(false);

  private search$ = new Subject<string>();
  private blurTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Sync initial value après le premier rendu pour éviter NG0100
    afterNextRender(() => {
      this.valueSignal.set(this.value() ?? '');
    });
    effect(() => {
      const v = this.value() ?? '';
      queueMicrotask(() => this.valueSignal.set(v));
    });
  }

  ngAfterViewInit(): void {
    this.search$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((q) => {
          const trimmed = q?.trim() ?? '';
          if (trimmed.length < 3) {
            this.suggestions.set([]);
            return of({ features: [] });
          }
          this.loading.set(true);
          return fetch(
            `${API_SEARCH}?q=${encodeURIComponent(trimmed)}&limit=6`
          ).then((r) => r.json());
        }),
      )
      .subscribe({
        next: (body: { features?: GouvFeature[] }) => {
          this.loading.set(false);
          const features = body.features ?? [];
          const list: AddressSuggestion[] = features.map((f) => ({
            label: f.properties.label,
            longitude: f.geometry.coordinates[0],
            latitude: f.geometry.coordinates[1],
          }));
          this.suggestions.set(list);
          this.showDropdown.set(true);
        },
        error: () => {
          this.loading.set(false);
          this.suggestions.set([]);
        },
      });
  }

  ngOnDestroy(): void {
    if (this.blurTimeout) clearTimeout(this.blurTimeout);
  }

  onInput(v: string): void {
    this.valueSignal.set(v);
    this.search$.next(v);
  }

  onFocus(): void {
    if (this.suggestions().length > 0) this.showDropdown.set(true);
  }

  onBlur(): void {
    this.blurTimeout = setTimeout(() => this.showDropdown.set(false), 200);
  }

  select(s: AddressSuggestion): void {
    this.valueSignal.set(s.label);
    this.suggestions.set([]);
    this.showDropdown.set(false);
    this.addressSelected.emit(s);
  }
}
