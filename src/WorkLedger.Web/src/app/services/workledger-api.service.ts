import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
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
      id: 'template-1',
      tenantId: 'tenant-1',
      code: 'BENEFITS_ENROLLMENT',
      name: 'Benefits Enrollment',
      schemaJson: JSON.stringify({
        type: 'object',
        properties: {
          employeeName: { type: 'string', minLength: 1 },
          dependents: { type: 'array', items: { type: 'string' } }
        },
        required: ['employeeName']
      }),
      isActive: true
    }
  ];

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
      const mockSubmissions: SubmissionResponse[] = [
        {
          id: 'sub-1',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 0,
          payloadJson: JSON.stringify({ employeeName: 'Jordan Lee', dependents: ['Taylor Lee'] }),
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 'sub-2',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 1,
          payloadJson: JSON.stringify({ employeeName: 'Morgan Chen', dependents: [] }),
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          updatedAt: new Date(Date.now() - 172800000).toISOString()
        },
        {
          id: 'sub-3',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 2,
          payloadJson: JSON.stringify({ employeeName: 'Riley Patel', dependents: ['Avery Patel', 'Sam Patel'] }),
          createdAt: new Date(Date.now() - 259200000).toISOString(),
          updatedAt: new Date(Date.now() - 259200000).toISOString()
        },
        {
          id: 'sub-4',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 3,
          payloadJson: JSON.stringify({ employeeName: 'Casey Smith', dependents: ['Jamie Smith'] }),
          createdAt: new Date(Date.now() - 345600000).toISOString(),
          updatedAt: new Date(Date.now() - 345600000).toISOString()
        },
        {
          id: 'sub-5',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 4,
          payloadJson: JSON.stringify({ employeeName: 'Drew Garcia', dependents: [] }),
          createdAt: new Date(Date.now() - 432000000).toISOString(),
          updatedAt: new Date(Date.now() - 432000000).toISOString()
        }
      ];

      if (status !== undefined) {
        return of(mockSubmissions.filter(s => s.status === status)).pipe(delay(400));
      }
      return of(mockSubmissions).pipe(delay(400));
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
      const mockSubmissions: { [key: string]: SubmissionResponse } = {
        'sub-1': {
          id: 'sub-1',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 0,
          payloadJson: JSON.stringify({ employeeName: 'Jordan Lee', dependents: ['Taylor Lee'] }),
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 86400000).toISOString()
        },
        'sub-2': {
          id: 'sub-2',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 1,
          payloadJson: JSON.stringify({ employeeName: 'Morgan Chen', dependents: [] }),
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          updatedAt: new Date(Date.now() - 172800000).toISOString()
        },
        'sub-3': {
          id: 'sub-3',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          createdByEmail: 'demo@example.com',
          status: 2,
          payloadJson: JSON.stringify({ employeeName: 'Riley Patel', dependents: ['Avery Patel', 'Sam Patel'] }),
          createdAt: new Date(Date.now() - 259200000).toISOString(),
          updatedAt: new Date(Date.now() - 259200000).toISOString()
        }
      };
      const submission = mockSubmissions[id];
      if (submission) {
        return of(submission).pipe(delay(300));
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
      return of({
        id: `sub-${Date.now()}`,
        tenantId: 'tenant-1',
        templateId: request.templateId,
        createdByUserId: 'user-123',
        createdByEmail: this.authService.account()?.username ?? null,
        status: 0,
        payloadJson: request.payloadJson,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }).pipe(delay(500));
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
      return this.getSubmission(id).pipe(
        map(submission => ({
          ...submission,
          status: request.targetStatus,
          updatedAt: new Date().toISOString()
        })),
        delay(500)
      );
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
}

