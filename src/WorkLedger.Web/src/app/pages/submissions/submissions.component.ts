import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SubmissionCreateFormComponent } from '../../components/submission-create-form/submission-create-form.component';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import {
  CreateSubmissionRequest,
  SubmissionResponse,
  SubmissionStatus,
  TemplateResponse
} from '../../core/models';

@Component({
  selector: 'app-submissions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SubmissionCreateFormComponent],
  templateUrl: './submissions.component.html',
  styleUrl: './submissions.component.scss'
})
export class SubmissionsComponent implements OnInit {
  submissions: SubmissionResponse[] = [];
  loading = false;
  error: string | null = null;
  templates: TemplateResponse[] = [];
  showCreateForm = false;
  creating = false;
  createError: string | null = null;
  selectedTemplateId = '';
  searchTerm = '';
  selectedStatus = 'all';
  SubmissionStatus = SubmissionStatus;
  private readonly pendingSubmissionKeys = new Map<string, string>();

  constructor(
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSubmissions();
    this.loadTemplates();
    this.route.queryParamMap.subscribe(params => {
      const status = params.get('status');
      this.selectedStatus = status && (status === 'pending' || ['0', '1', '2', '3', '4'].includes(status))
        ? status
        : 'all';
      if (params.get('create') === 'true') {
        this.openCreateForm();
      }
      this.cdr.markForCheck();
    });
  }

  loadSubmissions(): void {
    this.loading = true;
    this.error = null;

    this.apiService.getSubmissions().subscribe({
      next: (data) => {
        this.submissions = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err.message || 'Failed to load submissions';
        this.loading = false;
        this.cdr.detectChanges();
      },
      complete: () => undefined
    });
  }

  retry(): void {
    this.loadSubmissions();
  }

  changeStatus(status: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: status === 'all' ? null : status, create: null },
      queryParamsHandling: 'merge'
    });
  }

  openCreateForm(): void {
    this.showCreateForm = true;
    this.createError = null;
    this.selectedTemplateId = this.templates.find(template => template.code === 'WEEKLY_TIMESHEET')?.id ?? '';
    this.loadTemplates();
  }

  cancelCreate(): void {
    this.showCreateForm = false;
    this.createError = null;
  }

  createSubmission(request: CreateSubmissionRequest): void {
    if (this.creating) {
      return;
    }

    const requestKey = JSON.stringify([request.templateId, request.payloadJson]);
    let idempotencyKey = this.pendingSubmissionKeys.get(requestKey);
    if (!idempotencyKey) {
      idempotencyKey = crypto.randomUUID();
      this.pendingSubmissionKeys.set(requestKey, idempotencyKey);
    }
    this.creating = true;
    this.createError = null;
    this.apiService.createSubmission(request, idempotencyKey).subscribe({
      next: (submission) => {
        this.pendingSubmissionKeys.delete(requestKey);
        this.submissions = [submission, ...this.submissions];
        this.creating = false;
        this.showCreateForm = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.createError = error.message || 'Failed to create submission';
        this.creating = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadTemplates(): void {
    this.apiService.getTemplates().subscribe({
      next: (templates) => {
        this.templates = templates.filter(template => template.isActive);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.error = error.message || 'Failed to load templates';
        this.cdr.detectChanges();
      }
    });
  }

  getStatusLabel(status: SubmissionStatus): string {
    const labels: Record<number, string> = {
      [SubmissionStatus.Draft]: 'Draft',
      [SubmissionStatus.Submitted]: 'Submitted',
      [SubmissionStatus.InReview]: 'In review',
      [SubmissionStatus.Approved]: 'Approved',
      [SubmissionStatus.Rejected]: 'Changes requested'
    };
    return labels[status] ?? 'Unknown';
  }

  awaitingReviewCount(): number {
    return this.submissions.filter(item =>
      item.status === SubmissionStatus.Submitted || item.status === SubmissionStatus.InReview
    ).length;
  }

  approvalRate(): number | null {
    const approved = this.submissions.filter(item => item.status === SubmissionStatus.Approved).length;
    const decided = approved + this.submissions.filter(item => item.status === SubmissionStatus.Rejected).length;
    return decided ? Math.round(approved * 100 / decided) : null;
  }

  visibleSubmissions(): SubmissionResponse[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.submissions.filter(submission => {
      const statusMatches = this.selectedStatus === 'all'
        || (this.selectedStatus === 'pending'
          ? submission.status === SubmissionStatus.Submitted || submission.status === SubmissionStatus.InReview
          : submission.status === Number(this.selectedStatus));
      const searchable = [
        submission.id,
        submission.createdByEmail,
        this.templateName(submission.templateId),
        submission.payloadJson
      ].join(' ').toLowerCase();
      return statusMatches && (!term || searchable.includes(term));
    });
  }

  templateName(templateId: string): string {
    return this.templates.find(template => template.id === templateId)?.name ?? 'Workflow request';
  }

  payloadValue(submission: SubmissionResponse, key: string): unknown {
    try {
      return (JSON.parse(submission.payloadJson) as Record<string, unknown>)[key];
    } catch {
      return null;
    }
  }

  createdDate(value: string): string {
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  getStatusClass(status: SubmissionStatus): string {
    switch (status) {
      case SubmissionStatus.Draft:
        return 'draft';
      case SubmissionStatus.Submitted:
        return 'submitted';
      case SubmissionStatus.InReview:
        return 'in-review';
      case SubmissionStatus.Approved:
        return 'approved';
      case SubmissionStatus.Rejected:
        return 'rejected';
      default:
        return '';
    }
  }
}

