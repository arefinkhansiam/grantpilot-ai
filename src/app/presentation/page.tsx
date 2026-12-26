import Link from "next/link";
import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function PresentationPage() {
  return (
    <PublicInfoLayout
      title="Product Presentation"
      subtitle="Concise walkthrough of the GrantPilot AI judging demonstration."
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">1. Problem</h2>
          <p>
            Organizations responding to grants, RFPs, and public tenders spend hours manually parsing PDFs, tracking compliance checklists in spreadsheets, and chasing approvals without clear traceability.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">2. Live Demonstration Flow</h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Open <Link href="/auth" className="text-teal-700 underline">/auth</Link> and launch any of the 4 role demos without login.</li>
            <li>Create an opportunity or upload a TXT/DOCX/PDF notice to inspect extraction and source references.</li>
            <li>Update compliance matrix items, link approved Knowledge Library records, and manage tasks.</li>
            <li>Draft and review proposal sections, inspect the explainable Readiness Score, and export a package.</li>
          </ol>
        </div>
      </div>
    </PublicInfoLayout>
  );
}
