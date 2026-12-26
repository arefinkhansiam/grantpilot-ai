import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { isValidRole, ROLES } from "@/lib/rbac";
import {
  appendAudit,
  redactForRole,
  resetWorkspaceSession,
  ROLE_COOKIE_NAME,
  saveWorkspace,
} from "@/lib/store";

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const redacted = redactForRole(data, role);

  const res = NextResponse.json({
    sessionId,
    role,
    roleInfo: ROLES[role],
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    workspace: redacted,
  });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}

const sessionActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("switch_role"),
    role: z.enum(["manager", "contributor", "reviewer", "admin"]),
  }),
  z.object({
    action: z.literal("reset_demo"),
  }),
]);

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = sessionActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid session action payload." },
      { status: 400 }
    );
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;

  if (parsed.data.action === "switch_role") {
    const nextRole = parsed.data.role;
    if (!isValidRole(nextRole)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }
    appendAudit(
      data,
      nextRole,
      "session.role_switched",
      "session",
      sessionId,
      `Switched active demo role from ${role} to ${nextRole}`
    );
    await saveWorkspace(data);
    const res = NextResponse.json({ ok: true, role: nextRole });
    attachSessionCookies(res, sessionId, nextRole, isNewSession);
    res.cookies.set(ROLE_COOKIE_NAME, nextRole, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  const fresh = await resetWorkspaceSession(sessionId);
  const res = NextResponse.json({
    ok: true,
    role,
    workspace: redactForRole(fresh, role),
  });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
