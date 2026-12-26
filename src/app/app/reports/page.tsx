"use client";

import React from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { computeReadiness } from "@/lib/readiness";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function ReportsPage() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Readiness &amp; Submission Reports
        </h1>
        <p className="text-sm text-slate-600">
          Explainable readiness breakdown, export history, and recorded external submissions.
        </p>
      </div>

      <div className="space-y-4">
        {workspace.opportunities.map((opp) => {
          const proposal = workspace.proposals.find((p) => p.opportunityId === opp.id);
          const readiness = computeReadiness(
            opp,
            workspace.requirements,
            workspace.eligibility,
            workspace.knowledge,
            proposal
          );
          return (
            <div key={opp.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Link
                    href={`/app/opportunities/${opp.id}`}
                    className="text-base font-semibold text-slate-900 hover:text-teal-700"
                  >
                    {opp.title}
                  </Link>
                  <div className="text-xs text-slate-500">{readiness.methodologyNote}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-lg font-semibold">
                    {readiness.overallScore}/100
                  </span>
                  <StatusBadge label={readiness.state} />
                </div>
              </div>

              {readiness.factors.length > 0 && (
                <div className="grid sm:grid-cols-5 gap-3 text-xs">
                  {readiness.factors.map((f) => (
                    <div key={f.id} className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-medium text-slate-800">{f.label}</div>
                      <div className="font-mono text-sm font-semibold text-slate-900">
                        {f.score}% (wt {f.weight}%)
                      </div>
                      <div className="text-slate-500">{f.explanation}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Export History ({workspace.exports.length})
          </h2>
          {workspace.exports.length === 0 ? (
            <p className="text-xs text-slate-500">No packages exported in this session yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {workspace.exports.map((ex) => (
                <li key={ex.id} className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="font-medium text-slate-900">
                    {ex.format.toUpperCase()} export by {ex.exportedBy}
                  </div>
                  <div className="text-slate-500 font-mono">{ex.exportedAt}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Submission Records ({workspace.submissions.length})
          </h2>
          {workspace.submissions.length === 0 ? (
            <p className="text-xs text-slate-500">No external submissions recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {workspace.submissions.map((sub) => (
                <li key={sub.id} className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="font-medium text-slate-900">
                    Ref #{sub.referenceNumber} ({sub.channel})
                  </div>
                  <div className="text-slate-500">
                    Recorded by {sub.recordedBy} on {sub.submittedAt.slice(0, 10)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
