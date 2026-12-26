"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function ProposalsListPage() {
  const router = useRouter();
  const { workspace, can, refresh } = useWorkspace();
  const [selectedOpp, setSelectedOpp] = useState("");
  const [creating, setCreating] = useState(false);

  if (!workspace) return null;

  async function handleCreate() {
    const oppId = selectedOpp || workspace!.opportunities[0]?.id;
    if (!oppId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: oppId }),
      });
      const json = (await res.json()) as { proposal?: { id: string } };
      if (res.ok && json.proposal) {
        await refresh();
        router.push(`/app/proposals/${json.proposal.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Proposals</h1>
          <p className="text-sm text-slate-600">
            Draft, review, and export grounded proposal packages.
          </p>
        </div>
        {can("proposal:edit") && workspace.opportunities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Opportunity for new proposal"
              value={selectedOpp || workspace.opportunities[0]?.id || ""}
              onChange={(e) => setSelectedOpp(e.target.value)}
              className="rounded-md border border-slate-300 px-3 py-2 text-xs bg-white max-w-xs"
            >
              {workspace.opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={creating}
              className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
            >
              {creating ? "Creating..." : "Create Proposal"}
            </button>
          </div>
        )}
      </div>

      {workspace.proposals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
          No proposals created yet. Select an opportunity above to generate a grounded outline.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {workspace.proposals.map((p) => {
            const opp = workspace.opportunities.find((o) => o.id === p.opportunityId);
            const approvedCount = p.sections.filter((s) => s.reviewState === "Approved").length;
            return (
              <div key={p.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/app/proposals/${p.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-teal-700"
                    >
                      {p.title}
                    </Link>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Opportunity: {opp?.title || p.opportunityId}
                    </div>
                  </div>
                  <StatusBadge label={p.status} />
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                  <span>
                    Sections Approved: {approvedCount} / {p.sections.length}
                  </span>
                  <span>
                    Open Comments: {p.comments.filter((c) => !c.resolved).length}
                  </span>
                </div>
                <div>
                  <Link
                    href={`/app/proposals/${p.id}`}
                    className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Open Editor &amp; Review
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
