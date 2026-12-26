import Link from "next/link";
import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function PublicAuditInfoPage() {
  return (
    <PublicInfoLayout
      title="Audit & Traceability"
      subtitle="Immutable workspace event logging for uploads, edits, reviews, exports, and role changes."
    >
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-sm text-slate-700">
        <p>
          Full audit inspection is available inside the authenticated/demo workspace at{" "}
          <Link href="/app/audit" className="text-teal-700 underline font-medium">
            /app/audit
          </Link>{" "}
          for authorized Administrator sessions.
        </p>
      </div>
    </PublicInfoLayout>
  );
}
