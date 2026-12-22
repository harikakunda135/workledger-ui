import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { TemplatesComponent } from './pages/templates/templates.component';
import { SubmissionsComponent } from './pages/submissions/submissions.component';
import { SubmissionDetailComponent } from './pages/submission-detail/submission-detail.component';
import { authGuard } from './core/auth.guard';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent
  },
  {
    path: 'templates',
    component: TemplatesComponent,
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'submissions',
    component: SubmissionsComponent,
    canActivate: [authGuard]
  },
  {
    path: 'submissions/:id',
    component: SubmissionDetailComponent,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
