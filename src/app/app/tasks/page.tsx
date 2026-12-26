"use client";

import React, { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TaskPriority, TaskStatus } from "@/lib/types";

export default function TasksPage() {
  const { workspace, can, refresh } = useWorkspace();
  const [view, setView] = useState<"list" | "board">("list");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [oppId, setOppId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [dueDate, setDueDate] = useState("2027-01-24");
  const [busy, setBusy] = useState(false);

  if (!workspace) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const targetOpp = oppId || workspace!.opportunities[0]?.id;
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: targetOpp,
          title,
          priority,
          dueDate,
        }),
      });
      if (res.ok) {
        setTitle("");
        setShowCreate(false);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(taskId: string, status: TaskStatus) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await refresh();
  }

  const statuses: TaskStatus[] = ["Todo", "In progress", "Blocked", "Done"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Tasks &amp; Deadlines</h1>
          <p className="text-sm text-slate-600">
            Assign deliverables, track blockers, and flag schedule conflicts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setView("list")}
            className={`px-3 py-2 rounded-md text-xs font-medium border ${
              view === "list"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            List View
          </button>
          <button
            type="button"
            onClick={() => setView("board")}
            className={`px-3 py-2 rounded-md text-xs font-medium border ${
              view === "board"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            Kanban Board
          </button>
          {can("task:create") && (
            <button
              type="button"
              onClick={() => setShowCreate((p) => !p)}
              className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
            >
              {showCreate ? "Cancel" : "New Task"}
            </button>
          )}
        </div>
      </div>

      {showCreate && (
        <form onSubmit={(e) => void handleCreate(e)} className="bg-white border border-slate-200 rounded-lg p-5 grid sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              id="task-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Finalize Annex B Budget Workbook"
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="task-opp" className="block text-xs font-medium text-slate-700 mb-1">
              Opportunity
            </label>
            <select
              id="task-opp"
              value={oppId || workspace.opportunities[0]?.id || ""}
              onChange={(e) => setOppId(e.target.value)}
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
            <label htmlFor="task-due" className="block text-xs font-medium text-slate-700 mb-1">
              Due Date
            </label>
            <input
              id="task-due"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="task-prio" className="block text-xs font-medium text-slate-700 mb-1">
              Priority
            </label>
            <select
              id="task-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-teal-700 text-white px-4 py-2 text-xs font-medium hover:bg-teal-800"
          >
            {busy ? "Creating..." : "Create Task"}
          </button>
        </form>
      )}

      {view === "list" ? (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {workspace.tasks.map((t) => {
            const owner = workspace.members.find((m) => m.id === t.ownerId);
            return (
              <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm text-slate-900">{t.title}</span>
                    <StatusBadge label={t.priority} />
                  </div>
                  <div className="text-xs text-slate-500">
                    Owner: {owner?.name || t.ownerId} | Due: {t.dueDate}
                  </div>
                  {t.scheduleWarning && (
                    <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
                      Schedule Warning: {t.scheduleWarning}
                    </div>
                  )}
                </div>
                <div className="shrink-0">
                  {can("task:edit") ? (
                    <select
                      aria-label={`Status for ${t.title}`}
                      value={t.status}
                      onChange={(e) => void updateStatus(t.id, e.target.value as TaskStatus)}
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <StatusBadge label={t.status} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statuses.map((statusCol) => {
            const items = workspace.tasks.filter((t) => t.status === statusCol);
            return (
              <div key={statusCol} className="bg-slate-100 border border-slate-200 rounded-lg p-3 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{statusCol}</span>
                  <span className="font-mono">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => (
                    <div key={t.id} className="bg-white border border-slate-200 rounded p-3 text-xs space-y-1.5">
                      <div className="font-medium text-slate-900">{t.title}</div>
                      <div className="text-slate-500">Due {t.dueDate}</div>
                      <StatusBadge label={t.priority} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
