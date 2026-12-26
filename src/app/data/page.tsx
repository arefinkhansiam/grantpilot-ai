import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function DataModelPage() {
  const entities = [
    "WorkspaceSettings & TeamMember",
    "Opportunity (status workflow, extractedFields, evaluationCriteria)",
    "SourceDocument (immutable original metadata, extractedText, unparsedFlags)",
    "RequirementItem (category, classification, sourceRef, linkedTaskId, linkedKnowledgeIds)",
    "EligibilityCriterion (criterion, sourceRef, humanDecisionNote)",
    "TaskItem (owner, priority, status, dependencies, scheduleWarning)",
    "KnowledgeItem (provenance, verificationState, restrictedToRoles)",
    "Proposal & ProposalSection (versions[], reviewState, comments[])",
    "ExportRecord, SubmissionRecord & AuditEvent",
  ];

  return (
    <PublicInfoLayout
      title="Data Model & Persistence"
      subtitle="Core entities stored per isolated workspace session."
    >
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-sm text-slate-700">
        <p>
          In this deployment, each visitor session is persisted to an isolated JSON store on the server (<code className="font-mono text-xs bg-slate-100 px-1">.data/sessions/&lt;sessionId&gt;.json</code>) using atomic temp-file writes.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          {entities.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    </PublicInfoLayout>
  );
}
