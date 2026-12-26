"use client";

import React, { useMemo, useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { RequirementClassification, RequirementStatus } from "@/lib/types";

export default function ComplianceMatrixPage() {
  const { workspace, can, refresh } = useWorkspace();
  const [oppFilter, setOppFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [newOppId, setNewOppId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newClass, setNewClass] = useState<RequirementClassification>("Mandatory");
  const [newSourceRef, setNewSourceRef] = useState("");
  const [newEvidence, setNewEvidence] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!workspace) return [];
    return workspace.requirements.filter((r) => {
      const q = search.toLowerCase();
      const matchOpp = oppFilter === "all" || r.opportunityId === oppFilter;
      const matchStatus = statusFilter === "all" || r.status === statusFilter;
      const matchSearch =
        !q ||
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.sourceRef.toLowerCase().includes(q);
      return matchOpp && matchStatus && matchSearch;
    });
  }, [workspace, oppFilter, statusFilter, search]);

  if (!workspace) return null;

  async function updateRequirement(
    id: string,
    patch: { status?: RequirementStatus; ownerId?: string; verifiedByHuman?: boolean }
  ) {
    setError(null);
    const res = await fetch(`/api/requirements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setError(j.error || "Update failed.");
      return;
    }
    await refresh();
  }

  async function handleAddRequirement(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const targetOpp = newOppId || workspace!.opportunities[0]?.id;
      if (!targetOpp) throw new Error("No opportunity available.");
      const res = await fetch("/api/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: targetOpp,
          items: [
            {
              title: newTitle,
              classification: newClass,
              sourceRef: newSourceRef || "Manual entry",
              evidenceNeeded: newEvidence || "TBD",
            },
          ],
        }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        throw new Error(j.error || "Failed to create requirement.");
      }
      setNewTitle("");
      setNewSourceRef("");
      setNewEvidence("");
      setShowAdd(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add requirement.");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const headers = ["Code", "Title", "Category", "Classification", "Status", "SourceRef", "EvidenceNeeded"];
    const rows = filtered.map((r) =>
      [r.code, r.title, r.category, r.classification, r.status, r.sourceRef, r.evidenceNeeded]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grantpilot-compliance-matrix.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Compliance Matrix</h1>
          <p className="text-sm text-slate-600">
            Traceable requirements linked to source pages, owners, and evidence.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 min-h-[40px]"
          >
            Export CSV
          </button>
          {can("requirement:edit") && (
            <button
              type="button"
              onClick={() => setShowAdd((p) => !p)}
              className="rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 min-h-[40px]"
            >
              {showAdd ? "Close Form" : "Add Requirement"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {showAdd && (
        <form onSubmit={(e) => void handleAddRequirement(e)} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="text-sm font-semibold text-slate-900">New Compliance Requirement</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="req-opp" className="block text-xs font-medium text-slate-700 mb-1">
                Opportunity
              </label>
              <select
                id="req-opp"
                value={newOppId || workspace.opportunities[0]?.id || ""}
                onChange={(e) => setNewOppId(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
              >
                {workspace.opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-class" className="block text-xs font-medium text-slate-700 mb-1">
                Classification
              </label>
              <select
                id="req-class"
                value={newClass}
                onChange={(e) => setNewClass(e.target.value as RequirementClassification)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
              >
                <option value="Mandatory">Mandatory</option>
                <option value="Scored">Scored</option>
                <option value="Informational">Informational</option>
                <option value="Unconfirmed">Unconfirmed</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="req-title" className="block text-xs font-medium text-slate-700 mb-1">
                Requirement Title *
              </label>
              <input
                id="req-title"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Signed Non-Collusion Affidavit"
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-src" className="block text-xs font-medium text-slate-700 mb-1">
                Source Reference
              </label>
              <input
                id="req-src"
                value={newSourceRef}
                onChange={(e) => setNewSourceRef(e.target.value)}
                placeholder="e.g., RFP p. 14, Section 7.2"
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-ev" className="block text-xs font-medium text-slate-700 mb-1">
                Evidence Needed
              </label>
              <input
                id="req-ev"
                value={newEvidence}
                onChange={(e) => setNewEvidence(e.target.value)}
                placeholder="e.g., Notarized Form B"
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
          >
            {saving ? "Saving..." : "Save Requirement"}
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="mat-search" className="block text-xs font-medium text-slate-700 mb-1">
            Search
          </label>
          <input
            id="mat-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Code, title, source..."
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="mat-opp" className="block text-xs font-medium text-slate-700 mb-1">
            Opportunity
          </label>
          <select
            id="mat-opp"
            value={oppFilter}
            onChange={(e) => setOppFilter(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All opportunities</option>
            {workspace.opportunities.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mat-status" className="block text-xs font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            id="mat-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All statuses</option>
            <option value="Not started">Not started</option>
            <option value="In progress">In progress</option>
            <option value="Satisfied">Satisfied</option>
            <option value="Needs review">Needs review</option>
            <option value="Not applicable">Not applicable</option>
            <option value="At risk">At risk</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
          No requirements match your filters.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-3 px-3">Code</th>
                <th className="py-3 px-3">Requirement &amp; Source</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Human Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3 px-3 font-mono font-semibold text-slate-800">{r.code}</td>
                  <td className="py-3 px-3 space-y-0.5 max-w-md">
                    <div className="font-medium text-slate-900">{r.title}</div>
                    <div className="text-slate-500 font-mono">{r.sourceRef}</div>
                    <div className="text-slate-600">Evidence: {r.evidenceNeeded}</div>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge label={r.classification} />
                  </td>
                  <td className="py-3 px-3">
                    {can("requirement:edit") ? (
                      <select
                        aria-label={`Owner for ${r.code}`}
                        value={r.ownerId}
                        onChange={(e) => void updateRequirement(r.id, { ownerId: e.target.value })}
                        className="rounded border border-slate-300 px-2 py-1 bg-white text-xs"
                      >
                        {workspace.members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span>{workspace.members.find((m) => m.id === r.ownerId)?.name || r.ownerId}</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    {can("requirement:edit") ? (
                      <select
                        aria-label={`Status for ${r.code}`}
                        value={r.status}
                        onChange={(e) =>
                          void updateRequirement(r.id, {
                            status: e.target.value as RequirementStatus,
                          })
                        }
                        className="rounded border border-slate-300 px-2 py-1 bg-white text-xs"
                      >
                        <option value="Not started">Not started</option>
                        <option value="In progress">In progress</option>
                        <option value="Satisfied">Satisfied</option>
                        <option value="Needs review">Needs review</option>
                        <option value="Not applicable">Not applicable</option>
                        <option value="At risk">At risk</option>
                      </select>
                    ) : (
                      <StatusBadge label={r.status} />
                    )}
                  </td>
                  <td className="py-3 px-3">
                    {can("requirement:edit") ? (
                      <input
                        type="checkbox"
                        aria-label={`Mark ${r.code} verified`}
                        checked={r.verifiedByHuman}
                        onChange={(e) =>
                          void updateRequirement(r.id, { verifiedByHuman: e.target.checked })
                        }
                        className="h-4 w-4 accent-teal-700"
                      />
                    ) : (
                      <span>{r.verifiedByHuman ? "Yes" : "No"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
