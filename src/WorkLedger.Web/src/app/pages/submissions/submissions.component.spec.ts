import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import { SubmissionResponse, SubmissionStatus } from '../../core/models';
import { RoleService } from '../../services/role.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { SubmissionsComponent } from './submissions.component';

describe('SubmissionsComponent filters', () => {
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
