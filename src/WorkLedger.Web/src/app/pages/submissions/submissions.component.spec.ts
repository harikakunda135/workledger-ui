import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { SubmissionResponse, SubmissionStatus } from '../../core/models';
import { RoleService } from '../../services/role.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { SubmissionsComponent } from './submissions.component';

describe('SubmissionsComponent filters', () => {
  it('reuses a failed request key only for the same payload and clears it after success', async () => {
    const keys: string[] = [];
    let succeed = false;
    const submission: SubmissionResponse = {
      id: 'id', tenantId: 'tenant', templateId: 'template', createdByUserId: 'user',
      status: SubmissionStatus.Draft, payloadJson: '{}', createdAt: '2026-01-01', updatedAt: '2026-01-01'
    };
    await TestBed.configureTestingModule({
      imports: [SubmissionsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
        { provide: RoleService, useValue: { canWrite: () => false } },
        { provide: WorkLedgerApiService, useValue: {
          getSubmissions: () => of([]),
          getTemplates: () => of([]),
          createSubmission: (_request: unknown, key: string) => {
            keys.push(key);
            return succeed ? of(submission) : throwError(() => ({ message: 'Network error' }));
          }
        } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(SubmissionsComponent);
    const component = fixture.componentInstance;
    const request = { templateId: 'template', payloadJson: '{}' };

    component.createSubmission(request);
    component.cancelCreate();
    component.createSubmission({ ...request, payloadJson: '{"changed":true}' });
    component.createSubmission(request);
    expect(keys[2]).toBe(keys[0]);
    expect(keys[1]).not.toBe(keys[0]);

    succeed = true;
    component.createSubmission(request);
    component.createSubmission(request);
    expect(keys[3]).toBe(keys[0]);
    expect(keys[4]).not.toBe(keys[0]);
  });

  it('applies changing approval query parameters and calculates the decided approval rate', async () => {
    const params = new BehaviorSubject(convertToParamMap({ status: 'pending' }));
    const records = [SubmissionStatus.Submitted, SubmissionStatus.InReview, SubmissionStatus.Approved, SubmissionStatus.Rejected]
      .map((status, index): SubmissionResponse => ({
        id: String(index), tenantId: 'tenant', templateId: 'template', createdByUserId: 'user',
        status, payloadJson: '{}', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
      }));
    await TestBed.configureTestingModule({
      imports: [SubmissionsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
        { provide: RoleService, useValue: { canWrite: () => false } },
        { provide: WorkLedgerApiService, useValue: {
          getSubmissions: () => of(records), getTemplates: () => of([])
        } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(SubmissionsComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.visibleSubmissions().map(item => item.status))
      .toEqual([SubmissionStatus.Submitted, SubmissionStatus.InReview]);
    expect(fixture.componentInstance.approvalRate()).toBe(50);
    params.next(convertToParamMap({ status: '3' }));
    expect(fixture.componentInstance.visibleSubmissions().map(item => item.status)).toEqual([SubmissionStatus.Approved]);
    params.next(convertToParamMap({ status: 'invalid' }));
    expect(fixture.componentInstance.visibleSubmissions()).toHaveLength(4);
  });

  it('updates the URL when the status changes so the approvals link can restore the queue', async () => {
    const records = [SubmissionStatus.Submitted, SubmissionStatus.InReview, SubmissionStatus.Approved]
      .map((status, index): SubmissionResponse => ({
        id: String(index), tenantId: 'tenant', templateId: 'template', createdByUserId: 'user',
        status, payloadJson: '{}', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
      }));
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'submissions', component: SubmissionsComponent }]),
        { provide: RoleService, useValue: { canWrite: () => false } },
        { provide: WorkLedgerApiService, useValue: {
          getSubmissions: () => of(records), getTemplates: () => of([])
        } }
      ]
    }).compileComponents();
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl('/submissions?status=pending', SubmissionsComponent);
    const select = harness.routeNativeElement!.querySelector('select')!;

    select.value = 'all';
    select.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
    expect(router.url).toBe('/submissions');
    expect(component.visibleSubmissions()).toHaveLength(3);

    await harness.navigateByUrl('/submissions?status=pending', SubmissionsComponent);
    expect(component.visibleSubmissions().map(item => item.status))
      .toEqual([SubmissionStatus.Submitted, SubmissionStatus.InReview]);
    expect(harness.routeNativeElement!.querySelector('h1')!.textContent).toContain('Approvals');
  });
});
