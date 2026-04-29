import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors';
import { LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import { Sun, Moon, LayoutDashboard, Calendar, Users, User, Pencil, Trash2, MessageCircle, ListChecks, RefreshCw, Building2, Plus, BookOpen, PanelLeftOpen, PanelRightOpen, PanelLeftClose, X } from 'lucide-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Sun, Moon, LayoutDashboard, Calendar, Users, User, Pencil, Trash2, MessageCircle, ListChecks, RefreshCw, Building2, Plus, BookOpen, PanelLeftOpen, PanelRightOpen, PanelLeftClose, X }) },
  ]
};
