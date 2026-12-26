import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { ROLES } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const patchTaskSchema = z.object({
  status: z.enum(["Todo", "In progress", "Blocked", "Done"]).optional(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
  ownerId: z.string().optional(),
  dueDate: z.string().optional(),
  comment: z.string().min(1).max(800).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("task:edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task update." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const task = data.tasks.find((t) => t.id === id);
  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  if (parsed.data.status) task.status = parsed.data.status;
  if (parsed.data.priority) task.priority = parsed.data.priority;
  if (parsed.data.ownerId) task.ownerId = parsed.data.ownerId;
  if (parsed.data.dueDate) task.dueDate = parsed.data.dueDate;

  if (parsed.data.comment) {
    const actor =
      data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;
    task.comments.push({
      id: `tc_${crypto.randomUUID().slice(0, 8)}`,
      authorName: actor,
      role,
      body: parsed.data.comment,
      createdAt: new Date().toISOString(),
    });
  }

  task.updatedAt = new Date().toISOString();
  appendAudit(
    data,
    role,
    "task.updated",
    "task",
    task.id,
    `Updated task '${task.title}' (${task.status})`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ task });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
