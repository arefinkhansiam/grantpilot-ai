"use client";

import React, { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { RoleId } from "@/lib/types";

export default function AdminPage() {
  const { workspace, can, refresh } = useWorkspace();
  const [orgName, setOrgName] = useState(workspace?.settings.organizationName || "");
  const [jurisdiction, setJurisdiction] = useState(workspace?.settings.jurisdiction || "");
  const [timezone, setTimezone] = useState(workspace?.settings.timezone || "UTC");
  const [currency, setCurrency] = useState(workspace?.settings.currency || "USD");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  if (!workspace) return null;

  if (!can("admin:manage_settings")) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 space-y-2">
        <h1 className="text-lg font-semibold text-amber-900">Administrator Access Required</h1>
        <p className="text-sm text-amber-800">
          Switch the active demo role in the top bar to <strong>Administrator</strong> to manage
          members, roles, and workspace settings.
        </p>
      </div>
    );
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setErrMsg(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_settings",
        organizationName: orgName || workspace!.settings.organizationName,
        jurisdiction: jurisdiction || workspace!.settings.jurisdiction,
        timezone: timezone || workspace!.settings.timezone,
        currency: currency || workspace!.settings.currency,
      }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setErrMsg(j.error || "Failed to save settings.");
      return;
    }
    setSavedMsg("Workspace settings saved.");
    await refresh();
  }

  async function updateMemberRole(memberId: string, role: RoleId) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_member_role", memberId, role }),
    });
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Workspace Administration</h1>
        <p className="text-sm text-slate-600">
          Manage member roles, localization defaults, and retention policies. Inviting external
          email users is disabled in standalone demo mode.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {savedMsg}
        </div>
      )}
      {errMsg && (
        <div role="alert" className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errMsg}
        </div>
      )}

      <form onSubmit={(e) => void saveSettings(e)} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Localization &amp; Branding</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="adm-org" className="block text-xs font-medium text-slate-700 mb-1">
              Organization Name
            </label>
            <input
              id="adm-org"
              value={orgName || workspace.settings.organizationName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="adm-jur" className="block text-xs font-medium text-slate-700 mb-1">
              Default Jurisdiction
            </label>
            <input
              id="adm-jur"
              value={jurisdiction || workspace.settings.jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="adm-tz" className="block text-xs font-medium text-slate-700 mb-1">
              Default Timezone
            </label>
            <input
              id="adm-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="adm-cur" className="block text-xs font-medium text-slate-700 mb-1">
              Default Currency
            </label>
            <input
              id="adm-cur"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
        >
          Save Settings
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Member Role Assignments</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {workspace.members.map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-slate-900">{m.name}</div>
                <div className="text-slate-500">{m.email}</div>
              </div>
              <select
                aria-label={`Role for ${m.name}`}
                value={m.role}
                onChange={(e) => void updateMemberRole(m.id, e.target.value as RoleId)}
                className="rounded border border-slate-300 px-2.5 py-1 bg-white text-xs"
              >
                <option value="manager">Proposal Manager</option>
                <option value="contributor">Contributor</option>
                <option value="reviewer">Reviewer</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
