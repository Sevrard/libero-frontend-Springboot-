import { Routes } from '@angular/router';
import { authGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'recap' },
  {
    path: 'login',
    loadComponent: () => import('./features').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./features').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./features').then((m) => m.AuthCallbackPageComponent),
  },
  {
    path: 'recap',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.RecapSheetDashboardComponent),
  },
  {
    path: 'agenda',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.AgendaComponent),
  },
  {
    path: 'motifs',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.MotifsManagementComponent),
  },
  {
    path: 'patients/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.PatientFicheComponent),
  },
  {
    path: 'patients',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.PatientsManagementComponent),
  },
  {
    path: 'cabinet',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.CabinetComponent),
  },
  {
    path: 'directory',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.DirectoryComponent),
  },
  {
    path: 'sms',
    canActivate: [authGuard],
    loadComponent: () => import('./features').then((m) => m.SmsManagementComponent),
  },
];
