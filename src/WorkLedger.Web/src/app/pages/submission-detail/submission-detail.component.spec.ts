import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import {
  SubmissionResponse,
  SubmissionStatus,
  TransitionSubmissionRequest
} from '../../core/models';
import { RoleService } from '../../services/role.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { SubmissionDetailComponent } from './submission-detail.component';
import { AuthService } from '../../services/auth.service';

describe('SubmissionDetailComponent', () => {
  const submission: SubmissionResponse = {
    id: 'submission-1',
    tenantId: 'tenant-1',
    templateId: 'template-1',
    createdByUserId: 'user-1',
    createdByEmail: 'creator@example.com',
    status: SubmissionStatus.Draft,
    payloadJson: JSON.stringify({
      vendor: 'google',
      description: 'SUBSCIPTION',
      costCenter: 'USA',
      quantity: '1',
      estimatedTotal: '150',
      neededBy: '10TH JAN'
    }),
    createdAt: '2026-12-23T00:21:32.5807155+00:00',
    updatedAt: '2026-12-23T00:21:32.5807155+00:00'
  };

  const apiServiceMock = {
    getSubmission: vi.fn(() => of(submission)),
    getSubmissionAudit: vi.fn(() => of([])),
    transitionSubmission: vi.fn(
      (_id: string, request: TransitionSubmissionRequest) =>
        of({ ...submission, status: request.targetStatus })
    ),
    updateDraftSubmission: vi.fn(
      (_id: string, request: { payloadJson: string }) =>
        of({ ...submission, status: SubmissionStatus.Draft, payloadJson: request.payloadJson })
    )
  };
  const roleServiceMock = {
    canTransition: vi.fn(() => true),
    canWrite: vi.fn(() => false)
  };
  const authServiceMock = { account: vi.fn(() => ({ actorUserId: 'user-1' })) };

  beforeEach(async () => {
    apiServiceMock.getSubmission.mockReturnValue(of(submission));
    apiServiceMock.getSubmissionAudit.mockReturnValue(of([]));
    apiServiceMock.transitionSubmission.mockImplementation(
      (_id, request) => of({ ...submission, status: request.targetStatus })
    );
    roleServiceMock.canTransition.mockReturnValue(true);
    roleServiceMock.canWrite.mockReturnValue(false);

    await TestBed.configureTestingModule({
      imports: [SubmissionDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => submission.id } } }
        },
        { provide: WorkLedgerApiService, useValue: apiServiceMock },
        { provide: RoleService, useValue: roleServiceMock },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();
  });

  it('renders every field from the submission payload', () => {
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();

    const content = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(content).toContain('Vendor');
    expect(content).toContain('google');
    expect(content).toContain('Description');
    expect(content).toContain('SUBSCIPTION');
    expect(content).toContain('Cost Center');
    expect(content).toContain('Estimated Total');
    expect(content).toContain('Needed By');
    expect(content).toContain('creator@example.com');
  });

  it('falls back to the creator ID when an email is unavailable', () => {
    apiServiceMock.getSubmission.mockReturnValueOnce(
      of({ ...submission, createdByEmail: null })
    );
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();

    const content = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(content).toContain('user-1');
    expect(content).toContain('Email unavailable for this record');
  });

  it('shows role-authorized actions and sends the selected transition', () => {
    roleServiceMock.canTransition.mockReturnValue(false);
    roleServiceMock.canWrite.mockReturnValue(true);
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(component.getAvailableTransitions()).toEqual([
      { targetStatus: SubmissionStatus.Submitted, label: 'Submit for review' }
    ]);

    component.transitionReason = 'Ready for review';
    component.transitionTo(SubmissionStatus.Submitted);

    expect(apiServiceMock.transitionSubmission).toHaveBeenCalledWith(submission.id, {
      targetStatus: SubmissionStatus.Submitted,
      reason: 'Ready for review'
    });
    expect(component.submission?.status).toBe(SubmissionStatus.Submitted);
  });

  it('does not offer or send transitions to a role without transition permission', () => {
    roleServiceMock.canTransition.mockReturnValue(false);
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(component.getAvailableTransitions()).toEqual([]);
    component.transitionTo(SubmissionStatus.Submitted);
    expect(apiServiceMock.transitionSubmission).not.toHaveBeenCalled();
  });

  it('explains that a reviewer cannot review their own submission', () => {
    const ownedSubmission = {
      ...submission,
      createdByUserId: 'USER-1',
      status: SubmissionStatus.InReview
    };
    apiServiceMock.getSubmission.mockReturnValueOnce(of(ownedSubmission));
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(component.getAvailableTransitions()).toEqual([]);
    expect(component.isSelfReviewBlocked()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'You created this submission. Another reviewer must make the decision.'
    );

    component.transitionTo(SubmissionStatus.Approved);
    expect(apiServiceMock.transitionSubmission).not.toHaveBeenCalled();
  });

  it('shows an on-screen error when the API rejects a review with 403', () => {
    apiServiceMock.getSubmission.mockReturnValueOnce(of({
      ...submission,
      createdByUserId: 'another-user',
      status: SubmissionStatus.InReview
    }));
    apiServiceMock.transitionSubmission.mockReturnValueOnce(
      throwError(() => ({
        status: 403,
        message: 'Forbidden. You do not have permission to perform this action.'
      }))
    );
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();

    fixture.componentInstance.transitionTo(SubmissionStatus.Approved);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Forbidden. You do not have permission to perform this action.'
    );
  });

  it('lets a writer submit only their own draft', () => {
    roleServiceMock.canTransition.mockReturnValue(false);
    roleServiceMock.canWrite.mockReturnValue(true);
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.getAvailableTransitions()[0]?.targetStatus).toBe(SubmissionStatus.Submitted);
    fixture.componentInstance.submission = { ...submission, createdByUserId: 'someone-else' };
    expect(fixture.componentInstance.getAvailableTransitions()).toEqual([]);
  });

  it('distinguishes an audit loading failure from an empty history', () => {
    apiServiceMock.getSubmissionAudit.mockReturnValueOnce(throwError(() => new Error('unavailable')));
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Could not load the activity timeline');
    expect(text).not.toContain('No activity recorded yet');
  });

  it('lets the owner correct and reopen a rejected submission', () => {
    roleServiceMock.canTransition.mockReturnValue(false);
    roleServiceMock.canWrite.mockReturnValue(true);
    const rejected = { ...submission, status: SubmissionStatus.Rejected };
    apiServiceMock.getSubmission.mockReturnValueOnce(of(rejected));
    const fixture = TestBed.createComponent(SubmissionDetailComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const correctedPayloadJson = JSON.stringify({ ...JSON.parse(submission.payloadJson), quantity: '2' });
    component.draftPayloadJson = correctedPayloadJson;

    expect(component.canCorrectSubmission()).toBe(true);
    component.saveCorrection();

    expect(apiServiceMock.updateDraftSubmission).toHaveBeenCalledWith(
      submission.id,
      { payloadJson: correctedPayloadJson }
    );
    expect(component.submission?.status).toBe(SubmissionStatus.Draft);
    expect(component.submission?.payloadJson).toBe(correctedPayloadJson);
  });
});
