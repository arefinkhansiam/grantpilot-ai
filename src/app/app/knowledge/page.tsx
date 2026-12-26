"use client";

import React, { useMemo, useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { KnowledgeItem, KnowledgeVerificationState } from "@/lib/types";

export default function KnowledgeLibraryPage() {
  const { workspace, can, refresh } = useWorkspace();
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<KnowledgeItem["category"]>("Standard Answers");
  const [content, setContent] = useState("");
  const [provenance, setProvenance] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    if (!workspace) return [];
    const q = search.toLowerCase();
    return workspace.knowledge.filter((k) => {
      const mSearch =
        !q ||
        k.title.toLowerCase().includes(q) ||
        k.content.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q);
      const mState = stateFilter === "all" || k.verificationState === stateFilter;
      return mSearch && mState;
    });
  }, [workspace, search, stateFilter]);

  if (!workspace) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, content, provenance }),
      });
      if (res.ok) {
        setTitle("");
        setContent("");
        setProvenance("");
        setShowAdd(false);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function updateVerification(id: string, verificationState: KnowledgeVerificationState) {
    await fetch(`/api/knowledge/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationState }),
    });
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Organization Knowledge Library</h1>
          <p className="text-sm text-slate-600">
            Verified reusable evidence, policies, bios, and case studies. Expired or unverified
            items are flagged before use in drafts.
          </p>
        </div>
        {can("knowledge:create") && (
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800 min-h-[40px]"
          >
            {showAdd ? "Cancel" : "Add Knowledge Item"}
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={(e) => void handleCreate(e)} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="know-title" className="block text-xs font-medium text-slate-700 mb-1">
                Title *
              </label>
              <input
                id="know-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Clinical Lead Qualifications"
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="know-cat" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="know-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as KnowledgeItem["category"])}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
              >
                <option value="Organization Overview">Organization Overview</option>
                <option value="Past Projects">Past Projects</option>
                <option value="Team & Qualifications">Team &amp; Qualifications</option>
                <option value="Policies & Compliance">Policies &amp; Compliance</option>
                <option value="Financial & Legal">Financial &amp; Legal</option>
                <option value="Standard Answers">Standard Answers</option>
                <option value="Methodology">Methodology</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="know-prov" className="block text-xs font-medium text-slate-700 mb-1">
                Provenance / Source Record *
              </label>
              <input
                id="know-prov"
                required
                value={provenance}
                onChange={(e) => setProvenance(e.target.value)}
                placeholder="e.g., HR Credential File 2026"
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="know-content" className="block text-xs font-medium text-slate-700 mb-1">
                Verified Content *
              </label>
              <textarea
                id="know-content"
                required
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
          >
            {busy ? "Saving..." : "Save as Needs Verification"}
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="know-search" className="block text-xs font-medium text-slate-700 mb-1">
            Search Knowledge
          </label>
          <input
            id="know-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search titles, content, categories..."
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="know-state" className="block text-xs font-medium text-slate-700 mb-1">
            Verification State
          </label>
          <select
            id="know-state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All states</option>
            <option value="Approved">Approved</option>
            <option value="Needs verification">Needs verification</option>
            <option value="Draft">Draft</option>
            <option value="Expired">Expired</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-mono text-slate-500">{item.category}</div>
                <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge label={item.verificationState} />
                {can("knowledge:verify") && (
                  <select
                    aria-label={`Verification state for ${item.title}`}
                    value={item.verificationState}
                    onChange={(e) =>
                      void updateVerification(
                        item.id,
                        e.target.value as KnowledgeVerificationState
                      )
                    }
                    className="rounded border border-slate-300 px-2 py-1 text-xs bg-white"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Needs verification">Needs verification</option>
                    <option value="Approved">Approved</option>
                    <option value="Expired">Expired</option>
                  </select>
                )}
              </div>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{item.content}</p>
            <div className="text-xs text-slate-500 flex flex-wrap gap-3 pt-1">
              <span>Provenance: {item.provenance}</span>
              {item.expiresAt && <span>Expires: {item.expiresAt}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
