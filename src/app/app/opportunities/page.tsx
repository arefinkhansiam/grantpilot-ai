"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function OpportunitiesListPage() {
  const { workspace, can } = useWorkspace();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"deadline" | "title">("deadline");

  const filtered = useMemo(() => {
    if (!workspace) return [];
    return workspace.opportunities
      .filter((o) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          o.title.toLowerCase().includes(q) ||
          o.issuer.toLowerCase().includes(q) ||
          o.jurisdiction.toLowerCase().includes(q);
        const matchesType = typeFilter === "all" || o.opportunityType === typeFilter;
        const matchesStatus = statusFilter === "all" || o.status === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === "title") return a.title.localeCompare(b.title);
        return a.submissionDeadline.localeCompare(b.submissionDeadline);
      });
  }, [workspace, search, typeFilter, statusFilter, sortBy]);

  if (!workspace) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Opportunities</h1>
          <p className="text-sm text-slate-600">
            Track grants, RFPs, tenders, and procurement notices across jurisdictions.
          </p>
        </div>
        {can("opportunity:create") ? (
          <Link
            href="/app/opportunities/new"
            className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 min-h-[42px]"
          >
            New Opportunity
          </Link>
        ) : (
          <span className="text-xs text-slate-500 border border-slate-200 bg-white px-3 py-2 rounded-md">
            Read-only for current role
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="opp-search" className="block text-xs font-medium text-slate-700 mb-1">
            Search
          </label>
          <input
            id="opp-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title, issuer, jurisdiction..."
            className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="opp-type" className="block text-xs font-medium text-slate-700 mb-1">
            Type
          </label>
          <select
            id="opp-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All types</option>
            <option value="grant">Grant</option>
            <option value="rfp">RFP</option>
            <option value="tender">Tender</option>
            <option value="procurement">Procurement</option>
            <option value="fellowship">Fellowship</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="opp-status" className="block text-xs font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            id="opp-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="all">All statuses</option>
            <option value="Draft">Draft</option>
            <option value="Analysis ready">Analysis ready</option>
            <option value="In preparation">In preparation</option>
            <option value="Internal review">Internal review</option>
            <option value="Approved">Approved</option>
            <option value="Submitted">Submitted</option>
          </select>
        </div>
        <div>
          <label htmlFor="opp-sort" className="block text-xs font-medium text-slate-700 mb-1">
            Sort By
          </label>
          <select
            id="opp-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "deadline" | "title")}
            className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm bg-white"
          >
            <option value="deadline">Submission Deadline</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">No matching opportunities found</p>
          <p className="text-xs text-slate-500">
            Clear your filters or create a new opportunity to begin intake.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Opportunity</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Jurisdiction</th>
                <th className="py-3 px-4">Award Range</th>
                <th className="py-3 px-4">Submission Deadline</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((opp) => (
                <tr key={opp.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <Link
                      href={`/app/opportunities/${opp.id}`}
                      className="font-medium text-slate-900 hover:text-teal-700"
                    >
                      {opp.title}
                    </Link>
                    <div className="text-xs text-slate-500">{opp.issuer}</div>
                  </td>
                  <td className="py-3 px-4 uppercase font-mono text-xs text-slate-700">
                    {opp.opportunityType}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{opp.jurisdiction}</td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-700">
                    {opp.awardRange || "Not specified"}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-700">
                    {opp.submissionDeadline.slice(0, 10)} ({opp.timezone})
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge label={opp.status} />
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
