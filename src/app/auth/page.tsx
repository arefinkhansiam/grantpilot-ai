"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/ui/BrandMark";
import { ROLES } from "@/lib/rbac";
import { RoleId } from "@/lib/types";

const ROLE_ORDER: RoleId[] = ["manager", "contributor", "reviewer", "admin"];

export default function AuthAndDemoPage() {
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<RoleId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  async function enterAsRole(role: RoleId) {
    try {
      setBusyRole(role);
      setError(null);
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch_role", role }),
      });
      if (!res.ok) {
        throw new Error("Could not initialize demo session.");
      }
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start demo.");
      setBusyRole(null);
    }
  }

  function handleOptionalAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice(
      "External identity provider (OAuth / password auth) is not configured in this standalone build. Use any Try Demo card below to enter an isolated workspace immediately."
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <BrandMark className="h-7 w-7" />
            <span>GrantPilot AI</span>
          </Link>
          <Link
            href="/app"
            className="text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            Skip to Proposal Manager Demo
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Select a Workspace Role Demo
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            No account, password, or payment is required. Each visitor receives an isolated
            server-backed demo session with role-based permissions enforced on every API action.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {ROLE_ORDER.map((roleId) => {
            const def = ROLES[roleId];
            const isBusy = busyRole === roleId;
            return (
              <div
                key={roleId}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{def.label}</h2>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {roleId}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{def.description}</p>
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {def.permissions.slice(0, 5).map((perm) => (
                      <span
                        key={perm}
                        className="text-[11px] font-mono bg-slate-50 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded"
                      >
                        {perm}
                      </span>
                    ))}
                    {def.permissions.length > 5 && (
                      <span className="text-[11px] text-slate-500 px-1 py-0.5">
                        +{def.permissions.length - 5} more
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void enterAsRole(roleId)}
                  disabled={busyRole !== null}
                  className="w-full min-h-[44px] rounded-md bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60"
                >
                  {isBusy ? "Starting demo..." : `Try Demo as ${def.shortLabel}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Optional Sign In */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 max-w-xl space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Optional Organization Sign In
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Sign in is optional. External SSO/OAuth is not configured in this demo deployment.
            </p>
          </div>
          {authNotice && (
            <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {authNotice}
            </div>
          )}
          <form onSubmit={handleOptionalAuthSubmit} className="space-y-3">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Work Email
              </label>
              <input
                id="auth-email"
                type="email"
                placeholder="email@example.com"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-md border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 min-h-[40px]"
            >
              Check Sign-In Status
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
