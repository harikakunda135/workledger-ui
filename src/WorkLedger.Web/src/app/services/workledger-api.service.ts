import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay } from 'rxjs/operators';
import {
  TenantResponse,
  CreateTenantRequest,
  TemplateResponse,
  CreateTemplateRequest,
  SubmissionResponse,
  CreateSubmissionRequest,
  TransitionSubmissionRequest,
  AuditEventResponse,
  ApiErrorResponse,
  SubmissionStatus
} from '../core/models';
import { AuthService } from './auth.service';
import { workLedgerApiBaseUrl } from '../core/msal-config';

@Injectable({
  providedIn: 'root'
})
export class WorkLedgerApiService {
  private readonly apiBaseUrl = workLedgerApiBaseUrl;
  private demoTemplates: TemplateResponse[] = [
    {
      id: 'template-timesheet',
      tenantId: 'tenant-1',
      code: 'WEEKLY_TIMESHEET',
      name: 'Weekly Timesheet',
      schemaJson: JSON.stringify({
        type: 'object',
        properties: {
          employeeName: { type: 'string', minLength: 1 },
          weekEnding: { type: 'string', format: 'date' },
          project: { type: 'string', enum: ['Northwind modernization', 'Atlas platform', 'Internal operations'] },
          totalHours: { type: 'number', minimum: 1, maximum: 80 },
          notes: { type: 'string' }
        },
        required: ['employeeName', 'weekEnding', 'project', 'totalHours']
      }),
      isActive: true
    },
    {
      id: 'template-expense',
      tenantId: 'tenant-1',
      code: 'EXPENSE_REIMBURSEMENT',
      name: 'Expense Reimbursement',
      schemaJson: JSON.stringify({
        type: 'object',
        properties: {
          employeeName: { type: 'string', minLength: 1 },
          expenseType: { type: 'string', enum: ['Travel', 'Equipment', 'Training', 'Other'] },
          amount: { type: 'number', minimum: 0 },
          businessPurpose: { type: 'string', minLength: 1 }
        },
        required: ['employeeName', 'expenseType', 'amount', 'businessPurpose']
      }),
      isActive: true
    },
    {
      id: 'template-leave',
      tenantId: 'tenant-1',
      code: 'LEAVE_REQUEST',
      name: 'Leave Request',
      schemaJson: JSON.stringify({
        type: 'object',
        properties: {
          employeeName: { type: 'string', minLength: 1 },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          leaveType: { type: 'string', enum: ['Vacation', 'Sick leave', 'Personal'] },
          reason: { type: 'string' }
        },
        required: ['employeeName', 'startDate', 'endDate', 'leaveType']
      }),
      isActive: true
    }
  ];

