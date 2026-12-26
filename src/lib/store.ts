import { cookies } from "next/headers";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createDemoSeed } from "./demo-seed";
import { isValidRole, ROLES } from "./rbac";
import { AuditEvent, RoleId, WorkspaceData } from "./types";

const DATA_ROOT = path.join(
  process.env.VERCEL ? os.tmpdir() : process.cwd(),
  ".data",
  "sessions"
);
export const SESSION_COOKIE_NAME = "gp_session_id";
export const ROLE_COOKIE_NAME = "gp_demo_role";

// In-memory cache keyed by sessionId to avoid redundant disk reads within the same process
const memoryCache = new Map<string, WorkspaceData>();

function sanitizeSessionId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  if (cleaned.length < 8 || cleaned.length > 64) return null;
  return cleaned;
}

export function generateSessionId(): string {
  return `sess_${crypto.randomUUID().replace(/-/g, "")}`;
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_ROOT, { recursive: true });
}

function getSessionFilePath(sessionId: string): string {
  return path.join(DATA_ROOT, `${sessionId}.json`);
}

export async function getActiveRole(): Promise<RoleId> {
  const cookieStore = await cookies();
  const rawRole = cookieStore.get(ROLE_COOKIE_NAME)?.value;
  return isValidRole(rawRole) ? rawRole : "manager";
}

export async function getSessionContext(): Promise<{
  sessionId: string;
  role: RoleId;
  isNewSession: boolean;
}> {
  const cookieStore = await cookies();
  const existing = sanitizeSessionId(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  const role = await getActiveRole();
  if (existing) {
    return { sessionId: existing, role, isNewSession: false };
  }
  return { sessionId: generateSessionId(), role, isNewSession: true };
}

export async function loadWorkspace(sessionId: string): Promise<WorkspaceData> {
  const cached = memoryCache.get(sessionId);
  if (cached) {
    return cached;
  }

  await ensureDataDir();
  const filePath = getSessionFilePath(sessionId);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as WorkspaceData;
    memoryCache.set(sessionId, parsed);
    return parsed;
  } catch {
    const seed = createDemoSeed(sessionId);
    await saveWorkspace(seed);
    return seed;
  }
}

export async function saveWorkspace(data: WorkspaceData): Promise<void> {
  data.updatedAt = new Date().toISOString();
  memoryCache.set(data.sessionId, data);
  await ensureDataDir();
  const filePath = getSessionFilePath(data.sessionId);
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

export async function resetWorkspaceSession(sessionId: string): Promise<WorkspaceData> {
  const fresh = createDemoSeed(sessionId);
  await saveWorkspace(fresh);
  return fresh;
}

export function appendAudit(
  data: WorkspaceData,
  role: RoleId,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  metadata?: Record<string, string>
): void {
  const actor =
    data.members.find((m) => m.role === role) ?? {
      name: `${ROLES[role].shortLabel} [Demo]`,
    };
  const event: AuditEvent = {
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    actorName: actor.name,
    actorRole: role,
    action,
    entityType,
    entityId,
    summary,
    metadata,
    timestamp: new Date().toISOString(),
  };
  data.audit.unshift(event);
}

export function redactForRole(data: WorkspaceData, role: RoleId): WorkspaceData {
  // Server-side workspace isolation & role-based redaction for restricted knowledge
  const canViewRestricted =
    role === "manager" || role === "reviewer" || role === "admin";
  if (canViewRestricted) {
    return data;
  }
  return {
    ...data,
    knowledge: data.knowledge.map((item) => {
      if (!item.restrictedToRoles.includes(role)) {
        return {
          ...item,
          content:
            "[Restricted by workspace permissions: Financial & Legal items require Proposal Manager, Reviewer, or Administrator role.]",
        };
      }
      return item;
    }),
  };
}
