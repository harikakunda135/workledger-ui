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

@Injectable({
  providedIn: 'root'
})
export class WorkLedgerApiService {
  private apiBaseUrl = 'https://app-wldemoloidca-api-dev.azurewebsites.net';
  private useMockData = true;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    const token = localStorage.getItem('bearerToken');
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    
    return headers;
  }

  health(): Observable<any> {
    if (this.useMockData) {
      return of({ status: 'ok' }).pipe(delay(300));
    }
    const headers = this.getHeaders();
    return this.http.get(`${this.apiBaseUrl}/healthz`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getTenant(): Observable<TenantResponse> {
    if (this.useMockData) {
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
    if (this.useMockData) {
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
    if (this.useMockData) {
      return of([
        {
          id: 'template-1',
          tenantId: 'tenant-1',
          code: 'EXPENSE_REPORT',
          name: 'Expense Report',
          schemaJson: JSON.stringify({ fields: ['description', 'amount', 'category'] }),
          isActive: true
        },
        {
          id: 'template-2',
          tenantId: 'tenant-1',
          code: 'LEAVE_REQUEST',
          name: 'Leave Request',
          schemaJson: JSON.stringify({ fields: ['startDate', 'endDate', 'reason'] }),
          isActive: true
        },
        {
          id: 'template-3',
          tenantId: 'tenant-1',
          code: 'PO_APPROVAL',
          name: 'Purchase Order Approval',
          schemaJson: JSON.stringify({ fields: ['vendor', 'amount', 'items'] }),
          isActive: true
        }
      ]).pipe(delay(500));
    }
    const headers = this.getHeaders();
    return this.http.get<TemplateResponse[]>(`${this.apiBaseUrl}/api/templates`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createTemplate(request: CreateTemplateRequest): Observable<TemplateResponse> {
    if (this.useMockData) {
      return of({
        id: `template-${Date.now()}`,
        tenantId: 'tenant-1',
        code: request.code,
        name: request.name,
        schemaJson: request.schemaJson,
        isActive: request.isActive
      }).pipe(delay(500));
    }
    const headers = this.getHeaders();
    return this.http.post<TemplateResponse>(`${this.apiBaseUrl}/api/templates`, request, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getSubmissions(status?: number): Observable<SubmissionResponse[]> {
    console.log('getSubmissions called with status:', status);
    console.log('useMockData:', this.useMockData);
    
    if (this.useMockData) {
      const mockSubmissions: SubmissionResponse[] = [
        {
          id: 'sub-1',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          status: 0,
          payloadJson: JSON.stringify({ description: 'Team lunch', amount: 150, category: 'meals' }),
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 'sub-2',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          status: 1,
          payloadJson: JSON.stringify({ description: 'Conference registration', amount: 500, category: 'training' }),
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          updatedAt: new Date(Date.now() - 172800000).toISOString()
        },
        {
          id: 'sub-3',
          tenantId: 'tenant-1',
          templateId: 'template-2',
          createdByUserId: 'user-123',
          status: 2,
          payloadJson: JSON.stringify({ startDate: '2026-12-25', endDate: '2026-12-31', reason: 'Holidays' }),
          createdAt: new Date(Date.now() - 259200000).toISOString(),
          updatedAt: new Date(Date.now() - 259200000).toISOString()
        },
        {
          id: 'sub-4',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          status: 3,
          payloadJson: JSON.stringify({ description: 'Office supplies', amount: 75, category: 'supplies' }),
          createdAt: new Date(Date.now() - 345600000).toISOString(),
          updatedAt: new Date(Date.now() - 345600000).toISOString()
        },
        {
          id: 'sub-5',
          tenantId: 'tenant-1',
          templateId: 'template-3',
          createdByUserId: 'user-123',
          status: 4,
          payloadJson: JSON.stringify({ vendor: 'TechCorp', amount: 10000, items: ['Servers'] }),
          createdAt: new Date(Date.now() - 432000000).toISOString(),
          updatedAt: new Date(Date.now() - 432000000).toISOString()
        }
      ];

      console.log('Returning mock submissions:', mockSubmissions);
      
      if (status !== undefined) {
        console.log('Filtering by status:', status);
        return of(mockSubmissions.filter(s => s.status === status)).pipe(delay(400));
      }
      return of(mockSubmissions).pipe(delay(400));
    }
    const headers = this.getHeaders();
    let url = `${this.apiBaseUrl}/api/submissions`;
    if (status !== undefined) {
      url += `?status=${status}`;
    }
    console.log('Making API call to:', url);
    return this.http.get<SubmissionResponse[]>(url, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getSubmission(id: string): Observable<SubmissionResponse> {
    if (this.useMockData) {
      const mockSubmissions: { [key: string]: SubmissionResponse } = {
        'sub-1': {
          id: 'sub-1',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          status: 0,
          payloadJson: JSON.stringify({ description: 'Team lunch', amount: 150, category: 'meals' }),
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 86400000).toISOString()
        },
        'sub-2': {
          id: 'sub-2',
          tenantId: 'tenant-1',
          templateId: 'template-1',
          createdByUserId: 'user-123',
          status: 1,
          payloadJson: JSON.stringify({ description: 'Conference registration', amount: 500, category: 'training' }),
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          updatedAt: new Date(Date.now() - 172800000).toISOString()
        },
        'sub-3': {
          id: 'sub-3',
          tenantId: 'tenant-1',
          templateId: 'template-2',
          createdByUserId: 'user-123',
          status: 2,
          payloadJson: JSON.stringify({ startDate: '2026-12-25', endDate: '2026-12-31', reason: 'Holidays' }),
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
    if (this.useMockData) {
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
    if (this.useMockData) {
      return of({
        id: `sub-${Date.now()}`,
        tenantId: 'tenant-1',
        templateId: request.templateId,
        createdByUserId: 'user-123',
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
    if (this.useMockData) {
      return of({
        id: id,
        tenantId: 'tenant-1',
        templateId: 'template-1',
        createdByUserId: 'user-123',
        status: request.targetStatus,
        payloadJson: JSON.stringify({}),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }).pipe(delay(500));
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

