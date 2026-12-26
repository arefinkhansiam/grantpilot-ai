import {
  EligibilityCriterion,
  KnowledgeItem,
  Opportunity,
  Proposal,
  ReadinessState,
  RequirementItem,
} from "./types";

export interface ReadinessFactor {
  id: string;
  label: string;
  weight: number;
  score: number; // 0 to 100
  weightedPoints: number;
  explanation: string;
  status: "Pass" | "Warning" | "Blocker";
}

export interface ReadinessAssessment {
  opportunityId: string;
  overallScore: number;
  state: ReadinessState;
  factors: ReadinessFactor[];
  blockers: string[];
  nextActions: string[];
  methodologyNote: string;
}

export function computeReadiness(
  opportunity: Opportunity,
  requirements: RequirementItem[],
  eligibility: EligibilityCriterion[],
  knowledge: KnowledgeItem[],
  proposal?: Proposal
): ReadinessAssessment {
  const oppReqs = requirements.filter((r) => r.opportunityId === opportunity.id);
  const oppElig = eligibility.filter((e) => e.opportunityId === opportunity.id);

  if (oppReqs.length === 0 && !proposal) {
    return {
      opportunityId: opportunity.id,
      overallScore: 0,
      state: "Not assessed",
      factors: [],
      blockers: ["No compliance requirements or proposal sections created yet."],
      nextActions: [
        "Import an RFP/grant document or add compliance requirements to begin readiness assessment.",
      ],
      methodologyNote:
        "Readiness measures internal completeness and compliance traceability only. It does not predict funding or award probability.",
    };
  }

  const blockers: string[] = [];
  const nextActions: string[] = [];

  // 1. Mandatory Requirements (Weight: 35%)
  const mandatoryReqs = oppReqs.filter((r) => r.classification === "Mandatory");
  let reqScore = 100;
  let reqExplanation = "No mandatory requirements flagged.";
  if (mandatoryReqs.length > 0) {
    const satisfied = mandatoryReqs.filter(
      (r) => r.status === "Satisfied" || r.status === "Not applicable"
    ).length;
    const atRisk = mandatoryReqs.filter((r) => r.status === "At risk");
    reqScore = Math.round((satisfied / mandatoryReqs.length) * 100);
    reqExplanation = `${satisfied} of ${mandatoryReqs.length} mandatory requirements are Satisfied/N/A.`;
    if (atRisk.length > 0) {
      blockers.push(
        `${atRisk.length} mandatory requirement(s) marked At risk (${atRisk
          .map((r) => r.code)
          .join(", ")}).`
      );
      nextActions.push(`Resolve at-risk mandatory items: ${atRisk.map((r) => r.code).join(", ")}.`);
    }
    const unresolved = mandatoryReqs.filter(
      (r) => r.status !== "Satisfied" && r.status !== "Not applicable"
    );
    if (unresolved.length > 0 && atRisk.length === 0) {
      nextActions.push(
        `Complete remaining mandatory requirements (${unresolved.map((r) => r.code).join(", ")}).`
      );
    }
  }

  // 2. Evidence & Knowledge Provenance (Weight: 20%)
  const linkedIds = new Set<string>();
  oppReqs.forEach((r) => r.linkedKnowledgeIds.forEach((id) => linkedIds.add(id)));
  const linkedKnowledge = knowledge.filter((k) => linkedIds.has(k.id));
  let evidenceScore = 50;
  let evidenceExplanation = "No organization knowledge items linked to requirements yet.";
  if (linkedKnowledge.length > 0) {
    const approved = linkedKnowledge.filter((k) => k.verificationState === "Approved").length;
    const expired = linkedKnowledge.filter((k) => k.verificationState === "Expired");
    evidenceScore = Math.round((approved / linkedKnowledge.length) * 100);
    evidenceExplanation = `${approved} of ${linkedKnowledge.length} linked knowledge items are Approved.`;
    if (expired.length > 0) {
      blockers.push(
        `${expired.length} linked knowledge item(s) are Expired (${expired
          .map((k) => k.title)
          .join(", ")}).`
      );
      nextActions.push("Renew or replace expired evidence in the Knowledge Library.");
    }
  } else if (oppReqs.length > 0) {
    nextActions.push("Link verified Knowledge Library items to compliance requirements.");
  }

  // 3. Eligibility Clarity (Weight: 15%)
  let eligScore = 100;
  let eligExplanation = "No eligibility criteria recorded yet.";
  if (oppElig.length > 0) {
    const meets = oppElig.filter((e) => e.status === "Likely meets").length;
    const disqualifying = oppElig.filter((e) => e.status === "Likely does not meet");
    const unknowns = oppElig.filter(
      (e) => e.status === "Unknown" || e.status === "Needs expert review"
    );
    eligScore = Math.round((meets / oppElig.length) * 100);
    eligExplanation = `${meets} of ${oppElig.length} eligibility criteria marked Likely meets (${unknowns.length} unknown/review).`;
    if (disqualifying.length > 0) {
      blockers.push(`${disqualifying.length} eligibility criterion marked Likely does not meet.`);
    }
    if (unknowns.length > 0) {
      nextActions.push(`Confirm ${unknowns.length} pending eligibility item(s) with human review.`);
    }
  }

  // 4. Proposal Review & Unresolved Comments (Weight: 20%)
  let reviewScore = 0;
  let reviewExplanation = "No proposal draft created for this opportunity yet.";
  if (proposal && proposal.sections.length > 0) {
    const approvedSections = proposal.sections.filter(
      (s) => s.reviewState === "Approved"
    ).length;
    const changesRequested = proposal.sections.filter(
      (s) => s.reviewState === "Changes requested"
    ).length;
    const unresolvedComments = proposal.comments.filter((c) => !c.resolved).length;
    const baseSectionScore = (approvedSections / proposal.sections.length) * 100;
    const commentPenalty = Math.min(30, unresolvedComments * 10);
    reviewScore = Math.max(0, Math.round(baseSectionScore - commentPenalty));
    reviewExplanation = `${approvedSections} of ${proposal.sections.length} sections Approved; ${unresolvedComments} unresolved comment(s).`;
    if (changesRequested > 0) {
      blockers.push(`${changesRequested} proposal section(s) have Changes requested.`);
      nextActions.push("Address reviewer feedback and resubmit requested sections.");
    }
    if (unresolvedComments > 0) {
      nextActions.push(`Resolve ${unresolvedComments} open review comment(s).`);
    }
  } else {
    nextActions.push("Create a proposal workspace and generate section outlines.");
  }

  // 5. Deadline Proximity Risk (Weight: 10%)
  let deadlineScore = 80;
  let deadlineExplanation = "Submission deadline not set.";
  if (opportunity.submissionDeadline) {
    const msLeft = new Date(opportunity.submissionDeadline).getTime() - Date.now();
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) {
      deadlineScore = 0;
      deadlineExplanation = `Submission deadline passed ${Math.abs(daysLeft)} day(s) ago.`;
      blockers.push("Submission deadline has passed.");
    } else if (daysLeft <= 5) {
      deadlineScore = 30;
      deadlineExplanation = `Urgent: ${daysLeft} day(s) remaining until submission deadline.`;
    } else if (daysLeft <= 14) {
      deadlineScore = 65;
      deadlineExplanation = `${daysLeft} day(s) remaining until submission deadline.`;
    } else {
      deadlineScore = 100;
      deadlineExplanation = `${daysLeft} day(s) remaining until submission deadline.`;
    }
  }

  const factors: ReadinessFactor[] = [
    {
      id: "mandatory-reqs",
      label: "Mandatory Requirements",
      weight: 35,
      score: reqScore,
      weightedPoints: Math.round((reqScore * 35) / 100),
      explanation: reqExplanation,
      status: reqScore === 100 ? "Pass" : reqScore >= 60 ? "Warning" : "Blocker",
    },
    {
      id: "evidence-provenance",
      label: "Verified Knowledge & Evidence",
      weight: 20,
      score: evidenceScore,
      weightedPoints: Math.round((evidenceScore * 20) / 100),
      explanation: evidenceExplanation,
      status: evidenceScore >= 80 ? "Pass" : evidenceScore >= 50 ? "Warning" : "Blocker",
    },
    {
      id: "eligibility-clarity",
      label: "Eligibility Confirmation",
      weight: 15,
      score: eligScore,
      weightedPoints: Math.round((eligScore * 15) / 100),
      explanation: eligExplanation,
      status: eligScore === 100 ? "Pass" : eligScore >= 60 ? "Warning" : "Blocker",
    },
    {
      id: "proposal-review",
      label: "Proposal Review & Comments",
      weight: 20,
      score: reviewScore,
      weightedPoints: Math.round((reviewScore * 20) / 100),
      explanation: reviewExplanation,
      status: reviewScore >= 80 ? "Pass" : reviewScore >= 40 ? "Warning" : "Blocker",
    },
    {
      id: "deadline-risk",
      label: "Schedule & Deadline Buffer",
      weight: 10,
      score: deadlineScore,
      weightedPoints: Math.round((deadlineScore * 10) / 100),
      explanation: deadlineExplanation,
      status: deadlineScore >= 70 ? "Pass" : deadlineScore >= 40 ? "Warning" : "Blocker",
    },
  ];

  const overallScore = factors.reduce((acc, f) => acc + f.weightedPoints, 0);

  let state: ReadinessState = "Needs work";
  if (blockers.length > 0 && overallScore < 55) {
    state = "At risk";
  } else if (overallScore >= 90 && blockers.length === 0) {
    state = "Ready for human approval";
  } else if (overallScore >= 70 && blockers.length === 0) {
    state = "Nearly ready";
  } else if (blockers.length > 0) {
    state = "At risk";
  }

  return {
    opportunityId: opportunity.id,
    overallScore,
    state,
    factors,
    blockers,
    nextActions,
    methodologyNote:
      "Readiness = 35% Mandatory Requirements + 20% Verified Evidence + 15% Eligibility Clarity + 20% Proposal Review + 10% Deadline Buffer. Readiness tracks internal preparation only and does not predict award probability.",
  };
}
