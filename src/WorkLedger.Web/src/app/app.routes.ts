import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(module => module.HomeComponent)
  },
  {
    path: 'templates',
    loadComponent: () => import('./pages/templates/templates.component').then(module => module.TemplatesComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'submissions',
    loadComponent: () => import('./pages/submissions/submissions.component').then(module => module.SubmissionsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'submissions/:id',
    loadComponent: () => import('./pages/submission-detail/submission-detail.component').then(module => module.SubmissionDetailComponent),
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
