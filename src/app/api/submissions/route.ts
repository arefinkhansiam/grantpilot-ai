import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { ROLES } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const submissionSchema = z.object({
  opportunityId: z.string(),
  proposalId: z.string(),
  channel: z.string().min(2).max(160),
  referenceNumber: z.string().min(2).max(120),
  receiptNote: z.string().max(1000).default(""),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession("opportunity:transition_submit");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission record." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === parsed.data.opportunityId);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  const actor =
    data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;

  const record = {
    id: `sub_${crypto.randomUUID().slice(0, 8)}`,
    opportunityId: parsed.data.opportunityId,
    proposalId: parsed.data.proposalId,
    submittedAt: new Date().toISOString(),
    channel: parsed.data.channel,
    referenceNumber: parsed.data.referenceNumber,
    receiptNote: parsed.data.receiptNote,
    recordedBy: actor,
  };

  data.submissions.unshift(record);
  opp.status = "Submitted";
  opp.updatedAt = record.submittedAt;

  appendAudit(
    data,
    role,
    "opportunity.submitted_recorded",
    "submission_record",
    record.id,
    `Recorded manual submission (${record.referenceNumber}) via ${record.channel}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ submission: record }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
