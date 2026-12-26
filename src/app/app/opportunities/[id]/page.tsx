"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { computeReadiness } from "@/lib/readiness";
import { StructuredExtractionOutput } from "@/lib/extraction";
import { EligibilityStatus, OpportunityStatus } from "@/lib/types";

export default function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { workspace, can, refresh } = useWorkspace();

  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [suggestedReqs, setSuggestedReqs] = useState<
    StructuredExtractionOutput["suggestedRequirements"]
  >([]);
  const [confirmingReqs, setConfirmingReqs] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [creatingProposal, setCreatingProposal] = useState(false);

  if (!workspace) return null;

  const opp = workspace.opportunities.find((o) => o.id === id);
  if (!opp) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900">Opportunity not found</h1>
        <Link href="/app/opportunities" className="text-sm text-teal-700 underline">
          Back to Opportunities
        </Link>
      </div>
    );
  }

  const docs = workspace.documents.filter((d) => d.opportunityId === opp.id);
  const reqs = workspace.requirements.filter((r) => r.opportunityId === opp.id);
  const elig = workspace.eligibility.filter((e) => e.opportunityId === opp.id);
  const proposal = workspace.proposals.find((p) => p.opportunityId === opp.id);
  const readiness = computeReadiness(
    opp,
    workspace.requirements,
    workspace.eligibility,
    workspace.knowledge,
    proposal
  );

  async function handleFileUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) return;

    setUploadBusy(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/opportunities/${opp!.id}/upload`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        error?: string;
        document?: { fileName: string; processingStatus: string; processingNote: string };
        extraction?: StructuredExtractionOutput | null;
      };
      if (!res.ok) {
        throw new Error(json.error || "Upload failed.");
      }
      setUploadSuccess(
        `Uploaded ${json.document?.fileName}: ${json.document?.processingStatus} (${json.document?.processingNote})`
      );
      if (json.extraction?.suggestedRequirements?.length) {
        setSuggestedReqs(json.extraction.suggestedRequirements);
      }
      form.reset();
      await refresh();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadBusy(false);
    }
  }

  async function confirmSuggestedRequirements() {
    if (suggestedReqs.length === 0) return;
    setConfirmingReqs(true);
    try {
      const res = await fetch("/api/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: opp!.id,
          items: suggestedReqs,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not add requirements.");
      }
      setSuggestedReqs([]);
      await refresh();
    } finally {
      setConfirmingReqs(false);
    }
  }

  async function handleStatusChange(nextStatus: OpportunityStatus) {
    setStatusError(null);
    const res = await fetch(`/api/opportunities/${opp!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusError(json.error || "Status transition blocked.");
      return;
    }
    await refresh();
  }

  async function handleEligibilityUpdate(eligId: string, status: EligibilityStatus, note: string) {
    await fetch(`/api/eligibility/${eligId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, humanDecisionNote: note }),
    });
    await refresh();
  }

  async function handleCreateProposal() {
    setCreatingProposal(true);
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: opp!.id }),
      });
      const json = (await res.json()) as { proposal?: { id: string } };
      if (res.ok && json.proposal) {
        await refresh();
        router.push(`/app/proposals/${json.proposal.id}`);
      }
    } finally {
      setCreatingProposal(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {opp.opportunityType}
              </span>
              <StatusBadge label={opp.status} />
              <span className="text-xs text-slate-500">
                Extraction Mode: <strong>{opp.extractionMode}</strong>
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">{opp.title}</h1>
            <p className="text-sm text-slate-600">
              {opp.issuer} | {opp.jurisdiction} | Award: {opp.awardRange} ({opp.currency})
            </p>
            <p className="text-xs font-mono text-slate-500">
              Submission Deadline: {opp.submissionDeadline} ({opp.timezone})
              {opp.questionDeadline ? ` | Question Deadline: ${opp.questionDeadline}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {proposal ? (
              <Link
                href={`/app/proposals/${proposal.id}`}
                className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 min-h-[40px] inline-flex items-center"
              >
                Open Proposal Editor
              </Link>
            ) : (
              can("proposal:edit") && (
                <button
                  type="button"
                  onClick={() => void handleCreateProposal()}
                  disabled={creatingProposal}
                  className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 min-h-[40px]"
                >
                  {creatingProposal ? "Creating..." : "Create Proposal Draft"}
                </button>
              )
            )}
            {can("opportunity:edit") && (
              <select
                aria-label="Change opportunity workflow status"
                value={opp.status}
                onChange={(e) => void handleStatusChange(e.target.value as OpportunityStatus)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium min-h-[40px]"
              >
                {[
                  "Draft",
                  "Processing",
                  "Analysis ready",
                  "In preparation",
                  "Internal review",
                  "Approved",
                  "Submitted",
                  "Won",
                  "Lost",
                  "Withdrawn",
                ].map((s) => (
                  <option key={s} value={s}>
                    Status: {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {statusError && (
          <div role="alert" className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {statusError}
          </div>
        )}

        <p className="text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
          {opp.summary}
        </p>
      </div>

      {/* Readiness & Document Upload */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Document Intake (PDF, DOCX, TXT, MD)
            </h2>
            <span className="text-xs text-slate-500">Max 10 MB</span>
          </div>
          {can("document:upload") ? (
            <form onSubmit={(e) => void handleFileUpload(e)} className="space-y-3">
              <label htmlFor="doc-upload" className="block text-xs font-medium text-slate-700">
                Upload RFP, grant notice, or addendum
              </label>
              <input
                id="doc-upload"
                name="file"
                type="file"
                accept=".pdf,.docx,.txt,.md"
                required
                className="block w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-slate-50 hover:file:bg-slate-100"
              />
              <button
                type="submit"
                disabled={uploadBusy}
                className="rounded-md bg-slate-900 text-white px-4 py-2 text-xs font-medium hover:bg-slate-800 disabled:opacity-60 min-h-[38px]"
              >
                {uploadBusy ? "Processing document..." : "Upload & Extract"}
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">
              Document upload requires Proposal Manager or Administrator role.
            </p>
          )}

          {uploadError && (
            <div role="alert" className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              {uploadSuccess}
            </div>
          )}

          {suggestedReqs.length > 0 && (
            <div className="p-4 rounded-md bg-teal-50 border border-teal-200 space-y-3">
              <div className="text-xs font-semibold text-teal-900">
                {suggestedReqs.length} Suggested Requirements Extracted — Confirm Bulk Creation
              </div>
              <ul className="space-y-1 text-xs text-teal-800 max-h-40 overflow-y-auto">
                {suggestedReqs.map((sr, i) => (
                  <li key={i}>
                    • <strong>[{sr.classification}]</strong> {sr.title} ({sr.sourceRef})
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void confirmSuggestedRequirements()}
                  disabled={confirmingReqs}
                  className="rounded bg-teal-700 text-white px-3 py-1.5 text-xs font-medium hover:bg-teal-800"
                >
                  {confirmingReqs ? "Adding..." : "Add to Compliance Matrix"}
                </button>
                <button
                  type="button"
                  onClick={() => setSuggestedReqs([])}
                  className="rounded border border-teal-300 px-3 py-1.5 text-xs text-teal-900"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Uploaded Source Documents ({docs.length})
            </div>
            {docs.map((d) => (
              <div key={d.id} className="p-3 rounded border border-slate-200 bg-slate-50 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900 truncate">{d.fileName}</span>
                  <StatusBadge label={d.processingStatus} />
                </div>
                <div className="text-slate-600">{d.processingNote}</div>
                {d.unparsedFlags.length > 0 && (
                  <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 mt-1">
                    {d.unparsedFlags.join(" ")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Readiness Summary */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Explainable Readiness</h2>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-semibold text-slate-900">
                {readiness.overallScore}/100
              </span>
              <StatusBadge label={readiness.state} />
            </div>
          </div>
          <p className="text-xs text-slate-600">{readiness.methodologyNote}</p>
          <div className="space-y-2.5">
            {readiness.factors.map((f) => (
              <div key={f.id} className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-800">
                    {f.label} ({f.weight}%)
                  </span>
                  <span className="font-mono text-slate-700">{f.score}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded overflow-hidden">
                  <div
                    className={`h-full ${
                      f.status === "Pass"
                        ? "bg-emerald-600"
                        : f.status === "Warning"
                        ? "bg-amber-500"
                        : "bg-rose-600"
                    }`}
                    style={{ width: `${f.score}%` }}
                  />
                </div>
                <div className="text-slate-500">{f.explanation}</div>
              </div>
            ))}
          </div>
          {readiness.blockers.length > 0 && (
            <div className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
              <div className="font-semibold">Blockers</div>
              {readiness.blockers.map((b, i) => (
                <div key={i}>• {b}</div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Extracted Fields & Risks */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Extracted Fields &amp; Source Provenance
          </h2>
          {opp.extractedFields.length === 0 ? (
            <p className="text-xs text-slate-500">
              No extracted fields yet. Upload a document above to extract structured metadata.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {opp.extractedFields.map((f) => (
                <div key={f.key} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{f.label}</span>
                    <StatusBadge label={f.confidence} />
                  </div>
                  <div className="text-slate-800">{f.userCorrectedValue || f.value}</div>
                  <div className="text-slate-500 font-mono">
                    Ref: {f.sourceRef} | {f.isAiInterpretation ? "AI interpretation" : "Source fact"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Risks, Ambiguities &amp; Evaluation Criteria
          </h2>
          {opp.risksAndAmbiguities.length > 0 && (
            <ul className="space-y-2 text-xs text-amber-900">
              {opp.risksAndAmbiguities.map((r, i) => (
                <li key={i} className="p-2.5 rounded bg-amber-50 border border-amber-200">
                  {r}
                </li>
              ))}
            </ul>
          )}
          {opp.evaluationCriteria.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Stated Evaluation Criteria</div>
              {opp.evaluationCriteria.map((c, i) => (
                <div key={i} className="flex justify-between text-xs border-b border-slate-100 pb-1.5">
                  <span>{c.criterion}</span>
                  <span className="font-mono font-semibold">{c.weight}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Compliance & Eligibility Snapshot */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Compliance Matrix ({reqs.length} items)
          </h2>
          <Link href="/app/requirements" className="text-xs font-medium text-teal-700 hover:underline">
            Manage Full Matrix
          </Link>
        </div>
        {reqs.length === 0 ? (
          <p className="text-xs text-slate-500">No requirements added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Requirement</th>
                  <th className="py-2 pr-3">Class</th>
                  <th className="py-2 pr-3">Source Ref</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reqs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-mono font-semibold">{r.code}</td>
                    <td className="py-2 pr-3 text-slate-900">{r.title}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge label={r.classification} />
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-500">{r.sourceRef}</td>
                    <td className="py-2">
                      <StatusBadge label={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {elig.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Eligibility Checklist (Human Decision Required)
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {elig.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-medium text-slate-900">{item.criterion}</div>
                  <div className="text-slate-500">
                    Ref: {item.sourceRef} | Evidence: {item.organizationEvidence}
                  </div>
                  {item.humanDecisionNote && (
                    <div className="text-slate-700">Note: {item.humanDecisionNote}</div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {can("requirement:edit") ? (
                    <select
                      aria-label={`Eligibility status for ${item.criterion}`}
                      value={item.status}
                      onChange={(e) =>
                        void handleEligibilityUpdate(
                          item.id,
                          e.target.value as EligibilityStatus,
                          item.humanDecisionNote
                        )
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-xs bg-white"
                    >
                      <option value="Likely meets">Likely meets</option>
                      <option value="Likely does not meet">Likely does not meet</option>
                      <option value="Unknown">Unknown</option>
                      <option value="Needs expert review">Needs expert review</option>
                    </select>
                  ) : (
                    <StatusBadge label={item.status} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
