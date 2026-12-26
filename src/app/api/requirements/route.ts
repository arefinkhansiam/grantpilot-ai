import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { RequirementItem } from "@/lib/types";

const createReqSchema = z.object({
  opportunityId: z.string(),
  items: z
    .array(
      z.object({
        title: z.string().min(2).max(200),
        description: z.string().max(1000).default(""),
        category: z
          .enum([
            "Eligibility",
            "Technical",
            "Deliverables",
            "Compliance",
            "Financial",
            "Attachments",
            "Evaluation",
            "General",
          ])
          .default("General"),
        classification: z
          .enum(["Mandatory", "Scored", "Informational", "Unconfirmed"])
          .default("Unconfirmed"),
        sourceRef: z.string().max(200).default("Manual entry"),
        evidenceNeeded: z.string().max(300).default("TBD"),
        dueDate: z.string().max(40).default(""),
        ownerId: z.string().optional(),
      })
    )
    .min(1)
    .max(25),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession("requirement:edit");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid requirement payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === parsed.data.opportunityId);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  const existingCount = data.requirements.filter(
    (r) => r.opportunityId === opp.id
  ).length;
  const created: RequirementItem[] = parsed.data.items.map((item, idx) => ({
    id: `req_${crypto.randomUUID().slice(0, 8)}`,
    opportunityId: opp.id,
    code: `REQ-${String(existingCount + idx + 1).padStart(2, "0")}`,
    title: item.title,
    description: item.description,
    category: item.category,
    classification: item.classification,
    sourceRef: item.sourceRef,
    evidenceNeeded: item.evidenceNeeded,
    status: "Not started",
    ownerId: item.ownerId || data.members[0]?.id || "mem-1",
    dueDate: item.dueDate || opp.submissionDeadline.slice(0, 10),
    notes: "",
    linkedKnowledgeIds: [],
    confidence: "Medium",
    verifiedByHuman: false,
    isDemo: false,
  }));

  data.requirements.push(...created);
  appendAudit(
    data,
    role,
    "requirement.created",
    "requirement",
    opp.id,
    `Added ${created.length} compliance requirement(s) to ${opp.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ requirements: created }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
