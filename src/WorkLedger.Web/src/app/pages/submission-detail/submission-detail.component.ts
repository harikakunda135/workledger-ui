import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import { AppIconComponent } from '../../components/app-icon/app-icon.component';
import { AuthService } from '../../services/auth.service';
import {
  AuditEventResponse,
  SubmissionResponse,
  SubmissionStatus,
  TransitionSubmissionRequest
} from '../../core/models';

interface PayloadField {
  label: string;
  value: string;
}

interface WorkflowAction {
  targetStatus: SubmissionStatus;
  label: string;
}

@Component({
  selector: 'app-submission-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AppIconComponent],
  templateUrl: './submission-detail.component.html',
  styleUrl: './submission-detail.component.scss'
})
export class SubmissionDetailComponent implements OnInit {
  submission: SubmissionResponse | null = null;
  payloadFields: PayloadField[] = [];
  payloadError: string | null = null;
  auditEvents: AuditEventResponse[] = [];
  loading = false;
  error: string | null = null;
  transitioningTo: SubmissionStatus | null = null;
  transitionError: string | null = null;
  transitionReason = '';
  draftPayloadJson = '';
  correcting = false;
  correctionError: string | null = null;
  auditError: string | null = null;
  auditLoading = false;
  SubmissionStatus = SubmissionStatus;

