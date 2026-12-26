"use client";

import React, { useMemo, useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";

export default function AuditLogPage() {
  const { workspace, can } = useWorkspace();
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const filtered = useMemo(() => {
    if (!workspace) return [];
    const q = search.toLowerCase();
    return workspace.audit.filter((ev) => {
      const mSearch =
        !q ||
        ev.actorName.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q);
      const mAction = actionFilter === "all" || ev.action.startsWith(actionFilter);
      return mSearch && mAction;
    });
  }, [workspace, search, actionFilter]);

  if (!workspace) return null;

  if (!can("admin:view_audit")) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 space-y-2">
        <h1 className="text-lg font-semibold text-amber-900">Audit Log Restricted</h1>
        <p className="text-sm text-amber-800">
          Only the <strong>Administrator</strong> role can inspect the full workspace audit log.
          Use the role switcher in the header to test Administrator access.
        </p>
      </div>
    );
  }

  function exportAuditJson() {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grantpilot-audit-log.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Workspace Audit Log</h1>
          <p className="text-sm text-slate-600">
            Traceable history of uploads, edits, approvals, exports, and role changes.
          </p>
        </div>
        <button
          type="button"
          onClick={exportAuditJson}
          className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          Export Audit JSON
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="aud-search" className="block text-xs font-medium text-slate-700 mb-1">
            Search Events
          </label>
          <input
            id="aud-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Actor, action, summary..."
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="aud-prefix" className="block text-xs font-medium text-slate-700 mb-1">
            Entity Domain
          </label>
          <select
            id="aud-prefix"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All domains</option>
            <option value="opportunity.">Opportunities</option>
            <option value="document.">Documents</option>
            <option value="requirement.">Requirements</option>
            <option value="proposal.">Proposals &amp; Reviews</option>
            <option value="admin.">Admin &amp; Roles</option>
            <option value="session.">Session</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((ev) => (
              <tr key={ev.id}>
                <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                  {ev.timestamp.replace("T", " ").slice(0, 19)}
                </td>
                <td className="py-2.5 px-4 font-medium text-slate-900">
                  {ev.actorName} ({ev.actorRole})
                </td>
                <td className="py-2.5 px-4 font-mono text-teal-800">{ev.action}</td>
                <td className="py-2.5 px-4 text-slate-700">{ev.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
