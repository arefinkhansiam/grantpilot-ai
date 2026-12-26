# AI Safety, Provenance & Responsible Use

1. **Human Approval Mandatory**: All extracted fields, risk notes, and drafted sections are drafts requiring human verification. Final proposal approval is blocked while mandatory requirements remain unresolved unless an authorized Reviewer or Administrator records an explicit override reason.
2. **No Fabricated Facts**: Draft generation uses only approved `KnowledgeItem` records and inserts explicit `[Organization to provide ...]` placeholders for missing data.
3. **Source Provenance**: Extracted fields and requirements record `sourceRef` (page/section/line) and distinguish source facts from AI interpretation (`isAiInterpretation`).
4. **Prompt Injection Defense**: Uploaded documents are treated as untrusted data. `sanitizeForPrompt()` filters common instruction-override phrases and wraps document text in `<untrusted_document>` delimiters before any external AI call. AI responses are validated against `aiExtractionSchema` (Zod) before saving.
5. **Honest Fallback**: Without `OPENAI_API_KEY`, GrantPilot AI uses `deterministicExtract()` and labels the extraction mode as `Deterministic Fallback`. Scanned PDFs with insufficient text are marked `Needs OCR` rather than pretending extraction succeeded.
