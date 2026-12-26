import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import { hasPermission, ROLES } from "@/lib/rbac";
import { appendAudit, saveWorkspace } from "@/lib/store";

const patchProposalSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_section"),
    sectionId: z.string(),
    title: z.string().min(2).max(160).optional(),
    content: z.string().max(30000),
    note: z.string().max(200).optional(),
    linkedKnowledgeIds: z.array(z.string()).optional(),
  }),
  z.object({
    action: z.literal("add_section"),
    title: z.string().min(2).max(160),
    wordLimit: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("submit_section_review"),
    sectionId: z.string(),
  }),
  z.object({
    action: z.literal("review_section"),
    sectionId: z.string(),
    decision: z.enum(["Approved", "Changes requested"]),
    reviewNote: z.string().max(1000).default(""),
    overrideReason: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("add_comment"),
    sectionId: z.string(),
    body: z.string().min(1).max(1000),
  }),
  z.object({
    action: z.literal("resolve_comment"),
    commentId: z.string(),
  }),
  z.object({
    action: z.literal("generate_assist"),
    sectionId: z.string(),
    mode: z.enum(["draft_from_knowledge", "shorten", "check_requirements"]),
  }),
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchProposalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid proposal action." }, { status: 400 });
  }

  const { sessionId, role, isNewSession, data } = auth.ctx;
  const proposal = data.proposals.find((p) => p.id === id);
  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  }

  const actor =
    data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;
  const payload = parsed.data;
  const now = new Date().toISOString();

  if (payload.action === "save_section") {
    if (!hasPermission(role, "proposal:edit")) {
      return NextResponse.json({ error: "Role cannot edit proposal sections." }, { status: 403 });
    }
    const sec = proposal.sections.find((s) => s.id === payload.sectionId);
    if (!sec) return NextResponse.json({ error: "Section not found." }, { status: 404 });
    if (payload.title) sec.title = payload.title;
    sec.content = payload.content;
    if (payload.linkedKnowledgeIds) sec.linkedKnowledgeIds = payload.linkedKnowledgeIds;
    sec.versions.push({
      version: sec.versions.length + 1,
      content: payload.content,
      savedAt: now,
      savedBy: actor,
      note: payload.note || "Manual edit",
    });
    if (sec.reviewState === "Approved") {
      sec.reviewState = "Draft";
    }
    proposal.updatedAt = now;
    appendAudit(data, role, "proposal.section_saved", "proposal_section", sec.id, `Saved ${sec.title} (v${sec.versions.length})`);
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "add_section") {
    if (!hasPermission(role, "proposal:edit")) {
      return NextResponse.json({ error: "Role cannot add proposal sections." }, { status: 403 });
    }
    const newSec = {
      id: `sec_${crypto.randomUUID().slice(0, 8)}`,
      title: payload.title,
      order: proposal.sections.length + 1,
      content: "[Organization to draft section content using approved Knowledge Library items.]",
      ownerId: data.members[0]?.id || "mem-1",
      reviewState: "Draft" as const,
      wordLimit: payload.wordLimit,
      linkedRequirementIds: [],
      linkedKnowledgeIds: [],
      versions: [
        {
          version: 1,
          content: "[Organization to draft section content using approved Knowledge Library items.]",
          savedAt: now,
          savedBy: actor,
          note: "Section created",
        },
      ],
    };
    proposal.sections.push(newSec);
    proposal.updatedAt = now;
    appendAudit(data, role, "proposal.section_added", "proposal_section", newSec.id, `Added section: ${newSec.title}`);
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "submit_section_review") {
    if (!hasPermission(role, "proposal:submit_review")) {
      return NextResponse.json({ error: "Role cannot submit for review." }, { status: 403 });
    }
    const sec = proposal.sections.find((s) => s.id === payload.sectionId);
    if (!sec) return NextResponse.json({ error: "Section not found." }, { status: 404 });
    sec.reviewState = "In review";
    proposal.status = "In review";
    proposal.updatedAt = now;
    appendAudit(data, role, "proposal.submitted_for_review", "proposal_section", sec.id, `Submitted ${sec.title} for review`);
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "review_section") {
    if (!hasPermission(role, "proposal:approve")) {
      return NextResponse.json({ error: "Only Reviewer or Administrator can approve or request changes." }, { status: 403 });
    }
    const sec = proposal.sections.find((s) => s.id === payload.sectionId);
    if (!sec) return NextResponse.json({ error: "Section not found." }, { status: 404 });

    if (payload.decision === "Approved") {
      // Check if mandatory requirements for this opportunity are unresolved
      const unresolvedMandatory = data.requirements.filter(
        (r) =>
          r.opportunityId === proposal.opportunityId &&
          r.classification === "Mandatory" &&
          r.status !== "Satisfied" &&
          r.status !== "Not applicable"
      );
      const allOtherApproved = proposal.sections
        .filter((s) => s.id !== sec.id)
        .every((s) => s.reviewState === "Approved");

      if (allOtherApproved && unresolvedMandatory.length > 0) {
        if (!payload.overrideReason || payload.overrideReason.trim().length < 5) {
          return NextResponse.json(
            {
              error: `Final proposal approval blocked: ${unresolvedMandatory.length} mandatory requirement(s) unresolved (${unresolvedMandatory.map((r) => r.code).join(", ")}). Provide an override reason to proceed.`,
              requiresOverride: true,
            },
            { status: 409 }
          );
        }
        if (!hasPermission(role, "proposal:override_blockers")) {
          return NextResponse.json({ error: "Role cannot override mandatory blockers." }, { status: 403 });
        }
        proposal.overrideReason = payload.overrideReason;
        proposal.overriddenBy = actor;
      }
    }

    sec.reviewState = payload.decision;
    sec.lastReviewedBy = actor;
    sec.lastReviewedAt = now;
    sec.reviewNote = payload.reviewNote;

    const allApproved = proposal.sections.every((s) => s.reviewState === "Approved");
    const anyChanges = proposal.sections.some((s) => s.reviewState === "Changes requested");
    proposal.status = allApproved ? "Approved" : anyChanges ? "Changes requested" : "In review";
    proposal.updatedAt = now;

    appendAudit(
      data,
      role,
      `proposal.${payload.decision === "Approved" ? "approved" : "changes_requested"}`,
      "proposal_section",
      sec.id,
      `${payload.decision} ${sec.title}${payload.overrideReason ? ` (Override: ${payload.overrideReason})` : ""}`
    );
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "add_comment") {
    const comment = {
      id: `pc_${crypto.randomUUID().slice(0, 8)}`,
      sectionId: payload.sectionId,
      authorName: actor,
      role,
      body: payload.body,
      resolved: false,
      createdAt: now,
    };
    proposal.comments.push(comment);
    proposal.updatedAt = now;
    appendAudit(data, role, "proposal.comment_added", "proposal", proposal.id, `Commented on section ${payload.sectionId}`);
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "resolve_comment") {
    const comment = proposal.comments.find((c) => c.id === payload.commentId);
    if (!comment) return NextResponse.json({ error: "Comment not found." }, { status: 404 });
    comment.resolved = true;
    proposal.updatedAt = now;
    appendAudit(data, role, "proposal.comment_resolved", "proposal", proposal.id, `Resolved review comment ${comment.id}`);
    await saveWorkspace(data);
    return attachSessionCookies(NextResponse.json({ proposal }), sessionId, role, isNewSession);
  }

  if (payload.action === "generate_assist") {
    if (!hasPermission(role, "proposal:edit")) {
      return NextResponse.json({ error: "Role cannot generate drafts." }, { status: 403 });
    }
    const sec = proposal.sections.find((s) => s.id === payload.sectionId);
    if (!sec) return NextResponse.json({ error: "Section not found." }, { status: 404 });

    const approvedKnowledge = data.knowledge.filter(
      (k) =>
        k.verificationState === "Approved" &&
        (sec.linkedKnowledgeIds.length === 0 || sec.linkedKnowledgeIds.includes(k.id))
    );
    const linkedReqs = data.requirements.filter((r) =>
      sec.linkedRequirementIds.includes(r.id)
    );

    let preview = sec.content;
    let provenanceNote = "Grounded strictly in approved Knowledge Library items (no fabricated facts).";

    if (payload.mode === "draft_from_knowledge") {
      const knowledgeBlock =
        approvedKnowledge.length > 0
          ? approvedKnowledge
              .slice(0, 2)
              .map((k) => `[Source: ${k.title}]\n${k.content}`)
              .join("\n\n")
          : "[No approved Knowledge Library items linked yet. Add or approve items in Knowledge Library.]";
      const reqBlock =
        linkedReqs.length > 0
          ? `\n\nAddressed Requirements:\n${linkedReqs.map((r) => `- ${r.code}: ${r.title} (${r.sourceRef})`).join("\n")}`
          : "";
      preview = `${knowledgeBlock}${reqBlock}\n\n[Organization to confirm project-specific staffing, dates, and budget figures.]`;
    } else if (payload.mode === "shorten") {
      const words = sec.content.split(/\s+/).filter(Boolean);
      preview =
        words.length > 60
          ? words.slice(0, Math.ceil(words.length * 0.65)).join(" ") +
            "\n\n[Shortened draft: verify all mandatory requirements remain covered.]"
          : sec.content;
      provenanceNote = "Condensed existing text by ~35% without adding new claims.";
    } else if (payload.mode === "check_requirements") {
      const missing = linkedReqs.filter((r) => r.status !== "Satisfied");
      preview = `${sec.content}\n\n---\n[Compliance Check Note (${new Date().toISOString().slice(0, 10)}): ${
        missing.length === 0
          ? "All linked requirements are marked Satisfied."
          : `Unresolved linked requirements: ${missing.map((r) => `${r.code} (${r.status})`).join(", ")}.`
      }]`;
      provenanceNote = "Checked section against linked Compliance Matrix rows.";
    }

    return attachSessionCookies(
      NextResponse.json({
        preview,
        provenanceNote,
        aiConfigured: Boolean(process.env.OPENAI_API_KEY),
      }),
      sessionId,
      role,
      isNewSession
    );
  }

  return NextResponse.json({ error: "Unhandled action." }, { status: 400 });
}
