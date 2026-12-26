import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";

const patchReqSchema = z.object({
  status: z
    .enum([
      "Not started",
      "In progress",
      "Satisfied",
      "Needs review",
      "Not applicable",
      "At risk",
    ])
    .optional(),
  classification: z
    .enum(["Mandatory", "Scored", "Informational", "Unconfirmed"])
    .optional(),
  ownerId: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().max(1000).optional(),
  evidenceNeeded: z.string().max(300).optional(),
  verifiedByHuman: z.boolean().optional(),
  linkedKnowledgeIds: z.array(z.string()).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("requirement:edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid requirement update." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const item = data.requirements.find((r) => r.id === id);
  if (!item) {
    return NextResponse.json({ error: "Requirement not found." }, { status: 404 });
  }

  Object.assign(item, parsed.data);
  appendAudit(
    data,
    role,
    "requirement.updated",
    "requirement",
    item.id,
    `Updated ${item.code} (${item.status})`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ requirement: item });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
