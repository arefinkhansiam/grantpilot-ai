import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { ROLES } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const exportSchema = z.object({
  format: z.enum(["markdown", "json"]).default("markdown"),
  overrideReason: z.string().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("proposal:export");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export request." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const proposal = data.proposals.find((p) => p.id === id);
  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  }

  const opp = data.opportunities.find((o) => o.id === proposal.opportunityId);
  const oppReqs = data.requirements.filter((r) => r.opportunityId === proposal.opportunityId);
  const warnings: string[] = [];

  const unapprovedSections = proposal.sections.filter((s) => s.reviewState !== "Approved");
  if (unapprovedSections.length > 0) {
    warnings.push(`${unapprovedSections.length} section(s) are not yet Approved.`);
  }
  const unresolvedMandatory = oppReqs.filter(
    (r) => r.classification === "Mandatory" && r.status !== "Satisfied" && r.status !== "Not applicable"
  );
  if (unresolvedMandatory.length > 0) {
    warnings.push(
      `${unresolvedMandatory.length} mandatory requirement(s) unresolved (${unresolvedMandatory.map((r) => r.code).join(", ")}).`
    );
  }
  if (warnings.length > 0 && !parsed.data.overrideReason) {
    return NextResponse.json(
      {
        error: "Export has completeness warnings. Confirm with an override reason to export draft package.",
        warnings,
        requiresOverride: true,
      },
      { status: 409 }
    );
  }

  const actor =
    data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;
  const exportedAt = new Date().toISOString();

  data.exports.unshift({
    id: `exp_${crypto.randomUUID().slice(0, 8)}`,
    proposalId: proposal.id,
    opportunityId: proposal.opportunityId,
    format: parsed.data.format,
    exportedBy: actor,
    exportedAt,
    warnings,
    overrideReason: parsed.data.overrideReason,
  });

  appendAudit(
    data,
    role,
    "proposal.exported",
    "proposal",
    proposal.id,
    `Exported ${parsed.data.format.toUpperCase()} package for ${proposal.title}`
  );
  await saveWorkspace(data);

  let content = "";
  let fileName = `${proposal.id}-package.${parsed.data.format === "json" ? "json" : "md"}`;
  if (parsed.data.format === "json") {
    content = JSON.stringify(
      {
        exportedAt,
        exportedBy: actor,
        organization: data.settings.organizationName,
        opportunity: opp,
        proposal,
        complianceMatrix: oppReqs,
        warnings,
        overrideReason: parsed.data.overrideReason || null,
      },
      null,
      2
    );
  } else {
    content = [
      `# ${proposal.title}`,
      `Organization: ${data.settings.organizationName}`,
      `Opportunity: ${opp?.title ?? proposal.opportunityId}`,
      `Issuer: ${opp?.issuer ?? "N/A"}`,
      `Exported: ${exportedAt} by ${actor}`,
      warnings.length > 0 ? `\n> WARNINGS: ${warnings.join(" | ")} (Override: ${parsed.data.overrideReason})` : "",
      `\n---\n`,
      ...proposal.sections
        .sort((a, b) => a.order - b.order)
        .map((s) => `## ${s.title}\nStatus: ${s.reviewState}\n\n${s.content}\n`),
      `\n---\n## Compliance Matrix Summary\n`,
      ...oppReqs.map((r) => `- **${r.code}** (${r.classification} | ${r.status}): ${r.title} — *Source: ${r.sourceRef}*`),
    ].join("\n\n");
    fileName = `${proposal.id}-package.md`;
  }

  const res = NextResponse.json({ fileName, content, warnings });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
