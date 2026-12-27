import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SubmissionStatus } from '../core/models';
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
    }));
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
});
