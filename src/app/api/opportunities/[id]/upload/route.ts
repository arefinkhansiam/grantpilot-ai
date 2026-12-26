import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookies, requireSession } from "@/lib/api-helpers";
import {
  analyzeDocumentText,
  parseDocumentBuffer,
  validateUploadFile,
} from "@/lib/extraction";
import { appendAudit, saveWorkspace } from "@/lib/store";
import { ROLES } from "@/lib/rbac";
import { SourceDocument } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("document:upload");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { sessionId, role, isNewSession, data } = auth.ctx;
  const opp = data.opportunities.find((o) => o.id === id);
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Expected multipart/form-data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file field." }, { status: 400 });
  }

  const validationError = validateUploadFile(file.name, file.size);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const parsed = await parseDocumentBuffer(file.name, buffer);

  const actor =
    data.members.find((m) => m.role === role)?.name ?? `${ROLES[role].shortLabel} [Demo]`;

  const doc: SourceDocument = {
    id: `doc_${crypto.randomUUID().slice(0, 8)}`,
    opportunityId: id,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    uploadedBy: actor,
    processingStatus: parsed.processingStatus,
    processingNote: parsed.processingNote,
    pageCount: parsed.pageCount,
    extractedText: parsed.extractedText,
    unparsedFlags: parsed.unparsedFlags,
    isDemo: false,
  };

  data.documents.unshift(doc);

  let extraction = null;
  if (parsed.processingStatus === "Completed" && parsed.extractedText.length > 0) {
    extraction = await analyzeDocumentText(parsed.extractedText, file.name);
    opp.extractionMode = extraction.extractionMode;
    opp.summary = extraction.summary;
    opp.extractedFields = extraction.fields;
    opp.risksAndAmbiguities = extraction.risksAndAmbiguities;
    if (opp.status === "Draft" || opp.status === "Processing") {
      opp.status = "Analysis ready";
    }
    opp.updatedAt = new Date().toISOString();
  }

  appendAudit(
    data,
    role,
    "document.uploaded",
    "source_document",
    doc.id,
    `Uploaded ${file.name} (${parsed.processingStatus})`
  );
  await saveWorkspace(data);

  const res = NextResponse.json({
    document: doc,
    extraction,
    opportunity: opp,
  });
  return attachSessionCookies(res, sessionId, role, isNewSession);
}
