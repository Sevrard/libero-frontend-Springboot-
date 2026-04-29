import { Component } from '@angular/core';
import { ToastService } from '../core/services';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div
      class="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm"
      aria-live="polite"
    >
      @for (t of toastService.toasts(); track t.id) {
        <div
          class="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-lg ring-1 ring-black/5"
        >
          <span class="text-sm text-gray-800">{{ t.message }}</span>
          <div class="flex shrink-0 items-center gap-2">
            @if (t.action) {
              <button
                type="button"
                class="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                (click)="t.action!.callback(); toastService.dismiss(t.id)"
              >
                {{ t.action.label }}
              </button>
            }
            <button
              type="button"
              class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              (click)="toastService.dismiss(t.id)"
              aria-label="Fermer"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  constructor(readonly toastService: ToastService) {}
}
