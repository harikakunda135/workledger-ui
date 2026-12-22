import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import { SubmissionResponse, SubmissionStatus } from '../../core/models';

@Component({
  selector: 'app-submissions',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './submissions.component.html',
  styleUrl: './submissions.component.scss'
})
export class SubmissionsComponent implements OnInit {
  submissions: SubmissionResponse[] = [];
  loading = false;
  error: string | null = null;
  SubmissionStatus = SubmissionStatus;

  constructor(
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSubmissions();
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

