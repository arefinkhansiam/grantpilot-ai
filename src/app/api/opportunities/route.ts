import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { Opportunity } from "@/lib/types";

const createOpportunitySchema = z.object({
  title: z.string().min(3).max(200),
  issuer: z.string().min(2).max(160),
  opportunityType: z.enum([
    "grant",
    "rfp",
    "tender",
    "procurement",
    "fellowship",
    "other",
  ]),
  customType: z.string().max(80).optional(),
  jurisdiction: z.string().min(2).max(120),
  currency: z.string().min(2).max(10).default("USD"),
  publicationDate: z.string().optional().default(""),
  questionDeadline: z.string().optional().default(""),
  submissionDeadline: z.string().min(4).max(64),
  timezone: z.string().min(2).max(64).default("UTC"),
  awardRange: z.string().max(80).optional().default("Not specified"),
  duration: z.string().max(80).optional().default("Not specified"),
  url: z.string().max(300).optional().default(""),
  contact: z.string().max(160).optional().default(""),
  summary: z.string().max(2000).optional().default(""),
});

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  const { sessionId, role, isNewSession, data } = auth.ctx;
  const res = NextResponse.json({ opportunities: data.opportunities });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}

export async function POST(req: NextRequest) {
  const auth = await requireSession("opportunity:create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createOpportunitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const now = new Date().toISOString();
  const opp: Opportunity = {
    id: `opp_${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    status: "Draft",
    summary:
      parsed.data.summary ||
      "Manually created opportunity. Upload an RFP, grant notice, or supporting document to extract structured requirements.",
    extractionMode: "Manual",
    extractedFields: [],
    risksAndAmbiguities: [],
    evaluationCriteria: [],
    createdAt: now,
    updatedAt: now,
    isDemo: false,
  };

  data.opportunities.unshift(opp);
  appendAudit(
    data,
    role,
    "opportunity.created",
    "opportunity",
    opp.id,
    `Created opportunity: ${opp.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ opportunity: opp }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
