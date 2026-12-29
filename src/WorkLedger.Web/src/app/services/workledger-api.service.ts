import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay } from 'rxjs/operators';
import {
  TenantResponse,
  CreateTenantRequest,
  TemplateResponse,
  CreateTemplateRequest,
  SubmissionResponse,
  CreateSubmissionRequest,
  UpdateDraftSubmissionRequest,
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
  private nextDemoAuditId = 1;
  private demoAuditEvents: AuditEventResponse[] = this.createDemoAuditEvents();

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

  getTenant(): Observable<TenantResponse[]> {
    if (this.authService.isDemoMode()) {
      return of([{
        id: 'tenant-1',
        name: 'Demo Tenant',
        slug: 'demo-tenant',
        createdAt: new Date().toISOString()
      }]).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get<TenantResponse[]>(`${this.apiBaseUrl}/api/tenants`, { headers }).pipe(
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
      return of(this.demoAuditEvents.filter(event => event.entityId === id)
        .sort((left, right) => right.occurredAt.localeCompare(left.occurredAt) || right.id - left.id)
        .map(event => ({ ...event }))).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get<AuditEventResponse[]>(`${this.apiBaseUrl}/api/submissions/${id}/audit`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createSubmission(request: CreateSubmissionRequest, idempotencyKey: string): Observable<SubmissionResponse> {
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
      this.recordDemoAudit(submission, 'Created', submission.createdByUserId, { status: 'Draft' });
      return of({ ...submission }).pipe(delay(500));
    }
    let headers = this.getHeaders();
    headers = headers.set('Idempotency-Key', idempotencyKey);
    return this.http.post<SubmissionResponse>(`${this.apiBaseUrl}/api/submissions`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  updateDraftSubmission(
    id: string,
    request: UpdateDraftSubmissionRequest
  ): Observable<SubmissionResponse> {
    if (this.authService.isDemoMode()) {
      const current = this.demoSubmissions.find(item => item.id === id);
      if (!current) {
        return throwError(() => ({ status: 404, message: 'Submission not found' }));
      }
      const updated = {
        ...current,
        status: SubmissionStatus.Draft,
        payloadJson: request.payloadJson,
        updatedAt: new Date().toISOString()
      };
      this.demoSubmissions = this.demoSubmissions.map(item => item.id === id ? updated : item);
      this.recordDemoAudit(updated, 'Corrected', this.authService.account()?.actorUserId ?? 'demo-user', {
        from: SubmissionStatus[current.status],
        to: SubmissionStatus.Draft
      });
      return of({ ...updated }).pipe(delay(400));
    }
    let headers = this.getHeaders();
    headers = headers.set('Idempotency-Key', crypto.randomUUID());
    return this.http.put<SubmissionResponse>(
      `${this.apiBaseUrl}/api/submissions/${id}/draft`,
      request,
      { headers }
    ).pipe(
      catchError(this.handleError)
    );
  }

  transitionSubmission(id: string, request: TransitionSubmissionRequest): Observable<SubmissionResponse> {
    if (this.authService.isDemoMode()) {
      const current = this.demoSubmissions.find(item => item.id === id);
      if (!current) {
        return throwError(() => ({ status: 404, message: 'Submission not found' }));
      }
      const allowed: Partial<Record<number, SubmissionStatus[]>> = {
        [SubmissionStatus.Draft]: [SubmissionStatus.Submitted],
        [SubmissionStatus.Submitted]: [SubmissionStatus.InReview, SubmissionStatus.Rejected],
        [SubmissionStatus.InReview]: [SubmissionStatus.Approved, SubmissionStatus.Rejected],
        [SubmissionStatus.Rejected]: [SubmissionStatus.Draft]
      };
      if (!allowed[current.status]?.includes(request.targetStatus)) {
        return throwError(() => ({ status: 409, message: 'Invalid workflow transition.' }));
      }
      const updated = { ...current, status: request.targetStatus, updatedAt: new Date().toISOString() };
      this.demoSubmissions = this.demoSubmissions.map(item => item.id === id ? updated : item);
      this.recordDemoAudit(updated, 'Transitioned', this.authService.account()?.actorUserId ?? 'demo-user', {
        from: SubmissionStatus[current.status],
        to: SubmissionStatus[request.targetStatus],
        reason: request.reason
      });
      return of({ ...updated }).pipe(delay(400));
    }
    const headers = this.getHeaders();
    return this.http.post<SubmissionResponse>(`${this.apiBaseUrl}/api/submissions/${id}/transition`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse) {
    let apiError: ApiErrorResponse = {
      message: 'An error occurred',
      status: error.status
    };

    const body: unknown = error.error;
    if (error.status >= 400 && error.status < 500) {
      if (typeof body === 'string' && body.trim()) {
        apiError.message = body;
      } else if (body && typeof body === 'object') {
        const problem = body as Record<string, unknown>;
        const errors = problem['errors'];
        const messages = errors && typeof errors === 'object'
          ? Object.values(errors).flatMap(value =>
              Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && !!item.trim()) : [])
          : [];
        const detail = problem['detail'];
        const message = problem['message'];
        const title = problem['title'];
        apiError.message = [
          typeof detail === 'string' && detail.trim() ? detail : null,
          ...messages
        ].filter((item): item is string => item !== null).join(' ')
          || (typeof message === 'string' && message.trim() ? message : '')
          || (typeof title === 'string' && title.trim() ? title : '')
          || apiError.message;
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
    } else if (error.status === 409 && apiError.message === 'An error occurred') {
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
      createdByUserId: email === 'demo@example.com' ? 'user-123' : `user-${index + 1}`,
      createdByEmail: email,
      status,
      payloadJson: JSON.stringify(payload),
      createdAt: new Date(now - (index + 1) * 43200000).toISOString(),
      updatedAt: new Date(now - (index + 1) * 3600000).toISOString()
    }));
  }

  private createDemoAuditEvents(): AuditEventResponse[] {
    const events: AuditEventResponse[] = [];
    for (const submission of this.demoSubmissions) {
      events.push({
        id: this.nextDemoAuditId++, tenantId: submission.tenantId, entityType: 'Submission',
        entityId: submission.id, action: 'Created', actorUserId: submission.createdByUserId,
        summaryJson: JSON.stringify({ status: 'Draft' }), occurredAt: submission.createdAt
      });
      const paths: Partial<Record<number, SubmissionStatus[]>> = {
        [SubmissionStatus.Submitted]: [SubmissionStatus.Submitted],
        [SubmissionStatus.InReview]: [SubmissionStatus.Submitted, SubmissionStatus.InReview],
        [SubmissionStatus.Approved]: [SubmissionStatus.Submitted, SubmissionStatus.InReview, SubmissionStatus.Approved],
        [SubmissionStatus.Rejected]: [SubmissionStatus.Submitted, SubmissionStatus.Rejected]
      };
      let previous = SubmissionStatus.Draft;
      const steps = paths[submission.status] ?? [];
      const start = Date.parse(submission.createdAt);
      const end = Date.parse(submission.updatedAt);
      steps.forEach((status, index) => {
        events.push({
          id: this.nextDemoAuditId++, tenantId: submission.tenantId, entityType: 'Submission',
          entityId: submission.id, action: 'Transitioned',
          actorUserId: index === 0 ? submission.createdByUserId : 'demo-reviewer',
          summaryJson: JSON.stringify({ from: SubmissionStatus[previous], to: SubmissionStatus[status] }),
          occurredAt: new Date(start + (end - start) * (index + 1) / steps.length).toISOString()
        });
        previous = status;
      });
    }
    return events;
  }

  private recordDemoAudit(
    submission: SubmissionResponse, action: string, actorUserId: string, summary: Record<string, unknown>
  ): void {
    this.demoAuditEvents.push({
      id: this.nextDemoAuditId++, tenantId: submission.tenantId, entityType: 'Submission',
      entityId: submission.id, action, actorUserId, summaryJson: JSON.stringify(summary),
      occurredAt: submission.updatedAt
    });
  }
}

