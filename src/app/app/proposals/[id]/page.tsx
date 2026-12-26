"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function ProposalEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { workspace, can, refresh } = useWorkspace();

  const proposal = workspace?.proposals.find((p) => p.id === id);
  const [activeSecId, setActiveSecId] = useState<string>("");
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [saveState, setSaveState] = useState<string>("Saved");
  const [previewAssist, setPreviewAssist] = useState<{
    preview: string;
    provenanceNote: string;
  } | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [needsOverride, setNeedsOverride] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [exportWarnings, setExportWarnings] = useState<string[] | null>(null);
  const [exportOverride, setExportOverride] = useState("");

  const [subChannel, setSubChannel] = useState("Online Grants Portal");
  const [subRef, setSubRef] = useState("");
  const [subNote, setSubNote] = useState("");
  const [subSuccess, setSubSuccess] = useState<string | null>(null);

  const currentSec =
    proposal?.sections.find((s) => s.id === activeSecId) || proposal?.sections[0];
  const draftText = currentSec ? (editedTexts[currentSec.id] ?? currentSec.content) : "";

  if (!workspace) return null;

  if (!proposal || !currentSec) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
        <h1 className="text-lg font-semibold text-slate-900">Proposal not found</h1>
        <Link href="/app/proposals" className="text-sm text-teal-700 underline">
          Back to Proposals
        </Link>
      </div>
    );
  }

  const wordCount = draftText.trim().split(/\s+/).filter(Boolean).length;
  const overLimit = currentSec.wordLimit ? wordCount > currentSec.wordLimit : false;
  const secComments = proposal.comments.filter((c) => c.sectionId === currentSec.id);

  async function saveSection(note = "Manual save") {
    setSaveState("Saving...");
    setActionError(null);
    const res = await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_section",
        sectionId: currentSec!.id,
        content: draftText,
        note,
      }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setActionError(j.error || "Save failed.");
      setSaveState("Error");
      return;
    }
    setSaveState("Saved");
    await refresh();
  }

  async function runAssist(mode: "draft_from_knowledge" | "shorten" | "check_requirements") {
    setActionError(null);
    const res = await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "generate_assist",
        sectionId: currentSec!.id,
        mode,
      }),
    });
    const j = (await res.json()) as {
      preview?: string;
      provenanceNote?: string;
      error?: string;
    };
    if (!res.ok || !j.preview) {
      setActionError(j.error || "Draft assist failed.");
      return;
    }
    setPreviewAssist({
      preview: j.preview,
      provenanceNote: j.provenanceNote || "",
    });
  }

  async function submitForReview() {
    setActionError(null);
    await saveSection("Pre-review save");
    const res = await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_section_review",
        sectionId: currentSec!.id,
      }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setActionError(j.error || "Could not submit for review.");
      return;
    }
    await refresh();
  }

  async function reviewDecision(decision: "Approved" | "Changes requested") {
    setActionError(null);
    const res = await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_section",
        sectionId: currentSec!.id,
        decision,
        reviewNote,
        overrideReason: overrideReason || undefined,
      }),
    });
    const j = (await res.json()) as { error?: string; requiresOverride?: boolean };
    if (!res.ok) {
      if (j.requiresOverride) {
        setNeedsOverride(true);
      }
      setActionError(j.error || "Review action failed.");
      return;
    }
    setNeedsOverride(false);
    setOverrideReason("");
    setReviewNote("");
    await refresh();
  }

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_comment",
        sectionId: currentSec!.id,
        body: commentBody,
      }),
    });
    setCommentBody("");
    await refresh();
  }

  async function resolveComment(commentId: string) {
    await fetch(`/api/proposals/${proposal!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "resolve_comment",
        commentId,
      }),
    });
    await refresh();
  }

  async function handleExport(format: "markdown" | "json") {
    setActionError(null);
    const res = await fetch(`/api/proposals/${proposal!.id}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        format,
        overrideReason: exportOverride || undefined,
      }),
    });
    const j = (await res.json()) as {
      error?: string;
      warnings?: string[];
      requiresOverride?: boolean;
      fileName?: string;
      content?: string;
    };
    if (!res.ok) {
      if (j.requiresOverride && j.warnings) {
        setExportWarnings(j.warnings);
      }
      setActionError(j.error || "Export blocked.");
      return;
    }
    setExportWarnings(null);
    setExportOverride("");
    if (j.content && j.fileName) {
      const blob = new Blob([j.content], { type: "text/plain;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = j.fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
    await refresh();
  }

  async function handleRecordSubmission(e: React.FormEvent) {
    e.preventDefault();
    setActionError(null);
    setSubSuccess(null);
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        opportunityId: proposal!.opportunityId,
        proposalId: proposal!.id,
        channel: subChannel,
        referenceNumber: subRef,
        receiptNote: subNote,
      }),
    });
    const j = (await res.json()) as { error?: string; submission?: { referenceNumber: string } };
    if (!res.ok) {
      setActionError(j.error || "Could not record submission.");
      return;
    }
    setSubSuccess(`Submission recorded (${j.submission?.referenceNumber}).`);
    setSubRef("");
    setSubNote("");
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <StatusBadge label={proposal.status} />
            <span className="text-xs text-slate-500">Human review required before external use</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1">
            {proposal.title}
          </h1>
        </div>
        {can("proposal:export") && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExport("markdown")}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              Export Markdown Package
            </button>
            <button
              type="button"
              onClick={() => void handleExport("json")}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              Export JSON Bundle
            </button>
          </div>
        )}
      </div>

      {actionError && (
        <div role="alert" className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {actionError}
        </div>
      )}

      {exportWarnings && (
        <div className="p-4 rounded-md bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-900">
          <div className="font-semibold">Export Completeness Warnings</div>
          <ul className="list-disc pl-4">
            {exportWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <input
              type="text"
              value={exportOverride}
              onChange={(e) => setExportOverride(e.target.value)}
              placeholder="Enter authorized override reason to export draft..."
              className="flex-1 min-w-[220px] rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            />
            <button
              type="button"
              onClick={() => void handleExport("markdown")}
              className="rounded bg-amber-800 text-white px-3 py-1.5 font-medium"
            >
              Confirm Override &amp; Export
            </button>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Section Outline */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="text-xs font-semibold uppercase text-slate-500 px-1">Sections</div>
          {proposal.sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setActiveSecId(s.id);
                setPreviewAssist(null);
              }}
              className={`w-full text-left p-3 rounded-md border text-xs space-y-1 transition-colors ${
                s.id === currentSec.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="font-medium">{s.title}</div>
              <div className="flex items-center justify-between">
                <span className={s.id === currentSec.id ? "text-slate-300" : "text-slate-500"}>
                  v{s.versions.length}
                </span>
                <StatusBadge label={s.reviewState} />
              </div>
            </button>
          ))}
        </aside>

        {/* Active Section Editor */}
        <div className="lg:col-span-9 space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{currentSec.title}</h2>
                <div className="text-xs text-slate-500 font-mono">
                  Words: {wordCount}
                  {currentSec.wordLimit ? ` / ${currentSec.wordLimit} limit` : ""}
                  {overLimit ? " (EXCEEDS LIMIT)" : ""} | Status: {saveState}
                </div>
              </div>
              <StatusBadge label={currentSec.reviewState} />
            </div>

            {can("proposal:edit") && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void runAssist("draft_from_knowledge")}
                  className="rounded border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100"
                >
                  Draft from Approved Knowledge
                </button>
                <button
                  type="button"
                  onClick={() => void runAssist("shorten")}
                  className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  Shorten (~35%)
                </button>
                <button
                  type="button"
                  onClick={() => void runAssist("check_requirements")}
                  className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  Check Linked Requirements
                </button>
              </div>
            )}

            {previewAssist && (
              <div className="p-4 rounded-md bg-slate-50 border border-teal-300 space-y-2 text-xs">
                <div className="font-semibold text-teal-900">
                  Preview Assist Output ({previewAssist.provenanceNote})
                </div>
                <pre className="whitespace-pre-wrap font-sans text-slate-800 bg-white p-3 rounded border border-slate-200 max-h-56 overflow-y-auto">
                  {previewAssist.preview}
                </pre>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditedTexts((prev) => ({
                        ...prev,
                        [currentSec.id]: previewAssist.preview,
                      }));
                      setPreviewAssist(null);
                      setSaveState("Unsaved changes");
                    }}
                    className="rounded bg-teal-700 text-white px-3 py-1.5 font-medium"
                  >
                    Apply to Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewAssist(null)}
                    className="rounded border border-slate-300 px-3 py-1.5 text-slate-700"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="sec-editor" className="sr-only">
                Section Content
              </label>
              <textarea
                id="sec-editor"
                rows={12}
                readOnly={!can("proposal:edit")}
                value={draftText}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditedTexts((prev) => ({ ...prev, [currentSec.id]: val }));
                  setSaveState("Unsaved changes");
                }}
                className="w-full rounded-md border border-slate-300 p-3 text-sm leading-relaxed font-sans"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {can("proposal:edit") && (
                  <button
                    type="button"
                    onClick={() => void saveSection()}
                    className="rounded-md bg-slate-900 text-white px-4 py-2 text-xs font-medium hover:bg-slate-800"
                  >
                    Save Revision
                  </button>
                )}
                {can("proposal:submit_review") && (
                  <button
                    type="button"
                    onClick={() => void submitForReview()}
                    className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
                  >
                    Submit Section for Review
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Reviewer Approval Panel */}
          {can("proposal:approve") && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Reviewer Decision Checkpoint
              </h3>
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Reviewer note or requested changes explanation..."
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
              />
              {needsOverride && (
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Mandatory requirements unresolved: enter explicit override reason..."
                  className="w-full rounded border border-amber-400 bg-amber-50 px-3 py-2 text-xs"
                />
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void reviewDecision("Approved")}
                  className="rounded bg-emerald-700 text-white px-4 py-2 text-xs font-medium hover:bg-emerald-800"
                >
                  Approve Section
                </button>
                <button
                  type="button"
                  onClick={() => void reviewDecision("Changes requested")}
                  className="rounded bg-amber-700 text-white px-4 py-2 text-xs font-medium hover:bg-amber-800"
                >
                  Request Changes
                </button>
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Section Review Comments ({secComments.length})
            </h3>
            {secComments.map((c) => (
              <div
                key={c.id}
                className={`p-3 rounded border text-xs flex items-start justify-between gap-3 ${
                  c.resolved ? "bg-slate-50 border-slate-200 opacity-75" : "bg-amber-50 border-amber-200"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900">
                    {c.authorName} ({c.role})
                  </div>
                  <p className="text-slate-700">{c.body}</p>
                </div>
                {!c.resolved && (
                  <button
                    type="button"
                    onClick={() => void resolveComment(c.id)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 shrink-0"
                  >
                    Resolve
                  </button>
                )}
              </div>
            ))}
            <form onSubmit={(e) => void addComment(e)} className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add review comment..."
                className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded bg-slate-900 text-white px-3.5 py-1.5 text-xs font-medium"
              >
                Comment
              </button>
            </form>
          </div>

          {/* Manual Submission Record */}
          {can("opportunity:transition_submit") && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Manual External Submission Record
              </h3>
              <p className="text-xs text-slate-600">
                GrantPilot AI does not submit to external portals automatically. After submitting
                your exported package, record the confirmation reference here.
              </p>
              {subSuccess && (
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  {subSuccess}
                </div>
              )}
              <form onSubmit={(e) => void handleRecordSubmission(e)} className="grid sm:grid-cols-3 gap-2">
                <input
                  required
                  value={subChannel}
                  onChange={(e) => setSubChannel(e.target.value)}
                  placeholder="Submission channel"
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  value={subRef}
                  onChange={(e) => setSubRef(e.target.value)}
                  placeholder="Confirmation / Reference #"
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded bg-teal-700 text-white px-3 py-1.5 text-xs font-medium hover:bg-teal-800"
                >
                  Confirm &amp; Record Submission
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
