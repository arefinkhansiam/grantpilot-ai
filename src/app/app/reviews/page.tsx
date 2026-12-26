"use client";

import React from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function ReviewsQueuePage() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;

  const reviewItems = workspace.proposals.flatMap((p) =>
    p.sections
      .filter((s) => s.reviewState === "In review" || s.reviewState === "Changes requested")
      .map((s) => ({ proposal: p, section: s }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Review Queue</h1>
        <p className="text-sm text-slate-600">
          Proposal sections awaiting approval or revision.
        </p>
      </div>

      {reviewItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
          No sections currently pending review.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {reviewItems.map(({ proposal, section }) => (
            <div key={section.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">{proposal.title}</div>
                <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                {section.reviewNote && (
                  <div className="text-xs text-slate-600">Last note: {section.reviewNote}</div>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge label={section.reviewState} />
                <Link
                  href={`/app/proposals/${proposal.id}`}
                  className="rounded-md bg-slate-900 text-white px-3 py-1.5 text-xs font-medium hover:bg-slate-800"
                >
                  Open Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
