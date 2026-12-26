# GrantPilot AI

**GrantPilot AI** is an AI-assisted proposal operations workspace for organizations responding to grants, Requests for Proposals (RFPs), tenders, and procurement notices.

## Core Capabilities
- **Opportunity Intake & Document Processing**: Create opportunities manually or upload `.pdf`, `.docx`, `.txt`, and `.md` documents. Preserves originals, detects scanned PDFs requiring OCR, and flags unparsed tables/appendices.
- **Structured Extraction (Live AI or Deterministic Fallback)**: Uses `OPENAI_API_KEY` when configured on the server; otherwise runs a deterministic pattern parser with explicit source references and transparent mode labeling.
- **Compliance Matrix & Eligibility Checklist**: Track Mandatory, Scored, and Informational requirements with source references, owners, verification checkboxes, CSV export, and human eligibility decisions.
- **Tasks & Deadlines**: List and Kanban views, priority levels, and schedule conflict warnings.
- **Organization Knowledge Library**: Reusable bios, case studies, policies, and financial records with verification states (`Draft`, `Needs verification`, `Approved`, `Expired`) and role-based redaction.
- **Proposal Editor & Review Workflow**: Multi-section editor with revision history, grounded draft assists using approved knowledge + `[Organization to provide ...]` placeholders, threaded comments, and mandatory-requirement approval gates.
- **Explainable Readiness & Export**: 5-factor weighted readiness score, Markdown/JSON package export with completeness warnings, and manual external submission logging.
- **Role-Based Demo Isolation**: Instant **Try Demo** entry at `/auth` for Proposal Manager, Contributor, Reviewer, and Administrator, backed by session-isolated server storage (`.data/sessions/<sessionId>.json`).

## Setup & Scripts
```bash
npm install
cp .env.example .env.local   # Optional: set OPENAI_API_KEY for live AI extraction
npm run dev                  # Start development server at http://localhost:3000
npm test                     # Run Vitest unit tests
npm run lint                 # Run ESLint
npm run build                # Build production Next.js bundle
```

## Environment Variables
See `.env.example`:
- `OPENAI_API_KEY` (optional): Server-side key for structured RFP extraction. Leave unset to use deterministic fallback mode.
- `OPENAI_MODEL` (optional): Defaults to `gpt-4o-mini`.
