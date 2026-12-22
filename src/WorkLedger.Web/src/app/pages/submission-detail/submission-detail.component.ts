import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import { SubmissionResponse, SubmissionStatus, AuditEventResponse } from '../../core/models';

@Component({
  selector: 'app-submission-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './submission-detail.component.html',
  styleUrl: './submission-detail.component.scss'
})
export class SubmissionDetailComponent implements OnInit {
  submission: SubmissionResponse | null = null;
  employeeName = '';
  dependents: string[] = [];
  auditEvents: AuditEventResponse[] = [];
  loading = false;
  error: string | null = null;
  SubmissionStatus = SubmissionStatus;

  constructor(
    private route: ActivatedRoute,
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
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
    console.log('loadSubmission called with id:', id);
    this.loading = true;
    this.error = null;

    this.apiService.getSubmission(id).subscribe({
      next: (data) => {
        console.log('Got submission from API:', data);
        this.submission = data;
        this.setSubmissionData(data.payloadJson);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading submission:', err);
        this.error = err.message || 'Failed to load submission';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadAuditEvents(id: string): void {
    console.log('loadAuditEvents called with id:', id);
    this.apiService.getSubmissionAudit(id).subscribe({
      next: (data) => {
        console.log('Got audit events from API:', data);
        this.auditEvents = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.warn('Failed to load audit events:', err);
      }
    });
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadSubmission(id);
    }
  }

  getStatusLabel(status: SubmissionStatus): string {
    return SubmissionStatus[status];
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
      const payload = JSON.parse(payloadJson) as {
        employeeName?: unknown;
        dependents?: unknown;
      };

      this.employeeName = typeof payload.employeeName === 'string'
        ? payload.employeeName
        : '';
      this.dependents = Array.isArray(payload.dependents)
        ? payload.dependents.filter((dependent): dependent is string =>
            typeof dependent === 'string')
        : [];
    } catch {
      this.employeeName = '';
      this.dependents = [];
    }
  }
}