  constructor(
    private route: ActivatedRoute,
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadSubmission(id);
      this.loadAuditEvents(id);
    }
  }

  loadSubmission(id: string): void {
    this.loading = true;
    this.error = null;

    this.apiService.getSubmission(id).subscribe({
      next: (data) => {
        this.submission = data;
        this.setSubmissionData(data.payloadJson);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err.message || 'Failed to load submission';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadAuditEvents(id: string): void {
    this.auditError = null;
    this.auditLoading = true;
    this.apiService.getSubmissionAudit(id).subscribe({
      next: (data) => {
        this.auditEvents = data;
        this.auditLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.auditError = 'Could not load the activity timeline.';
        this.auditLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadSubmission(id);
    }
  }

  getAvailableTransitions(): WorkflowAction[] {
    if (!this.submission) {
      return [];
    }

    const canReview = this.roleService.canTransition() && !this.isOwnSubmission();
    const canSubmitOwnDraft = this.roleService.canWrite()
      && this.isOwnSubmission();
    const canSubmitOwnRejected = this.roleService.canWrite()
      && this.isOwnSubmission();
    if (!canReview && !(this.submission.status === SubmissionStatus.Draft && canSubmitOwnDraft)
      && !(this.submission.status === SubmissionStatus.Rejected && canSubmitOwnRejected)) {
      return [];
    }

    switch (this.submission.status) {
      case SubmissionStatus.Draft:
        return [{ targetStatus: SubmissionStatus.Submitted, label: 'Submit for review' }];
      case SubmissionStatus.Submitted:
        return [
          { targetStatus: SubmissionStatus.InReview, label: 'Start review' },
          { targetStatus: SubmissionStatus.Rejected, label: 'Reject' }
        ];
      case SubmissionStatus.InReview:
        return [
          { targetStatus: SubmissionStatus.Approved, label: 'Approve' },
          { targetStatus: SubmissionStatus.Rejected, label: 'Reject' }
        ];
      case SubmissionStatus.Rejected:
        return canSubmitOwnRejected
          ? [{ targetStatus: SubmissionStatus.Draft, label: 'Return to draft' }]
          : [];
      default:
        return [];
    }
  }

  isSelfReviewBlocked(): boolean {
    return Boolean(
      this.submission
      && this.roleService.canTransition()
      && this.isOwnSubmission()
      && (this.submission.status === SubmissionStatus.Submitted
        || this.submission.status === SubmissionStatus.InReview)
    );
  }

  transitionTo(targetStatus: SubmissionStatus): void {
    if (
      !this.submission
      || this.transitioningTo !== null
      || !this.getAvailableTransitions().some(action => action.targetStatus === targetStatus)
    ) {
      return;
    }

    const reason = this.transitionReason.trim();
    const request: TransitionSubmissionRequest = {
      targetStatus,
      ...(reason ? { reason } : {})
    };

    this.transitioningTo = targetStatus;
    this.transitionError = null;
    this.apiService.transitionSubmission(this.submission.id, request).subscribe({
      next: (submission) => {
        this.submission = submission;
        this.setSubmissionData(submission.payloadJson);
        this.transitionReason = '';
        this.transitioningTo = null;
        this.loadAuditEvents(submission.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.transitionError = error.message || 'Failed to update submission status';
        this.transitioningTo = null;
        this.cdr.detectChanges();
      }
    });
  }

  private isOwnSubmission(): boolean {
    const actorUserId = this.authService.account()?.actorUserId;
    return Boolean(
      this.submission
      && actorUserId
      && actorUserId.toLowerCase() === this.submission.createdByUserId.toLowerCase()
    );
  }

  canCorrectSubmission(): boolean {
    return Boolean(
      this.submission
      && (this.submission.status === SubmissionStatus.Draft
        || this.submission.status === SubmissionStatus.Rejected)
      && this.roleService.canWrite()
      && this.authService.account()?.actorUserId === this.submission.createdByUserId
    );
  }

  saveCorrection(): void {
    if (!this.submission || this.correcting) {
      return;
    }

    try {
      const payload = JSON.parse(this.draftPayloadJson) as unknown;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        this.correctionError = 'Enter a valid JSON object before saving.';
        return;
      }
    } catch {
      this.correctionError = 'Enter a valid JSON object before saving.';
      return;
    }

    this.correcting = true;
    this.correctionError = null;
    this.apiService.updateDraftSubmission(this.submission.id, {
      payloadJson: this.draftPayloadJson
    }).subscribe({
      next: submission => {
        this.submission = submission;
        this.setSubmissionData(submission.payloadJson);
        this.correcting = false;
        this.loadAuditEvents(submission.id);
        this.cdr.detectChanges();
      },
      error: error => {
        this.correctionError = error.message || 'Failed to save corrections.';
        this.correcting = false;
        this.cdr.detectChanges();
      }
    });
  }

  getStatusLabel(status: SubmissionStatus): string {
    return {
      [SubmissionStatus.Draft]: 'Draft',
      [SubmissionStatus.Submitted]: 'Awaiting review',
      [SubmissionStatus.InReview]: 'In review',
      [SubmissionStatus.Approved]: 'Approved',
      [SubmissionStatus.Rejected]: 'Changes requested'
    }[status] ?? 'Unknown';
  }

  getSubmissionTitle(): string {
    const type = this.payloadFields.find(field => field.label === 'Project')?.value;
    const hours = this.payloadFields.find(field => field.label === 'Total Hours')?.value;
    return type ? `${type} · ${hours} hours` : 'Submission details';
  }

  formatAuditAction(action: string): string {
    if (action === 'StatusChanged') return 'Status updated';
    return action;
  }

  auditSummary(event: AuditEventResponse): string | null {
    if (!event.summaryJson) return null;
    try {
      const summary = JSON.parse(event.summaryJson) as Record<string, unknown>;
      const from = summary['From'] ?? summary['from'];
      const to = summary['To'] ?? summary['to'];
      const reason = summary['Reason'] ?? summary['reason'];
      return [
        typeof from === 'string' && typeof to === 'string' ? `${from} → ${to}` : '',
        typeof reason === 'string' ? reason : ''
      ].filter(Boolean).join(' · ') || null;
    } catch {
      return null;
    }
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

  private setSubmissionData(payloadJson: string): void {
    try {
      const payload = JSON.parse(payloadJson) as unknown;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        this.payloadFields = [];
        this.draftPayloadJson = payloadJson;
        this.payloadError = 'Submission data is not a valid object.';
        return;
      }

      this.payloadFields = Object.entries(payload).map(([key, value]) => ({
        label: this.formatFieldLabel(key),
        value: this.formatFieldValue(value)
      }));
      this.draftPayloadJson = JSON.stringify(payload, null, 2);
      this.payloadError = null;
    } catch {
      this.payloadFields = [];
      this.draftPayloadJson = payloadJson;
      this.payloadError = 'Submission data could not be read.';
    }
  }

  private formatFieldLabel(key: string): string {
    return key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^./, character => character.toUpperCase());
  }

  private formatFieldValue(value: unknown): string {
    if (value === null || value === undefined) {
      return 'Not provided';
    }
    if (Array.isArray(value)) {
      return value.length > 0
        ? value.map(item => this.formatFieldValue(item)).join(', ')
        : 'None';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    if (typeof value === 'string') {
      return value.trim() || 'Not provided';
    }
    return String(value);
  }
}

