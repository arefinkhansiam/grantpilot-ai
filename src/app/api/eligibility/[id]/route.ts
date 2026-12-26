import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { ROLES } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const patchEligibilitySchema = z.object({
  status: z.enum([
    "Likely meets",
    "Likely does not meet",
    "Unknown",
    "Needs expert review",
  ]),
  humanDecisionNote: z.string().max(1000).default(""),
  organizationEvidence: z.string().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("requirement:edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchEligibilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid eligibility update." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const item = data.eligibility.find((e) => e.id === id);
  if (!item) {
    return NextResponse.json({ error: "Eligibility item not found." }, { status: 404 });
  }

  const actor =
    data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;

  item.status = parsed.data.status;
  item.humanDecisionNote = parsed.data.humanDecisionNote;
  if (parsed.data.organizationEvidence !== undefined) {
    item.organizationEvidence = parsed.data.organizationEvidence;
  }
  item.decidedBy = actor;
  item.decidedAt = new Date().toISOString();

  appendAudit(
    data,
    role,
    "eligibility.updated",
    "eligibility",
    item.id,
    `Updated eligibility '${item.criterion.slice(0, 48)}' to ${item.status}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ eligibility: item });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
