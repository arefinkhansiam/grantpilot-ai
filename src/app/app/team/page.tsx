"use client";

import React from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { ROLES } from "@/lib/rbac";

export default function TeamPage() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Team &amp; Roles</h1>
        <p className="text-sm text-slate-600">
          Synthetic demo team members demonstrating role-based permissions.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {workspace.members.map((m) => (
              <tr key={m.id}>
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-900">{m.name}</div>
                  <div className="text-slate-500">{m.email}</div>
                </td>
                <td className="py-3 px-4 text-slate-700">{m.title}</td>
                <td className="py-3 px-4 font-medium text-slate-900">
                  {ROLES[m.role].label}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded border ${
                      m.active
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {m.active ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
