import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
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
  imports: [CommonModule, RouterLink, SubmissionCreateFormComponent],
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
  SubmissionStatus = SubmissionStatus;

  constructor(
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSubmissions();
    this.loadTemplates();
  }

  loadSubmissions(): void {
    console.log('loadSubmissions called');
    this.loading = true;
    this.error = null;

    this.apiService.getSubmissions().subscribe({
      next: (data) => {
        console.log('Got data from API:', data);
        this.submissions = data;
        this.loading = false;
        this.cdr.detectChanges();
        console.log('Change detection triggered, loading:', this.loading);
      },
      error: (err) => {
        console.error('Error loading submissions:', err);
        this.error = err.message || 'Failed to load submissions';
        this.loading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        console.log('Observable completed');
      }
    });
  }

  retry(): void {
    this.loadSubmissions();
  }

  openCreateForm(): void {
    this.showCreateForm = true;
    this.createError = null;
    this.loadTemplates();
  }

  cancelCreate(): void {
    this.showCreateForm = false;
    this.createError = null;
  }

  createSubmission(request: CreateSubmissionRequest): void {
    this.creating = true;
    this.createError = null;
    this.apiService.createSubmission(request).subscribe({
      next: (submission) => {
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
}

