import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function PitchDeckPage() {
  return (
    <PublicInfoLayout
      title="GrantPilot AI | Executive Summary"
      subtitle="Global proposal operations workspace for grants, RFPs, and tenders."
    >
      <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-700">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
          <h2 className="font-semibold text-slate-900">Target Organizations</h2>
          <p>Nonprofits, NGOs, startups, SMBs, universities, consultancies, and public-sector bid teams worldwide.</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
          <h2 className="font-semibold text-slate-900">Core Differentiator</h2>
          <p>Evidence-first traceability, zero fabricated organizational claims, and mandatory human approval checkpoints.</p>
        </div>
      </div>
    </PublicInfoLayout>
  );
}
