import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <BrandMark className="h-7 w-7" />
            <span>GrantPilot AI</span>
          </Link>
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <Link href="/features" className="hover:text-slate-900">
              Features
            </Link>
            <Link href="/security" className="hover:text-slate-900">
              Security &amp; Trust
            </Link>
            <Link href="/architecture" className="hover:text-slate-900">
              Architecture
            </Link>
            <Link href="/data" className="hover:text-slate-900">
              Data Model
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[40px]"
            >
              Role Demos
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 min-h-[40px]"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-slate-900 text-slate-50 border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-tight">
                Turn complex grants, RFPs, and tenders into traceable, human-approved proposals.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                GrantPilot AI structures opportunity documents into compliance matrices, eligibility
                checklists, assigned tasks, and drafts grounded strictly in your organization&apos;s
                verified knowledge.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/auth"
                  className="inline-flex items-center justify-center rounded-md bg-teal-600 px-5 py-3 text-sm font-medium text-white hover:bg-teal-500 min-h-[44px]"
                >
                  Choose Role &amp; Try Demo
                </Link>
                <Link
                  href="/app"
                  className="inline-flex items-center justify-center rounded-md border border-slate-600 bg-slate-800 px-5 py-3 text-sm font-medium text-slate-100 hover:bg-slate-700 min-h-[44px]"
                >
                  Enter Workspace Directly
                </Link>
              </div>
              <p className="text-xs text-slate-400">
                Assisting tool only: does not guarantee eligibility, funding, or contract awards.
                Human review is required before external submission.
              </p>
            </div>

            {/* Live implemented UI preview using synthetic demo data */}
            <div className="lg:col-span-6 bg-white text-slate-900 rounded-lg border border-slate-200 shadow-lg overflow-hidden">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                <div className="text-xs font-medium text-slate-700">
                  Preview: Compliance Matrix &amp; Readiness [Synthetic Demo Data]
                </div>
                <StatusBadge label="In preparation" />
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Community Digital Health &amp; Telecare Resilience Grant 2027
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      EUR 250,000 - 450,000 | Deadline: 2027-02-05 UTC
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Readiness</div>
                    <div className="text-lg font-semibold font-mono text-amber-700">68 / 100</div>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <div>
                      <span className="font-mono font-semibold text-slate-700 mr-2">REQ-01</span>
                      <span>24-Month Audited Financial Statements</span>
                      <span className="block text-slate-500">Source: Notice PDF p. 4, Section 2.1</span>
                    </div>
                    <StatusBadge label="Satisfied" />
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <div>
                      <span className="font-mono font-semibold text-slate-700 mr-2">REQ-02</span>
                      <span>Data Protection Impact Assessment (DPIA)</span>
                      <span className="block text-slate-500">Source: Notice PDF p. 9, Section 5.6</span>
                    </div>
                    <StatusBadge label="Needs review" />
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <div>
                      <span className="font-mono font-semibold text-slate-700 mr-2">REQ-04</span>
                      <span>Signed Consortium Partner Letters (1 of 2)</span>
                      <span className="block text-slate-500">Source: Notice PDF p. 9, Section 5.5</span>
                    </div>
                    <StatusBadge label="At risk" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-semibold text-slate-900">
              Seven-stage proposal operations workflow
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base">
              Built for organizations operating across jurisdictions, currencies, and timezones:
              startups, nonprofits, NGOs, universities, consultants, and proposal teams.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: "01",
                title: "Document Intake",
                body: "Upload PDF, DOCX, or TXT notices. Originals stay untouched while text and section references are extracted.",
              },
              {
                step: "02",
                title: "Compliance & Eligibility",
                body: "Track mandatory, scored, and informational items with source references, owners, and human eligibility notes.",
              },
              {
                step: "03",
                title: "Verified Knowledge & Drafting",
                body: "Reuse approved bios, case studies, and policies. Missing facts stay explicit placeholders rather than fabricated claims.",
              },
              {
                step: "04",
                title: "Review, Readiness & Export",
                body: "Run threaded section reviews, inspect explainable readiness blockers, export packages, and log submission receipts.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-2"
              >
                <div className="font-mono text-xs font-semibold text-teal-700">
                  STAGE {item.step}
                </div>
                <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust & Evidence */}
        <section className="bg-white border-t border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-slate-900">
                Evidence-first, human-approved by design
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Automated extraction can miss footnotes, scanned tables, or jurisdiction nuances.
                GrantPilot AI separates raw source facts from interpretation, flags low-confidence
                fields, and blocks final approval while mandatory requirements remain unresolved
                unless an authorized reviewer records an explicit override.
              </p>
            </div>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <strong className="text-slate-900">Zero fabricated organization facts:</strong>{" "}
                Drafts use approved Knowledge Library entries and insert explicit{" "}
                <code className="font-mono text-xs bg-slate-200 px-1 py-0.5 rounded">
                  [Organization to provide ...]
                </code>{" "}
                placeholders for missing data.
              </li>
              <li className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <strong className="text-slate-900">Session-isolated demo workspaces:</strong>{" "}
                Each visitor receives an isolated server-backed demo dataset with role-based
                permission enforcement.
              </li>
              <li className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <strong className="text-slate-900">Honest fallback when AI is unconfigured:</strong>{" "}
                Without an external AI key, document analysis runs a deterministic pattern parser
                and labels the mode transparently.
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-400 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-slate-200 font-medium">GrantPilot AI</span> | Proposal
            Operations Workspace (Demo Build)
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/features" className="hover:text-white">
              Features
            </Link>
            <Link href="/security" className="hover:text-white">
              Security
            </Link>
            <Link href="/architecture" className="hover:text-white">
              Architecture
            </Link>
            <Link href="/data" className="hover:text-white">
              Data Model
            </Link>
            <Link href="/presentation" className="hover:text-white">
              Presentation
            </Link>
            <Link href="/pitchdeck" className="hover:text-white">
              Pitch Deck
            </Link>
            <Link href="/auth" className="hover:text-white">
              Role Demos
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
