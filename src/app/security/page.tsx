import { PublicInfoLayout } from "@/components/PublicInfoLayout";

export default function SecurityPage() {
  return (
    <PublicInfoLayout
      title="Security, Privacy & Responsible AI"
      subtitle="Controls and boundaries enforced in GrantPilot AI."
    >
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Workspace &amp; Session Isolation</h2>
          <p>
            Each demo visitor is assigned an HTTP-only session cookie (<code className="font-mono text-xs bg-slate-100 px-1">gp_session_id</code>)
            backed by an isolated server-side store. Uploads, edits, and resets in one browser session never leak into another visitor&apos;s workspace.
          </p>
        </section>
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Server-Side Role-Based Access Control</h2>
          <p>
            Every mutating API endpoint validates the active role (<code className="font-mono text-xs bg-slate-100 px-1">manager</code>,{" "}
            <code className="font-mono text-xs bg-slate-100 px-1">contributor</code>,{" "}
            <code className="font-mono text-xs bg-slate-100 px-1">reviewer</code>,{" "}
            <code className="font-mono text-xs bg-slate-100 px-1">admin</code>) on the server. Financial &amp; Legal knowledge items are redacted for Contributor sessions.
          </p>
        </section>
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Prompt Injection Defense &amp; No Fabricated Claims</h2>
          <p>
            Uploaded opportunity documents are treated as untrusted data, wrapped in explicit delimiters when an AI provider is configured, and validated against a strict Zod schema. Missing facts remain explicit placeholders.
          </p>
        </section>
      </div>
    </PublicInfoLayout>
  );
}
