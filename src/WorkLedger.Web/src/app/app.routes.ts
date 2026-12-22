import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { TemplatesComponent } from './pages/templates/templates.component';
import { SubmissionsComponent } from './pages/submissions/submissions.component';
import { SubmissionDetailComponent } from './pages/submission-detail/submission-detail.component';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent
  },
  {
    path: 'templates',
    component: TemplatesComponent
  },
  {
    path: 'submissions',
    component: SubmissionsComponent
  },
  {
    path: 'submissions/:id',
    component: SubmissionDetailComponent
  },
  {
    path: '**',
    redirectTo: ''
  }
];
