import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { hasPermission } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const patchKnowledgeSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  content: z.string().min(10).max(5000).optional(),
  provenance: z.string().min(2).max(200).optional(),
  verificationState: z
    .enum(["Draft", "Needs verification", "Approved", "Expired"])
    .optional(),
  expiresAt: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("knowledge:create");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid knowledge update." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const item = data.knowledge.find((k) => k.id === id);
  if (!item) {
    return NextResponse.json({ error: "Knowledge item not found." }, { status: 404 });
  }

  if (
    parsed.data.verificationState &&
    parsed.data.verificationState !== item.verificationState &&
    !hasPermission(role, "knowledge:verify")
  ) {
    return NextResponse.json(
      { error: "Only Proposal Manager, Reviewer, or Admin can verify knowledge items." },
      { status: 403 }
    );
  }

  Object.assign(item, parsed.data);
  item.updatedAt = new Date().toISOString();

  appendAudit(
    data,
    role,
    "knowledge.updated",
    "knowledge",
    item.id,
    `Updated knowledge '${item.title}' (${item.verificationState})`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ item });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
