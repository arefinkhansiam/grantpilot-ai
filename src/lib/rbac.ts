import { RoleId } from "./types";

export type Permission =
  | "opportunity:create"
  | "opportunity:edit"
  | "opportunity:delete"
  | "opportunity:transition_submit"
  | "document:upload"
  | "requirement:edit"
  | "task:create"
  | "task:edit"
  | "knowledge:create"
  | "knowledge:verify"
  | "knowledge:view_restricted"
  | "proposal:edit"
  | "proposal:submit_review"
  | "proposal:approve"
  | "proposal:override_blockers"
  | "proposal:export"
  | "admin:manage_roles"
  | "admin:manage_settings"
  | "admin:view_audit"
  | "admin:reset_session";

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  description: string;
  permissions: Permission[];
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  manager: {
    id: "manager",
    label: "Proposal Manager / Owner",
    shortLabel: "Proposal Manager",
    description:
      "Creates opportunities, uploads RFPs, assigns requirements and tasks, manages knowledge, and exports packages.",
    permissions: [
      "opportunity:create",
      "opportunity:edit",
      "opportunity:transition_submit",
      "document:upload",
      "requirement:edit",
      "task:create",
      "task:edit",
      "knowledge:create",
      "knowledge:verify",
      "knowledge:view_restricted",
      "proposal:edit",
      "proposal:submit_review",
      "proposal:override_blockers",
      "proposal:export",
      "admin:reset_session",
    ],
  },
  contributor: {
    id: "contributor",
    label: "Writer / Contributor",
    shortLabel: "Contributor",
    description:
      "Works on assigned tasks and proposal sections, attaches evidence, and submits drafts for internal review.",
    permissions: [
      "requirement:edit",
      "task:edit",
      "knowledge:create",
      "proposal:edit",
      "proposal:submit_review",
    ],
  },
  reviewer: {
    id: "reviewer",
    label: "Reviewer / Approver",
    shortLabel: "Reviewer",
    description:
      "Audits compliance requirements, adds review comments, requests changes, and approves or rejects proposal sections.",
    permissions: [
      "knowledge:verify",
      "knowledge:view_restricted",
      "proposal:approve",
      "proposal:override_blockers",
      "proposal:export",
    ],
  },
  admin: {
    id: "admin",
    label: "Administrator",
    shortLabel: "Administrator",
    description:
      "Manages workspace members, roles, localization settings, retention controls, and full audit history.",
    permissions: [
      "opportunity:create",
      "opportunity:edit",
      "opportunity:delete",
      "opportunity:transition_submit",
      "document:upload",
      "requirement:edit",
      "task:create",
      "task:edit",
      "knowledge:create",
      "knowledge:verify",
      "knowledge:view_restricted",
      "proposal:edit",
      "proposal:submit_review",
      "proposal:approve",
      "proposal:override_blockers",
      "proposal:export",
      "admin:manage_roles",
      "admin:manage_settings",
      "admin:view_audit",
      "admin:reset_session",
    ],
  },
};

export function hasPermission(role: RoleId, permission: Permission): boolean {
  return ROLES[role]?.permissions.includes(permission) ?? false;
}

export function isValidRole(role: string | undefined | null): role is RoleId {
  return (
    role === "manager" ||
    role === "contributor" ||
    role === "reviewer" ||
    role === "admin"
  );
}
