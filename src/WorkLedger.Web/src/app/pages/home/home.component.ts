import { Component, ChangeDetectorRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';
import { AppIconComponent } from '../../components/app-icon/app-icon.component';
import { RoleService } from '../../services/role.service';
import { AuthService } from '../../services/auth.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { SubmissionResponse, SubmissionStatus, TemplateResponse } from '../../core/models';
import { LandingComponent } from './landing.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, AppIconComponent, LandingComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  submissions: SubmissionResponse[] = [];
  templates: TemplateResponse[] = [];
  loading = false;
  error: string | null = null;
  private dashboardRequest?: Subscription;
  SubmissionStatus = SubmissionStatus;

  constructor(
    public roleService: RoleService,
    public authService: AuthService,
    private apiService: WorkLedgerApiService,
    private cdr: ChangeDetectorRef
  ) {
    effect((onCleanup) => {
      if (this.authService.isAuthenticated()) {
        this.loadDashboard();
        onCleanup(() => this.dashboardRequest?.unsubscribe());
      } else {
        this.submissions = [];
        this.templates = [];
        this.error = null;
        this.loading = false;
      }
    });
  }

  login(): void {
    this.authService.login();
  }

  enterDemo(): void {
    this.authService.enterDemo();
    this.roleService.updateRoles();
  }

  statusCount(status: SubmissionStatus): number {
    return this.submissions.filter(item => item.status === status).length;
  }

  approvalQueue(): SubmissionResponse[] {
    return this.submissions.filter(item =>
      item.status === SubmissionStatus.Submitted || item.status === SubmissionStatus.InReview
    ).slice(0, 4);
  }

  totalHours(): number {
    return this.submissions.reduce((sum, item) => {
      const payload = this.parsePayload(item.payloadJson);
      const hours = Number(payload['totalHours'] ?? 0);
      return sum + (Number.isFinite(hours) ? hours : 0);
    }, 0);
  }

  displayTitle(item: SubmissionResponse): string {
    const payload = this.parsePayload(item.payloadJson);
    if (payload['weekEnding']) {
      return `Timesheet · Week ending ${new Date(String(payload['weekEnding'])).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    return this.templates.find(template => template.id === item.templateId)?.name ?? 'Workflow request';
  }

  payloadHours(item: SubmissionResponse): string {
    const value = this.parsePayload(item.payloadJson)['totalHours'];
    return value ? `${value} hrs` : '';
  }

  statusLabel(status: SubmissionStatus): string {
    const labels: Record<number, string> = {
      [SubmissionStatus.Draft]: 'Draft',
      [SubmissionStatus.Submitted]: 'Submitted',
      [SubmissionStatus.InReview]: 'In review',
      [SubmissionStatus.Approved]: 'Approved',
      [SubmissionStatus.Rejected]: 'Changes requested'
    };
    return labels[status] ?? 'Unknown';
  }

  statusClass(status: SubmissionStatus): string {
    return {
      [SubmissionStatus.Draft]: 'draft',
      [SubmissionStatus.Submitted]: 'submitted',
      [SubmissionStatus.InReview]: 'review',
      [SubmissionStatus.Approved]: 'approved',
      [SubmissionStatus.Rejected]: 'rejected'
    }[status] ?? '';
  }

  loadDashboard(): void {
    this.dashboardRequest?.unsubscribe();
    this.loading = true;
    this.error = null;
    this.dashboardRequest = forkJoin({
      submissions: this.apiService.getSubmissions(),
      templates: this.apiService.getTemplates()
    }).subscribe({
      next: ({ submissions, templates }) => {
        this.submissions = submissions;
        this.templates = templates;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Could not load the dashboard. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private parsePayload(payloadJson: string): Record<string, unknown> {
    try {
      const value = JSON.parse(payloadJson) as unknown;
      return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
    } catch {
      return {};
    }
  }
}
