import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import {
  SubmissionResponse,
  SubmissionStatus,
  TransitionSubmissionRequest
} from '../../core/models';
import { RoleService } from '../../services/role.service';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { SubmissionDetailComponent } from './submission-detail.component';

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
    )
  };
  const roleServiceMock = {
    canTransition: vi.fn(() => true)
  };

  beforeEach(async () => {
    apiServiceMock.getSubmission.mockReturnValue(of(submission));
    apiServiceMock.getSubmissionAudit.mockReturnValue(of([]));
    apiServiceMock.transitionSubmission.mockImplementation(
      (_id, request) => of({ ...submission, status: request.targetStatus })
    );
    roleServiceMock.canTransition.mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [SubmissionDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => submission.id } } }
        },
        { provide: WorkLedgerApiService, useValue: apiServiceMock },
        { provide: RoleService, useValue: roleServiceMock }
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
});
