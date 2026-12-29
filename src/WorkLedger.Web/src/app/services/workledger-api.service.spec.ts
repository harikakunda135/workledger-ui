import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SubmissionStatus } from '../core/models';
import { workLedgerApiBaseUrl } from '../core/msal-config';
import { AuthService } from './auth.service';
import { WorkLedgerApiService } from './workledger-api.service';

describe('WorkLedgerApiService demo audit', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        WorkLedgerApiService,
        { provide: HttpClient, useValue: {} },
        { provide: AuthService, useValue: {
          isDemoMode: () => true,
          account: () => ({ username: 'demo@example.com', actorUserId: 'user-123' })
        } }
      ]
    });
  });

  it('records each transition and comment against the correct submission', async () => {
    const api = TestBed.inject(WorkLedgerApiService);
    const created = await firstValueFrom(api.createSubmission({
      templateId: 'template-timesheet', payloadJson: '{"totalHours":40}'
    }, 'demo-key'));
    let audit = await firstValueFrom(api.getSubmissionAudit(created.id));
    expect(audit.map(event => event.action)).toEqual(['Created']);

    await firstValueFrom(api.transitionSubmission(created.id, {
      targetStatus: SubmissionStatus.Submitted, reason: 'Ready for review'
    }));
    await firstValueFrom(api.transitionSubmission(created.id, { targetStatus: SubmissionStatus.InReview }));
    await firstValueFrom(api.transitionSubmission(created.id, { targetStatus: SubmissionStatus.Approved }));
    audit = await firstValueFrom(api.getSubmissionAudit(created.id));

    expect(audit).toHaveLength(4);
    expect(JSON.parse(audit[0].summaryJson ?? '{}').to).toBe('Approved');
    expect(JSON.parse(audit[2].summaryJson ?? '{}').reason).toBe('Ready for review');
    expect(audit.every(event => event.entityId === created.id)).toBe(true);
    expect((await firstValueFrom(api.getSubmission(created.id))).status).toBe(SubmissionStatus.Approved);
    await expect(firstValueFrom(api.transitionSubmission(created.id, {
      targetStatus: SubmissionStatus.Draft
    }))).rejects.toMatchObject({ status: 409 });
  });

  it('returns the demo tenant as a list', async () => {
    const tenants = await firstValueFrom(TestBed.inject(WorkLedgerApiService).getTenant());
    expect(tenants).toHaveLength(1);
    expect(tenants[0].id).toBe('tenant-1');
  });
});

describe('WorkLedgerApiService live tenants', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        WorkLedgerApiService,
        { provide: AuthService, useValue: { isDemoMode: () => false } }
      ]
    });
  });

  it('returns the tenant list from the API, including an empty list', async () => {
    const api = TestBed.inject(WorkLedgerApiService);
    const http = TestBed.inject(HttpTestingController);
    const tenant = { id: 'tenant-1', name: 'Tenant', slug: 'tenant', createdAt: '2026-01-01T00:00:00Z' };
    const populated = firstValueFrom(api.getTenant());
    http.expectOne(`${workLedgerApiBaseUrl}/api/tenants`).flush([tenant]);
    expect(await populated).toEqual([tenant]);

    const empty = firstValueFrom(api.getTenant());
    http.expectOne(`${workLedgerApiBaseUrl}/api/tenants`).flush([]);
    expect(await empty).toEqual([]);
    http.verify();
  });

  it('sends the provided idempotency key and preserves validation errors', async () => {
    const api = TestBed.inject(WorkLedgerApiService);
    const http = TestBed.inject(HttpTestingController);
    const result = firstValueFrom(api.createSubmission({ templateId: 't', payloadJson: '{}' }, 'retry-key'));
    const request = http.expectOne(`${workLedgerApiBaseUrl}/api/submissions`);
    expect(request.request.headers.get('Idempotency-Key')).toBe('retry-key');
    request.flush({ errors: { payloadJson: ['Employee name is required.', 'Amount must be positive.'] } },
      { status: 400, statusText: 'Bad Request' });
    await expect(result).rejects.toMatchObject({
      status: 400, message: 'Employee name is required. Amount must be positive.'
    });
    http.verify();
  });

  it('shows conflict details and retains a fallback when none is provided', async () => {
    const api = TestBed.inject(WorkLedgerApiService);
    const http = TestBed.inject(HttpTestingController);
    const result = firstValueFrom(api.getSubmissions());
    http.expectOne(`${workLedgerApiBaseUrl}/api/submissions`).flush(
      { title: 'Concurrency conflict', detail: 'The record changed. Reload and retry.' },
      { status: 409, statusText: 'Conflict' });
    await expect(result).rejects.toMatchObject({ message: 'The record changed. Reload and retry.' });

    const fallback = firstValueFrom(api.getSubmissions());
    http.expectOne(`${workLedgerApiBaseUrl}/api/submissions`).flush(null, { status: 409, statusText: 'Conflict' });
    await expect(fallback).rejects.toMatchObject({
      message: 'Conflict. The request could not be completed due to a conflict.'
    });
    http.verify();
  });
});
