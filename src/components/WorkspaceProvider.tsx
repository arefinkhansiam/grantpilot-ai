"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { hasPermission, Permission, RoleDefinition, ROLES } from "@/lib/rbac";
import { RoleId, WorkspaceData } from "@/lib/types";

interface WorkspaceContextValue {
  workspace: WorkspaceData | null;
  role: RoleId;
  roleInfo: RoleDefinition;
  aiConfigured: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  switchRole: (nextRole: RoleId) => Promise<void>;
  resetDemo: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [role, setRole] = useState<RoleId>("manager");
  const [aiConfigured, setAiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/session", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to load workspace (${res.status})`);
      }
      const json = (await res.json()) as {
        role: RoleId;
        aiConfigured: boolean;
        workspace: WorkspaceData;
      };
      setRole(json.role);
      setAiConfigured(json.aiConfigured);
      setWorkspace(json.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/session", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load workspace (${res.status})`);
        }
        return (await res.json()) as {
          role: RoleId;
          aiConfigured: boolean;
          workspace: WorkspaceData;
        };
      })
      .then((json) => {
        if (!active) return;
        setRole(json.role);
        setAiConfigured(json.aiConfigured);
        setWorkspace(json.workspace);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load workspace.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const switchRole = useCallback(
    async (nextRole: RoleId) => {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch_role", role: nextRole }),
      });
      if (!res.ok) {
        throw new Error("Failed to switch role.");
      }
      await refresh();
    },
    [refresh]
  );

  const resetDemo = useCallback(async () => {
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_demo" }),
    });
    if (!res.ok) {
      throw new Error("Failed to reset demo session.");
    }
    await refresh();
  }, [refresh]);

  const can = useCallback(
    (permission: Permission) => hasPermission(role, permission),
    [role]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        workspace,
        role,
        roleInfo: ROLES[role],
        aiConfigured,
        loading,
        error,
        refresh,
        switchRole,
        resetDemo,
        can,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
