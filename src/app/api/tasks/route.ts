import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { TaskItem } from "@/lib/types";

const createTaskSchema = z.object({
  opportunityId: z.string(),
  requirementId: z.string().optional(),
  title: z.string().min(2).max(200),
  description: z.string().max(1500).default(""),
  ownerId: z.string().default("mem-1"),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).default("Medium"),
  dueDate: z.string().min(4).max(40),
  dependencies: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession("task:create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === parsed.data.opportunityId);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  let scheduleWarning: string | undefined;
  if (opp.submissionDeadline && parsed.data.dueDate > opp.submissionDeadline.slice(0, 10)) {
    scheduleWarning = `Task due date (${parsed.data.dueDate}) is after opportunity submission deadline (${opp.submissionDeadline.slice(0, 10)}).`;
  }

  const now = new Date().toISOString();
  const task: TaskItem = {
    id: `task_${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    status: "Todo",
    scheduleWarning,
    comments: [],
    createdAt: now,
    updatedAt: now,
    isDemo: false,
  };

  data.tasks.unshift(task);
  if (parsed.data.requirementId) {
    const reqItem = data.requirements.find((r) => r.id === parsed.data.requirementId);
    if (reqItem) reqItem.linkedTaskId = task.id;
  }

  appendAudit(
    data,
    role,
    "task.created",
    "task",
    task.id,
    `Created task: ${task.title}`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({ task }, { status: 201 });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
