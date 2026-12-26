import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { Proposal } from "@/lib/types";

const createProposalSchema = z.object({
  opportunityId: z.string(),
  title: z.string().min(3).max(200).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession("proposal:edit");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createProposalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid proposal payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === parsed.data.opportunityId);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  const approvedKnowledge = data.knowledge.filter(
    (k) => k.verificationState === "Approved"
  );
  const overview = approvedKnowledge.find(
    (k) => k.category === "Organization Overview"
  );
  const caseStudy = approvedKnowledge.find((k) => k.category === "Past Projects");
  const oppReqs = data.requirements.filter((r) => r.opportunityId === opp.id);

  const now = new Date().toISOString();
  const proposal: Proposal = {
    id: `prop_${crypto.randomUUID().slice(0, 8)}`,
    opportunityId: opp.id,
    title: parsed.data.title || `${opp.title} — Proposal Draft`,
    status: "Draft",
    sections: [
      {
        id: `sec_${crypto.randomUUID().slice(0, 8)}`,
        title: "1. Executive Summary",
        order: 1,
        content: `${overview ? overview.content : "[Organization to provide approved organization overview]"}\n\nResponse to: ${opp.title} (${opp.issuer}).\n[Organization to confirm exact requested funding amount within ${opp.awardRange || "specified range"} and project lead.]`,
        ownerId: data.members[0]?.id || "mem-1",
        reviewState: "Draft",
        wordLimit: 500,
        linkedRequirementIds: oppReqs.slice(0, 2).map((r) => r.id),
        linkedKnowledgeIds: overview ? [overview.id] : [],
        versions: [
          {
            version: 1,
            content: "Initial generated outline grounded in approved Knowledge Library.",
            savedAt: now,
            savedBy: "System Outline",
            note: "Initial outline",
          },
        ],
      },
      {
        id: `sec_${crypto.randomUUID().slice(0, 8)}`,
        title: "2. Technical Approach & Deliverables",
        order: 2,
        content: `${caseStudy ? `Prior Evidence (${caseStudy.title}): ${caseStudy.content}` : "[Organization to attach approved past performance case study]"}\n\nKey Requirements Addressed:\n${oppReqs.map((r) => `- ${r.code}: ${r.title}`).join("\n") || "- [Add compliance requirements]"}\n\n[Organization to specify staffing hours and milestone dates.]`,
        ownerId: data.members[1]?.id || "mem-2",
        reviewState: "Draft",
        wordLimit: 1500,
        linkedRequirementIds: oppReqs.map((r) => r.id),
        linkedKnowledgeIds: caseStudy ? [caseStudy.id] : [],
        versions: [
          {
            version: 1,
            content: "Initial technical section outline.",
            savedAt: now,
            savedBy: "System Outline",
            note: "Initial outline",
          },
        ],
      },
      {
        id: `sec_${crypto.randomUUID().slice(0, 8)}`,
        title: "3. Budget Narrative & Compliance",
        order: 3,
        content: `Currency: ${opp.currency} | Duration: ${opp.duration || "[Confirm duration]"}\n\n[Organization to provide line-item personnel, equipment, and indirect cost breakdown matching issuer cap.]`,
        ownerId: data.members[0]?.id || "mem-1",
        reviewState: "Draft",
        wordLimit: 800,
        linkedRequirementIds: oppReqs
          .filter((r) => r.category === "Financial" || r.category === "Compliance")
          .map((r) => r.id),
        linkedKnowledgeIds: [],
        versions: [
          {
            version: 1,
            content: "Initial budget narrative outline.",
            savedAt: now,
            savedBy: "System Outline",
            note: "Initial outline",
          },
        ],
      },
    ],
    comments: [],
    createdAt: now,
    updatedAt: now,
    isDemo: false,
  };

  data.proposals.unshift(proposal);
  appendAudit(
    data,
    role,
    "proposal.created",
    "proposal",
    proposal.id,
    `Created proposal workspace for ${opp.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ proposal }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
