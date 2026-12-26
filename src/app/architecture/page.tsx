import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function ArchitecturePage() {
  return (
    <PublicInfoLayout
      title="System Architecture"
      subtitle="Overview of the Next.js App Router, API layer, document parser, and session-isolated store."
    >
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-sm text-slate-700 leading-relaxed">
        <p>
          <strong>Frontend:</strong> Next.js App Router with React 19, TypeScript, and Tailwind CSS.
          Public routes (<code className="font-mono text-xs bg-slate-100 px-1">/</code>,{" "}
          <code className="font-mono text-xs bg-slate-100 px-1">/auth</code>) and workspace routes under{" "}
          <code className="font-mono text-xs bg-slate-100 px-1">/app</code>.
        </p>
        <p>
          <strong>API &amp; RBAC Layer:</strong> Route handlers in{" "}
          <code className="font-mono text-xs bg-slate-100 px-1">src/app/api/**</code> validate inputs with Zod, enforce permissions via{" "}
          <code className="font-mono text-xs bg-slate-100 px-1">requireSession(permission)</code>, and record immutable audit events.
        </p>
        <p>
          <strong>Document Intake &amp; Extraction:</strong> Server-side parsers for PDF (<code className="font-mono text-xs bg-slate-100 px-1">pdf-parse</code>), DOCX (<code className="font-mono text-xs bg-slate-100 px-1">mammoth</code>), and TXT/MD, paired with optional OpenAI structured extraction or deterministic pattern fallback.
        </p>
      </div>
    </PublicInfoLayout>
  );
}
