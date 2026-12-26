import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { computeReadiness } from "@/lib/readiness";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { OpportunityStatus } from "@/lib/types";

const ALLOWED_TRANSITIONS: Record<OpportunityStatus, OpportunityStatus[]> = {
  Draft: ["Processing", "Analysis ready", "In preparation", "Withdrawn"],
  Processing: ["Analysis ready", "Draft", "Withdrawn"],
  "Analysis ready": ["In preparation", "Internal review", "Withdrawn"],
  "In preparation": ["Internal review", "Analysis ready", "Withdrawn"],
  "Internal review": ["Approved", "In preparation", "Withdrawn"],
  Approved: ["Submitted", "Internal review", "Withdrawn"],
  Submitted: ["Won", "Lost", "Withdrawn"],
  Won: [],
  Lost: [],
  Withdrawn: ["Draft"],
};

const patchSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  issuer: z.string().min(2).max(160).optional(),
  summary: z.string().max(3000).optional(),
  submissionDeadline: z.string().max(64).optional(),
  questionDeadline: z.string().max(64).optional(),
  awardRange: z.string().max(80).optional(),
  status: z
    .enum([
      "Draft",
      "Processing",
      "Analysis ready",
      "In preparation",
      "Internal review",
      "Approved",
      "Submitted",
      "Won",
      "Lost",
      "Withdrawn",
    ])
    .optional(),
  confirmExternalSubmission: z.boolean().optional(),
  correctedField: z
    .object({
      key: z.string(),
      userCorrectedValue: z.string(),
    })
    .optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === id);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  const proposal = data.proposals.find((p) => p.opportunityId === id);
  const readiness = computeReadiness(
    opp,
    data.requirements,
    data.eligibility,
    data.knowledge,
    proposal
  );

  const res = NextResponse.json({
    opportunity: opp,
    documents: data.documents.filter((d) => d.opportunityId === id),
    requirements: data.requirements.filter((r) => r.opportunityId === id),
    eligibility: data.eligibility.filter((e) => e.opportunityId === id),
    tasks: data.tasks.filter((t) => t.opportunityId === id),
    proposal: proposal || null,
    readiness,
  });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("opportunity:edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === id);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  if (parsed.data.status && parsed.data.status !== opp.status) {
    const allowed = ALLOWED_TRANSITIONS[opp.status] || [];
    if (!allowed.includes(parsed.data.status)) {
      return NextResponse.json(
        {
          error: `Invalid workflow transition from '${opp.status}' to '${parsed.data.status}'.`,
        },
        { status: 400 }
      );
    }
    if (
      parsed.data.status === "Submitted" &&
      !parsed.data.confirmExternalSubmission
    ) {
      return NextResponse.json(
        {
          error:
            "Cannot mark Submitted without explicit human confirmation of external submission.",
        },
        { status: 400 }
      );
    }
    const prev = opp.status;
    opp.status = parsed.data.status;
    appendAudit(
      data,
      role,
      "opportunity.status_changed",
      "opportunity",
      opp.id,
      `Transitioned opportunity status from ${prev} to ${opp.status}`
    );
  }

  if (parsed.data.title) opp.title = parsed.data.title;
  if (parsed.data.issuer) opp.issuer = parsed.data.issuer;
  if (parsed.data.summary !== undefined) opp.summary = parsed.data.summary;
  if (parsed.data.submissionDeadline)
    opp.submissionDeadline = parsed.data.submissionDeadline;
  if (parsed.data.questionDeadline !== undefined)
    opp.questionDeadline = parsed.data.questionDeadline;
  if (parsed.data.awardRange !== undefined) opp.awardRange = parsed.data.awardRange;

  if (parsed.data.correctedField) {
    const field = opp.extractedFields.find(
      (f) => f.key === parsed.data.correctedField?.key
    );
    if (field) {
      field.userCorrectedValue = parsed.data.correctedField.userCorrectedValue;
      appendAudit(
        data,
        role,
        "opportunity.field_corrected",
        "opportunity",
        opp.id,
        `User corrected extracted field '${field.label}'`
      );
    }
  }

  opp.updatedAt = new Date().toISOString();
  await saveWorkspace(data);

  const res = NextResponse.json({ opportunity: opp });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("opportunity:delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { sessionId, role, isNewSession, data } = auth.ctx;
  const idx = data.opportunities.findIndex((o) => o.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }
  const [removed] = data.opportunities.splice(idx, 1);
  data.documents = data.documents.filter((d) => d.opportunityId !== id);
  data.requirements = data.requirements.filter((r) => r.opportunityId !== id);
  data.eligibility = data.eligibility.filter((e) => e.opportunityId !== id);
  data.tasks = data.tasks.filter((t) => t.opportunityId !== id);
  data.proposals = data.proposals.filter((p) => p.opportunityId !== id);

  appendAudit(
    data,
    role,
    "opportunity.deleted",
    "opportunity",
    id,
    `Deleted opportunity: ${removed.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ ok: true });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
