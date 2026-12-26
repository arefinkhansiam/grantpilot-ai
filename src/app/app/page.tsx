"use client";

import React from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { computeReadiness } from "@/lib/readiness";

export default function WorkspaceOverviewPage() {
  const { workspace, roleInfo, can } = useWorkspace();
  if (!workspace) return null;

  const activeOpps = workspace.opportunities.filter(
    (o) => !["Won", "Lost", "Withdrawn"].includes(o.status)
  );
  const proposalsInProgress = workspace.proposals.filter(
    (p) => p.status !== "Approved"
  );
  const outstandingReqs = workspace.requirements.filter(
    (r) => r.status !== "Satisfied" && r.status !== "Not applicable"
  );
  const openTasks = workspace.tasks.filter((t) => t.status !== "Done");

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-mono text-teal-700 font-medium">
            DEMO WORKSPACE | {roleInfo.label.toUpperCase()}
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            Proposal Operations Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {can("opportunity:create") && (
            <Link
              href="/app/opportunities/new"
              className="inline-flex items-center justify-center rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800 min-h-[40px]"
            >
              Add Opportunity
            </Link>
          )}
          <Link
            href="/app/knowledge"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[40px]"
          >
            Knowledge Library
          </Link>
          <Link
            href="/app/tasks"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[40px]"
          >
            View Tasks
          </Link>
        </div>
      </div>

      {/* KPIs from stored/demo data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Active Opportunities [Demo]</div>
          <div className="text-2xl font-semibold font-mono text-slate-900 mt-1">
            {activeOpps.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Proposals In Progress [Demo]</div>
          <div className="text-2xl font-semibold font-mono text-slate-900 mt-1">
            {proposalsInProgress.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Outstanding Requirements</div>
          <div className="text-2xl font-semibold font-mono text-amber-700 mt-1">
            {outstandingReqs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Open Tasks</div>
          <div className="text-2xl font-semibold font-mono text-slate-900 mt-1">
            {openTasks.length}
          </div>
        </div>
      </div>

      {/* Opportunities + Readiness */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Active Opportunities &amp; Deadlines
            </h2>
            <Link href="/app/opportunities" className="text-xs text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {workspace.opportunities.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No opportunities yet. Create one to start intake.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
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
                  <div key={opp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <Link
                        href={`/app/opportunities/${opp.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-teal-700 block truncate"
                      >
                        {opp.title}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {opp.issuer} | Due {opp.submissionDeadline.slice(0, 10)} ({opp.timezone})
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-slate-700">
                        {readiness.overallScore}% ready
                      </span>
                      <StatusBadge label={opp.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Audit Activity */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Workspace Activity</h2>
            {can("admin:view_audit") && (
              <Link href="/app/audit" className="text-xs text-teal-700 hover:underline">
                Audit log
              </Link>
            )}
          </div>
          {workspace.audit.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No recorded events yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {workspace.audit.slice(0, 6).map((ev) => (
                <div key={ev.id} className="p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{ev.actorName}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {ev.timestamp.slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-slate-600">{ev.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