  private demoSubmissions: SubmissionResponse[] = this.createDemoSubmissions();

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return headers;
  }

  health(): Observable<any> {
    if (this.authService.isDemoMode()) {
      return of({ status: 'ok' }).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get(`${this.apiBaseUrl}/healthz`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getTenant(): Observable<TenantResponse> {
    if (this.authService.isDemoMode()) {
      return of({
        id: 'tenant-1',
        name: 'Demo Tenant',
        slug: 'demo-tenant',
        createdAt: new Date().toISOString()
      }).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get<TenantResponse>(`${this.apiBaseUrl}/api/tenants`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createTenant(request: CreateTenantRequest): Observable<TenantResponse> {
    if (this.authService.isDemoMode()) {
      return of({
        id: `tenant-${Date.now()}`,
        name: request.name,
        slug: request.slug,
        createdAt: new Date().toISOString()
      }).pipe(delay(500));
    }
    const headers = this.getHeaders();
    return this.http.post<TenantResponse>(`${this.apiBaseUrl}/api/tenants`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getTemplates(): Observable<TemplateResponse[]> {
    if (this.authService.isDemoMode()) {
      return of(this.demoTemplates.map(template => ({ ...template }))).pipe(delay(500));
    }
    const headers = this.getHeaders();
    return this.http.get<TemplateResponse[]>(`${this.apiBaseUrl}/api/templates`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createTemplate(request: CreateTemplateRequest): Observable<TemplateResponse> {
    if (this.authService.isDemoMode()) {
      const template: TemplateResponse = {
        id: `template-${Date.now()}`,
        tenantId: 'tenant-1',
        code: request.code,
        name: request.name,
        schemaJson: request.schemaJson,
        isActive: request.isActive
      };
      this.demoTemplates = [...this.demoTemplates, template];
      return of(template).pipe(delay(500));
    }
    const headers = this.getHeaders();
    return this.http.post<TemplateResponse>(`${this.apiBaseUrl}/api/templates`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getSubmissions(status?: number): Observable<SubmissionResponse[]> {
    if (this.authService.isDemoMode()) {
      const items = status === undefined
        ? this.demoSubmissions
        : this.demoSubmissions.filter(submission => submission.status === status);
      return of(items.map(item => ({ ...item }))).pipe(delay(300));
    }
    const headers = this.getHeaders();
    let url = `${this.apiBaseUrl}/api/submissions`;
    if (status !== undefined) {
      url += `?status=${status}`;
    }
    return this.http.get<SubmissionResponse[]>(url, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getSubmission(id: string): Observable<SubmissionResponse> {
    if (this.authService.isDemoMode()) {
      const submission = this.demoSubmissions.find(item => item.id === id);
      if (submission) {
        return of({ ...submission }).pipe(delay(250));
      }
      return throwError(() => ({ status: 404, message: 'Submission not found' }));
    }
    const headers = this.getHeaders();
    return this.http.get<SubmissionResponse>(`${this.apiBaseUrl}/api/submissions/${id}`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getSubmissionAudit(id: string): Observable<AuditEventResponse[]> {
    if (this.authService.isDemoMode()) {
      return of([
        {
          id: 1,
          tenantId: 'tenant-1',
          entityType: 'Submission',
          entityId: id,
          action: 'Created',
          actorUserId: 'user-123',
          summaryJson: JSON.stringify({ status: 'Draft' }),
          occurredAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 2,
          tenantId: 'tenant-1',
          entityType: 'Submission',
          entityId: id,
          action: 'Submitted',
          actorUserId: 'user-123',
          summaryJson: JSON.stringify({ status: 'Submitted', reason: 'Ready for review' }),
          occurredAt: new Date(Date.now() - 43200000).toISOString()
        },
        {
          id: 3,
          tenantId: 'tenant-1',
          entityType: 'Submission',
          entityId: id,
          action: 'StatusChanged',
          actorUserId: 'reviewer-456',
          summaryJson: JSON.stringify({ from: 'Submitted', to: 'InReview' }),
          occurredAt: new Date(Date.now() - 3600000).toISOString()
        }
      ]).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get<AuditEventResponse[]>(`${this.apiBaseUrl}/api/submissions/${id}/audit`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createSubmission(request: CreateSubmissionRequest): Observable<SubmissionResponse> {
    if (this.authService.isDemoMode()) {
      const submission: SubmissionResponse = {
        id: `sub-${Date.now()}`,
        tenantId: 'tenant-1',
        templateId: request.templateId,
        createdByUserId: 'user-123',
        createdByEmail: this.authService.account()?.username ?? null,
        status: 0,
        payloadJson: request.payloadJson,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.demoSubmissions = [submission, ...this.demoSubmissions];
      return of({ ...submission }).pipe(delay(500));
    }
    let headers = this.getHeaders();
    const idempotencyKey = crypto.randomUUID();
    headers = headers.set('Idempotency-Key', idempotencyKey);
    return this.http.post<SubmissionResponse>(`${this.apiBaseUrl}/api/submissions`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  transitionSubmission(id: string, request: TransitionSubmissionRequest): Observable<SubmissionResponse> {
    if (this.authService.isDemoMode()) {
      const current = this.demoSubmissions.find(item => item.id === id);
      if (!current) {
        return throwError(() => ({ status: 404, message: 'Submission not found' }));
      }
      const updated = { ...current, status: request.targetStatus, updatedAt: new Date().toISOString() };
      this.demoSubmissions = this.demoSubmissions.map(item => item.id === id ? updated : item);
      return of({ ...updated }).pipe(delay(400));
    }
    const headers = this.getHeaders();
    return this.http.post<SubmissionResponse>(`${this.apiBaseUrl}/api/submissions/${id}/transition`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any) {
    let apiError: ApiErrorResponse = {
      message: 'An error occurred',
      status: error.status
    };

    if (error.error) {
      if (typeof error.error === 'string') {
        apiError.message = error.error;
      } else if (error.error.message) {
        apiError.message = error.error.message;
      }
    }

    if (error.status === 401) {
      apiError.message = 'Unauthorized. Please sign in.';
      const challenge = error.headers?.get('WWW-Authenticate');
      if (challenge) {
        apiError.message = `Unauthorized. ${challenge}`;
      }
    } else if (error.status === 403) {
      apiError.message = 'Forbidden. You do not have permission to perform this action.';
    } else if (error.status === 404) {
      apiError.message = 'Not found.';
    } else if (error.status === 409) {
      apiError.message = 'Conflict. The request could not be completed due to a conflict.';
    }

    return throwError(() => apiError);
  }

  private createDemoSubmissions(): SubmissionResponse[] {
    const now = Date.now();
    const weekEnding = new Date(now - 2 * 86400000).toISOString().slice(0, 10);
    const previousWeek = new Date(now - 9 * 86400000).toISOString().slice(0, 10);
    const definitions = [
      ['WL-1048', 'template-timesheet', SubmissionStatus.InReview, 'maya@northwind.dev', { employeeName: 'Maya Thompson', weekEnding, project: 'Northwind modernization', totalHours: 40, notes: 'Completed client portal migration and release support.' }],
      ['WL-1047', 'template-timesheet', SubmissionStatus.Submitted, 'liam@northwind.dev', { employeeName: 'Liam Chen', weekEnding, project: 'Atlas platform', totalHours: 37.5, notes: 'Sprint 18 development and accessibility fixes.' }],
      ['WL-1046', 'template-expense', SubmissionStatus.Submitted, 'sophia@northwind.dev', { employeeName: 'Sophia Rivera', expenseType: 'Travel', amount: 284.5, businessPurpose: 'Client workshop in Chicago' }],
      ['WL-1045', 'template-timesheet', SubmissionStatus.Approved, 'noah@northwind.dev', { employeeName: 'Noah Williams', weekEnding: previousWeek, project: 'Northwind modernization', totalHours: 40, notes: 'API integration and production readiness.' }],
      ['WL-1044', 'template-leave', SubmissionStatus.Approved, 'emma@northwind.dev', { employeeName: 'Emma Wilson', startDate: previousWeek, endDate: weekEnding, leaveType: 'Vacation', reason: 'Family trip' }],
      ['WL-1043', 'template-timesheet', SubmissionStatus.Rejected, 'oliver@northwind.dev', { employeeName: 'Oliver Brown', weekEnding: previousWeek, project: 'Internal operations', totalHours: 45, notes: 'Overtime requires manager note.' }],
      ['WL-1042', 'template-timesheet', SubmissionStatus.Draft, 'demo@example.com', { employeeName: 'Demo User', weekEnding, project: 'Northwind modernization', totalHours: 24 }]
    ] as const;

    return definitions.map(([id, templateId, status, email, payload], index) => ({
      id,
      tenantId: 'tenant-1',
      templateId,
      createdByUserId: `user-${index + 1}`,
      createdByEmail: email,
      status,
      payloadJson: JSON.stringify(payload),
      createdAt: new Date(now - (index + 1) * 43200000).toISOString(),
      updatedAt: new Date(now - (index + 1) * 3600000).toISOString()
    }));
  }
}

