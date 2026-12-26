# Data Model

Core TypeScript interfaces are defined in `src/lib/types.ts`:

- `WorkspaceData`: Root session container (`sessionId`, `settings`, `members`, `opportunities`, `documents`, `requirements`, `eligibility`, `tasks`, `knowledge`, `proposals`, `exports`, `submissions`, `audit`).
- `Opportunity`: Tracks title, issuer, type, jurisdiction, currency, timezone-aware deadlines, status workflow, `extractedFields`, `risksAndAmbiguities`, and `evaluationCriteria`.
- `SourceDocument`: Preserves uploaded file metadata, `processingStatus` (`Completed`, `Needs OCR`, `Failed`), `extractedText`, and `unparsedFlags`.
- `RequirementItem`: Compliance matrix row with `classification`, `category`, `sourceRef`, `status`, `ownerId`, `linkedTaskId`, `linkedKnowledgeIds`, and `verifiedByHuman`.
- `EligibilityCriterion`: Criterion with `sourceRef`, `organizationEvidence`, `status`, and `humanDecisionNote`.
- `KnowledgeItem`: Reusable evidence with `provenance`, `verificationState`, `expiresAt`, and `restrictedToRoles`.
- `Proposal` & `ProposalSection`: Versioned sections (`versions[]`), `reviewState`, and threaded `comments[]`.
- `ExportRecord` & `SubmissionRecord`: Package export history and manual external submission confirmations.
- `AuditEvent`: Actor, role, action, entity type/id, summary, and timestamp.
