import React from "react";

const TONE_MAP: Record<string, string> = {
  Satisfied: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Likely meets": "bg-emerald-50 text-emerald-800 border-emerald-200",
  Done: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Ready for human approval": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Nearly ready": "bg-teal-50 text-teal-800 border-teal-200",
  Submitted: "bg-teal-50 text-teal-800 border-teal-200",
  Won: "bg-emerald-100 text-emerald-900 border-emerald-300",

  "In progress": "bg-sky-50 text-sky-800 border-sky-200",
  "In preparation": "bg-sky-50 text-sky-800 border-sky-200",
  "In review": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Internal review": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Analysis ready": "bg-sky-50 text-sky-800 border-sky-200",

  "Needs review": "bg-amber-50 text-amber-900 border-amber-200",
  "Needs verification": "bg-amber-50 text-amber-900 border-amber-200",
  "Needs confirmation": "bg-amber-50 text-amber-900 border-amber-200",
  "Needs expert review": "bg-amber-50 text-amber-900 border-amber-200",
  "Changes requested": "bg-amber-50 text-amber-900 border-amber-200",
  "Needs work": "bg-amber-50 text-amber-900 border-amber-200",
  "Needs OCR": "bg-amber-50 text-amber-900 border-amber-200",
  Unknown: "bg-slate-100 text-slate-700 border-slate-200",

  "At risk": "bg-rose-50 text-rose-800 border-rose-200",
  Blocked: "bg-rose-50 text-rose-800 border-rose-200",
  Expired: "bg-rose-50 text-rose-800 border-rose-200",
  Failed: "bg-rose-50 text-rose-800 border-rose-200",
  "Likely does not meet": "bg-rose-50 text-rose-800 border-rose-200",
  Critical: "bg-rose-50 text-rose-800 border-rose-200",

  Mandatory: "bg-slate-900 text-white border-slate-900",
  Scored: "bg-teal-700 text-white border-teal-700",
  Informational: "bg-slate-100 text-slate-700 border-slate-200",
  Unconfirmed: "bg-amber-50 text-amber-900 border-amber-200",
};

export function StatusBadge({ label }: { label: string }) {
  const classes =
    TONE_MAP[label] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${classes}`}
    >
      {label}
    </span>
  );
}
