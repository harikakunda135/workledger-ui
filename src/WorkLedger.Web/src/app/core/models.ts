export interface TenantResponse {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface CreateTenantRequest {
  name: string;
  slug: string;
}

export interface TemplateResponse {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  schemaJson: string;
  isActive: boolean;
}

export interface CreateTemplateRequest {
  code: string;
  name: string;
  schemaJson: string;
  isActive: boolean;
}

export enum SubmissionStatus {
  Draft = 0,
  Submitted = 1,
  InReview = 2,
  Approved = 3,
  Rejected = 4
}

export interface SubmissionResponse {
  id: string;
  tenantId: string;
  templateId: string;
  createdByUserId: string;
  createdByEmail?: string | null;
  status: SubmissionStatus | number;
  payloadJson: string;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubmissionRequest {
  templateId: string;
  payloadJson: string;
}

export interface UpdateDraftSubmissionRequest {
  payloadJson: string;
}

export interface TransitionSubmissionRequest {
  targetStatus: SubmissionStatus;
  reason?: string;
}

export interface AuditEventResponse {
  id: number;
  tenantId: string;
  entityType: string;
  entityId: string;
  action: string;
  actorUserId: string;
  summaryJson?: string;
  occurredAt: string;
}

export interface ApiErrorResponse {
  status?: number;
  message?: string;
  detail?: string;
  error?: string;
}
