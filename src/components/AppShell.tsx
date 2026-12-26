"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  CheckSquare,
  ClipboardCheck,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Settings,
  Shield,
  Users,
  BarChart3,
  History,
  X,
} from "lucide-react";
import { BrandMark } from "./ui/BrandMark";
import { useWorkspace } from "./WorkspaceProvider";
import { ROLES } from "@/lib/rbac";
import { RoleId } from "@/lib/types";

interface NavGroup {
  label: string;
  items: Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Pipeline",
    items: [
      { href: "/app", label: "Overview", icon: LayoutDashboard },
      { href: "/app/opportunities", label: "Opportunities", icon: FolderKanban },
      { href: "/app/requirements", label: "Compliance Matrix", icon: ClipboardCheck },
      { href: "/app/tasks", label: "Tasks & Deadlines", icon: CheckSquare },
    ],
  },
  {
    label: "Authoring & Evidence",
    items: [
      { href: "/app/knowledge", label: "Knowledge Library", icon: BookOpen },
      { href: "/app/proposals", label: "Proposals", icon: FileText },
      { href: "/app/reviews", label: "Reviews", icon: History },
    ],
  },
  {
    label: "Governance",
    items: [
      { href: "/app/reports", label: "Readiness & Reports", icon: BarChart3 },
      { href: "/app/team", label: "Team", icon: Users },
      { href: "/app/admin", label: "Admin", icon: Shield },
      { href: "/app/audit", label: "Audit Log", icon: History },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { workspace, role, aiConfigured, loading, error, switchRole, resetDemo, refresh } =
    useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const alerts: string[] = [];
  if (workspace) {
    workspace.requirements
      .filter((r) => r.status === "At risk")
      .forEach((r) => alerts.push(`${r.code}: ${r.title} is At risk`));
    workspace.knowledge
      .filter((k) => k.verificationState === "Expired")
      .forEach((k) => alerts.push(`Expired Knowledge: ${k.title}`));
    workspace.proposals.forEach((p) => {
      const unresolved = p.comments.filter((c) => !c.resolved).length;
      if (unresolved > 0) {
        alerts.push(`${p.title}: ${unresolved} unresolved review comment(s)`);
      }
    });
  }

  async function handleRoleChange(nextRole: RoleId) {
    setBusyAction(true);
    try {
      await switchRole(nextRole);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleReset() {
    setBusyAction(true);
    try {
      await resetDemo();
    } finally {
      setBusyAction(false);
    }
  }

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-white">
          <BrandMark className="h-7 w-7" />
          <span className="truncate">{workspace?.settings.brandName || "GrantPilot AI"}</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-800 text-xs space-y-1">
        <div className="text-slate-400">Workspace</div>
        <div className="font-medium text-slate-100 truncate">
          {workspace?.settings.organizationName || "Loading..."}
        </div>
        <div className="inline-block font-mono text-[11px] bg-teal-950 text-teal-300 border border-teal-800 px-1.5 py-0.5 rounded">
          ISOLATED DEMO SESSION
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/app"
                  ? pathname === "/app"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-2.5 py-2.5 rounded-md text-sm min-h-[42px] transition-colors ${
                    active
                      ? "bg-teal-700 text-white font-medium"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
        <div>
          Extraction:{" "}
          <span className="text-slate-200 font-medium">
            {aiConfigured ? "Live AI Configured" : "Deterministic Fallback"}
          </span>
        </div>
        <Link href="/auth" className="text-teal-400 hover:text-teal-300 inline-block">
          View Role Demo Cards
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-900">Demo Mode</span>
              <span className="text-slate-300">|</span>
              <span>Active Role:</span>
            </div>
            <label htmlFor="role-switcher" className="sr-only">
              Switch Demo Role
            </label>
            <select
              id="role-switcher"
              value={role}
              disabled={busyAction}
              onChange={(e) => void handleRoleChange(e.target.value as RoleId)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-900 min-h-[38px]"
            >
              {(Object.keys(ROLES) as RoleId[]).map((rId) => (
                <option key={rId} value={rId}>
                  {ROLES[rId].shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notifications (${alerts.length})`}
                className="relative p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {alerts.length > 0 && (
                  <span className="ml-1 font-mono text-xs font-semibold text-rose-700">
                    {alerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg p-3 z-40 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-semibold text-slate-900">
                      Workspace Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">No active alerts.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-slate-700 max-h-60 overflow-y-auto">
                      {alerts.map((a, i) => (
                        <li key={i} className="p-2 rounded bg-slate-50 border border-slate-100">
                          {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={busyAction}
              title="Reset only your current demo session"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-4 py-8" aria-busy="true">
              <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
              <div className="grid sm:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-slate-200 rounded-lg animate-pulse" />
                ))}
              </div>
              <p className="text-xs text-slate-500">Loading isolated demo workspace...</p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-lg p-5 space-y-3"
            >
              <h2 className="text-base font-semibold text-rose-900">
                Could not load workspace
              </h2>
              <p className="text-sm text-rose-800">{error}</p>
              <button
                type="button"
                onClick={() => void refresh()}
                className="rounded-md bg-rose-700 text-white px-4 py-2 text-sm font-medium hover:bg-rose-800"
              >
                Retry
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
