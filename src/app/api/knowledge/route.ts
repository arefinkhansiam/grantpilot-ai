import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { KnowledgeItem } from "@/lib/types";

const createKnowledgeSchema = z.object({
  title: z.string().min(3).max(200),
  category: z.enum([
    "Organization Overview",
    "Past Projects",
    "Team & Qualifications",
    "Policies & Compliance",
    "Financial & Legal",
    "Standard Answers",
    "Methodology",
  ]),
  content: z.string().min(10).max(5000),
  provenance: z.string().min(2).max(200),
  expiresAt: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession("knowledge:create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid knowledge item payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const owner = data.members.find((m) => m.role === role) ?? data.members[0];
  const isFinancial = parsed.data.category === "Financial & Legal";

  const item: KnowledgeItem = {
    id: `know_${crypto.randomUUID().slice(0, 8)}`,
    title: parsed.data.title,
    category: parsed.data.category,
    content: parsed.data.content,
    provenance: parsed.data.provenance,
    ownerId: owner.id,
    updatedAt: new Date().toISOString(),
    expiresAt: parsed.data.expiresAt,
    verificationState: "Needs verification",
    restrictedToRoles: isFinancial
      ? ["manager", "reviewer", "admin"]
      : ["manager", "contributor", "reviewer", "admin"],
    tags: parsed.data.tags,
    isDemo: false,
  };

  data.knowledge.unshift(item);
  appendAudit(
    data,
    role,
    "knowledge.created",
    "knowledge",
    item.id,
    `Added knowledge item: ${item.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ item }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
