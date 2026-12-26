import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { hasPermission } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const adminPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_settings"),
    brandName: z.string().min(2).max(80).optional(),
    organizationName: z.string().min(2).max(140).optional(),
    jurisdiction: z.string().min(2).max(120).optional(),
    language: z.string().min(2).max(60).optional(),
    timezone: z.string().min(2).max(60).optional(),
    currency: z.string().min(2).max(12).optional(),
    dateFormat: z.string().min(4).max(30).optional(),
    retentionDays: z.number().int().min(7).max(3650).optional(),
  }),
  z.object({
    action: z.literal("update_member_role"),
    memberId: z.string(),
    role: z.enum(["manager", "contributor", "reviewer", "admin"]),
    active: z.boolean().optional(),
  }),
]);

export async function PATCH(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = adminPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin payload." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;

  if (parsed.data.action === "update_settings") {
    if (!hasPermission(role, "admin:manage_settings")) {
      return NextResponse.json(
        { error: "Only Administrator can update workspace settings." },
        { status: 403 }
      );
    }
    const updates = { ...parsed.data };
    delete (updates as { action?: string }).action;
    Object.assign(data.settings, updates);
    appendAudit(
      data,
      role,
      "admin.settings_updated",
      "settings",
      sessionId,
      "Updated workspace localization & retention settings"
    );
    await saveWorkspace(data);
    return attachSessionCookies(
      NextResponse.json({ settings: data.settings }),
      sessionId,
      role,
      isNewSession
    );
  }

  if (parsed.data.action === "update_member_role") {
    const payload = parsed.data;
    if (!hasPermission(role, "admin:manage_roles")) {
      return NextResponse.json(
        { error: "Only Administrator can manage member roles." },
        { status: 403 }
      );
    }
    const member = data.members.find((m) => m.id === payload.memberId);
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }
    member.role = payload.role;
    if (payload.active !== undefined) {
      member.active = payload.active;
    }
    appendAudit(
      data,
      role,
      "admin.member_updated",
      "member",
      member.id,
      `Changed ${member.name} role to ${member.role} (active=${member.active})`
    );
    await saveWorkspace(data);
    return attachSessionCookies(
      NextResponse.json({ members: data.members }),
      sessionId,
      role,
      isNewSession
    );
  }

  return NextResponse.json({ error: "Unhandled admin action." }, { status: 400 });
}
