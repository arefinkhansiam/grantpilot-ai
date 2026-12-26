import { NextResponse } from "next/server";
import { hasPermission, Permission } from "./rbac";
import {
  getSessionContext,
  loadWorkspace,
  ROLE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "./store";
import { RoleId, WorkspaceData } from "./types";

export interface SessionContextResult {
  sessionId: string;
  role: RoleId;
  isNewSession: boolean;
  data: WorkspaceData;
}

export async function requireSession(
  requiredPermission?: Permission
): Promise<
  | { ok: true; ctx: SessionContextResult }
  | { ok: false; response: NextResponse }
> {
  const { sessionId, role, isNewSession } = await getSessionContext();
  if (requiredPermission && !hasPermission(role, requiredPermission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Permission denied: role '${role}' does not have '${requiredPermission}'.`,
        },
        { status: 403 }
      ),
    };
  }
  const data = await loadWorkspace(sessionId);
  return {
    ok: true,
    ctx: { sessionId, role, isNewSession, data },
  };
}

export function attachSessionCookies(
  res: NextResponse,
  sessionId: string,
  role: RoleId,
  isNewSession: boolean
): NextResponse {
  if (isNewSession) {
    res.cookies.set(SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  res.cookies.set(ROLE_COOKIE_NAME, role, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
