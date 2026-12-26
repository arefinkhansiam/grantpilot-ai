export type RoleId = "manager" | "contributor" | "reviewer" | "admin";

export type OpportunityType =
  | "grant"
  | "rfp"
  | "tender"
  | "procurement"
  | "fellowship"
  | "other";

export type OpportunityStatus =
  | "Draft"
  | "Processing"
  | "Analysis ready"
  | "In preparation"
  | "Internal review"
  | "Approved"
  | "Submitted"
  | "Won"
  | "Lost"
  | "Withdrawn";

export type RequirementCategory =
  | "Eligibility"
  | "Technical"
  | "Deliverables"
  | "Compliance"
  | "Financial"
  | "Attachments"
  | "Evaluation"
  | "General";

export type RequirementClassification =
  | "Mandatory"
  | "Scored"
  | "Informational"
  | "Unconfirmed";

export type RequirementStatus =
  | "Not started"
  | "In progress"
  | "Satisfied"
  | "Needs review"
  | "Not applicable"
  | "At risk";

export type ConfidenceLevel = "High" | "Medium" | "Low" | "Needs confirmation";

export type EligibilityStatus =
  | "Likely meets"
  | "Likely does not meet"
  | "Unknown"
  | "Needs expert review";

export type TaskStatus = "Todo" | "In progress" | "Blocked" | "Done";
export type TaskPriority = "Low" | "Medium" | "High" | "Critical";

export type KnowledgeVerificationState =
  | "Draft"
  | "Needs verification"
  | "Approved"
  | "Expired";

export type ProposalReviewState =
  | "Draft"
  | "In review"
  | "Changes requested"
  | "Approved";

export type ReadinessState =
  | "Not assessed"
  | "At risk"
  | "Needs work"
  | "Nearly ready"
  | "Ready for human approval";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  title: string;
  active: boolean;
  isDemo: boolean;
}

export interface SourceDocument {
  id: string;
  opportunityId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string;
  processingStatus: "Completed" | "Needs OCR" | "Failed";
  processingNote: string;
  pageCount: number | null;
  extractedText: string;
  unparsedFlags: string[];
  isDemo: boolean;
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  status: "Extracted" | "Not specified" | "Needs confirmation" | "Unable to extract";
  confidence: ConfidenceLevel;
  sourceRef: string;
  isAiInterpretation: boolean;
  userCorrectedValue?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  issuer: string;
  opportunityType: OpportunityType;
  customType?: string;
  jurisdiction: string;
  currency: string;
  publicationDate: string;
  questionDeadline: string;
  submissionDeadline: string;
  timezone: string;
  awardRange: string;
  duration: string;
  url: string;
  contact: string;
  status: OpportunityStatus;
  summary: string;
  extractionMode: "AI" | "Deterministic Fallback" | "Manual";
  extractedFields: ExtractedField[];
  risksAndAmbiguities: string[];
  evaluationCriteria: Array<{
    criterion: string;
    weight: string;
    sourceRef: string;
  }>;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface RequirementItem {
  id: string;
  opportunityId: string;
  code: string;
  title: string;
  description: string;
  category: RequirementCategory;
  classification: RequirementClassification;
  sourceRef: string;
  evidenceNeeded: string;
  status: RequirementStatus;
  ownerId: string;
  dueDate: string;
  notes: string;
  linkedTaskId?: string;
  linkedKnowledgeIds: string[];
  confidence: ConfidenceLevel;
  verifiedByHuman: boolean;
  isDemo: boolean;
}

export interface EligibilityCriterion {
  id: string;
  opportunityId: string;
  criterion: string;
  sourceRef: string;
  organizationEvidence: string;
  status: EligibilityStatus;
  humanDecisionNote: string;
  decidedBy?: string;
  decidedAt?: string;
  isDemo: boolean;
}

export interface TaskItem {
  id: string;
  opportunityId: string;
  requirementId?: string;
  title: string;
  description: string;
  ownerId: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  dependencies: string[];
  scheduleWarning?: string;
  comments: Array<{
    id: string;
    authorName: string;
    role: RoleId;
    body: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  category:
    | "Organization Overview"
    | "Past Projects"
    | "Team & Qualifications"
    | "Policies & Compliance"
    | "Financial & Legal"
    | "Standard Answers"
    | "Methodology";
  content: string;
  provenance: string;
  ownerId: string;
  updatedAt: string;
  expiresAt?: string;
  verificationState: KnowledgeVerificationState;
  restrictedToRoles: RoleId[];
  tags: string[];
  isDemo: boolean;
}

export interface ProposalSectionVersion {
  version: number;
  content: string;
  savedAt: string;
  savedBy: string;
  note: string;
}

export interface ProposalComment {
  id: string;
  sectionId: string;
  authorName: string;
  role: RoleId;
  body: string;
  resolved: boolean;
  createdAt: string;
}

export interface ProposalSection {
  id: string;
  title: string;
  order: number;
  content: string;
  ownerId: string;
  reviewState: ProposalReviewState;
  wordLimit?: number;
  linkedRequirementIds: string[];
  linkedKnowledgeIds: string[];
  versions: ProposalSectionVersion[];
  lastReviewedBy?: string;
  lastReviewedAt?: string;
  reviewNote?: string;
}

export interface Proposal {
  id: string;
  opportunityId: string;
  title: string;
  status: ProposalReviewState;
  sections: ProposalSection[];
  comments: ProposalComment[];
  overrideReason?: string;
  overriddenBy?: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface ExportRecord {
  id: string;
  proposalId: string;
  opportunityId: string;
  format: "markdown" | "json" | "html-print";
  exportedBy: string;
  exportedAt: string;
  warnings: string[];
  overrideReason?: string;
}

export interface SubmissionRecord {
  id: string;
  opportunityId: string;
  proposalId: string;
  submittedAt: string;
  channel: string;
  referenceNumber: string;
  receiptNote: string;
  recordedBy: string;
}

export interface AuditEvent {
  id: string;
  actorName: string;
  actorRole: RoleId;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, string>;
  timestamp: string;
}

export interface WorkspaceSettings {
  brandName: string;
  organizationName: string;
  jurisdiction: string;
  language: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  retentionDays: number;
  aiDisclosureEnabled: boolean;
}

export interface WorkspaceData {
  sessionId: string;
  isDemoWorkspace: boolean;
  settings: WorkspaceSettings;
  members: TeamMember[];
  opportunities: Opportunity[];
  documents: SourceDocument[];
  requirements: RequirementItem[];
  eligibility: EligibilityCriterion[];
  tasks: TaskItem[];
  knowledge: KnowledgeItem[];
  proposals: Proposal[];
  exports: ExportRecord[];
  submissions: SubmissionRecord[];
  audit: AuditEvent[];
  createdAt: string;
  updatedAt: string;
}
