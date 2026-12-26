import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function FeaturesPage() {
  const items = [
    {
      title: "Opportunity Intake & Document Parsing",
      desc: "Supports manual creation and PDF, DOCX, TXT, and MD uploads. Preserves originals, flags scanned PDFs needing OCR, and never executes uploaded files.",
    },
    {
      title: "Structured Extraction with Provenance",
      desc: "Uses live AI analysis when configured, or a transparent deterministic pattern fallback without an API key. Separates source facts from interpretation.",
    },
    {
      title: "Compliance Matrix & Eligibility Checklist",
      desc: "Track Mandatory, Scored, and Informational requirements with source references, owners, due dates, and human eligibility rationales.",
    },
    {
      title: "Organization Knowledge Library",
      desc: "Store reusable bios, case studies, policies, and financial summaries with verification states (Draft, Needs verification, Approved, Expired) and role restrictions.",
    },
    {
      title: "Proposal Workspace & Review Workflow",
      desc: "Edit sections with version history, run grounded drafting actions, thread review comments, and enforce mandatory-requirement checks before approval.",
    },
    {
      title: "Explainable Readiness & Export",
      desc: "Weighted readiness score across 5 traceable factors, Markdown/JSON package export with completeness warnings, and manual submission logging.",
    },
  ];

  return (
    <PublicInfoLayout
      title="Product Features"
      subtitle="Capabilities implemented in the GrantPilot AI workspace."
    >
      <div className="grid sm:grid-cols-2 gap-4">
        {items.map((it) => (
          <div key={it.title} className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">{it.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{it.desc}</p>
          </div>
        ))}
      </div>
    </PublicInfoLayout>
  );
}
