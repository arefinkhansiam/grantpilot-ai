"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";

export default function NewOpportunityPage() {
  const router = useRouter();
  const { can, refresh } = useWorkspace();
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [opportunityType, setOpportunityType] = useState("grant");
  const [customType, setCustomType] = useState("");
  const [jurisdiction, setJurisdiction] = useState("Global / Multi-Jurisdiction");
  const [currency, setCurrency] = useState("USD");
  const [submissionDeadline, setSubmissionDeadline] = useState("2027-03-15");
  const [questionDeadline, setQuestionDeadline] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [awardRange, setAwardRange] = useState("");
  const [duration, setDuration] = useState("");
  const [url, setUrl] = useState("");
  const [contact, setContact] = useState("");
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!can("opportunity:create")) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 space-y-2">
        <h1 className="text-lg font-semibold text-amber-900">Permission Restricted</h1>
        <p className="text-sm text-amber-800">
          Your current role cannot create new opportunities. Switch to Proposal Manager or
          Administrator to create an opportunity.
        </p>
        <Link href="/app/opportunities" className="text-sm font-medium text-teal-800 underline">
          Back to Opportunities
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          issuer,
          opportunityType,
          customType: opportunityType === "other" ? customType : undefined,
          jurisdiction,
          currency,
          submissionDeadline,
          questionDeadline,
          timezone,
          awardRange: awardRange || "Not specified",
          duration: duration || "Not specified",
          url,
          contact,
          summary,
        }),
      });
      const json = (await res.json()) as { opportunity?: { id: string }; error?: string };
      if (!res.ok || !json.opportunity) {
        throw new Error(json.error || "Failed to create opportunity.");
      }
      await refresh();
      router.push(`/app/opportunities/${json.opportunity.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create opportunity.");
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Create Opportunity</h1>
          <p className="text-sm text-slate-600">
            Enter key metadata manually, then upload the RFP, grant notice, or supporting file on
            the next screen.
          </p>
        </div>
        <Link
          href="/app/opportunities"
          className="text-sm text-slate-600 hover:text-slate-900"
        >
          Cancel
        </Link>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="opp-title" className="block text-xs font-medium text-slate-700 mb-1">
              Opportunity Title *
            </label>
            <input
              id="opp-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Clean Water Sensor Modernization Grant 2027"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-issuer" className="block text-xs font-medium text-slate-700 mb-1">
              Issuer / Funder *
            </label>
            <input
              id="opp-issuer"
              required
              minLength={2}
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              placeholder="e.g., Regional Infrastructure Fund"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-kind" className="block text-xs font-medium text-slate-700 mb-1">
              Opportunity Type *
            </label>
            <select
              id="opp-kind"
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="grant">Grant</option>
              <option value="rfp">RFP</option>
              <option value="tender">Tender</option>
              <option value="procurement">Procurement Notice</option>
              <option value="fellowship">Fellowship / Award</option>
              <option value="other">Other (Custom)</option>
            </select>
          </div>

          {opportunityType === "other" && (
            <div className="sm:col-span-2">
              <label htmlFor="opp-custom-type" className="block text-xs font-medium text-slate-700 mb-1">
                Custom Opportunity Type
              </label>
              <input
                id="opp-custom-type"
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                placeholder="Specify type"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="opp-jurisdiction" className="block text-xs font-medium text-slate-700 mb-1">
              Jurisdiction *
            </label>
            <input
              id="opp-jurisdiction"
              required
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-currency" className="block text-xs font-medium text-slate-700 mb-1">
              Currency
            </label>
            <input
              id="opp-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              placeholder="USD, EUR, GBP..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-deadline" className="block text-xs font-medium text-slate-700 mb-1">
              Submission Deadline *
            </label>
            <input
              id="opp-deadline"
              type="date"
              required
              value={submissionDeadline}
              onChange={(e) => setSubmissionDeadline(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-tz" className="block text-xs font-medium text-slate-700 mb-1">
              Deadline Timezone
            </label>
            <input
              id="opp-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="UTC, America/New_York, Europe/Berlin"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-qdeadline" className="block text-xs font-medium text-slate-700 mb-1">
              Question Deadline
            </label>
            <input
              id="opp-qdeadline"
              type="date"
              value={questionDeadline}
              onChange={(e) => setQuestionDeadline(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-award" className="block text-xs font-medium text-slate-700 mb-1">
              Award / Budget Range
            </label>
            <input
              id="opp-award"
              value={awardRange}
              onChange={(e) => setAwardRange(e.target.value)}
              placeholder="e.g., USD 100,000 - 250,000"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-duration" className="block text-xs font-medium text-slate-700 mb-1">
              Project Duration
            </label>
            <input
              id="opp-duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g., 12 months"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="opp-contact" className="block text-xs font-medium text-slate-700 mb-1">
              Issuer Contact
            </label>
            <input
              id="opp-contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="email@example.com"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="opp-url" className="block text-xs font-medium text-slate-700 mb-1">
              Notice URL
            </label>
            <input
              id="opp-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="opp-summary" className="block text-xs font-medium text-slate-700 mb-1">
              Scope Summary
            </label>
            <textarea
              id="opp-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of funding purpose or scope..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 min-h-[44px]"
          >
            {submitting ? "Creating..." : "Create Opportunity"}
          </button>
        </div>
      </form>
    </div>
  );
}
