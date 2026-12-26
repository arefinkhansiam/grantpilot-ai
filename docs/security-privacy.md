# Security & Privacy

- **Session Isolation**: Demo visitors are isolated by an HTTP-only `gp_session_id` cookie (`src/lib/store.ts`). Resetting a demo session affects only the active `sessionId`.
- **Server-Side RBAC (`src/lib/rbac.ts` & `src/lib/api-helpers.ts`)**: Every mutating API route checks `hasPermission(role, requiredPermission)` and returns `403 Forbidden` if unauthorized.
- **Role-Based Data Redaction**: `redactForRole()` redacts `Financial & Legal` knowledge content for `contributor` sessions before sending workspace state to the client.
- **Upload Validation**: `validateUploadFile()` enforces allowed extensions (`.pdf`, `.docx`, `.txt`, `.md`) and a 10 MB size cap. Uploaded files are parsed in memory and never executed.
- **Secrets Management**: API keys are read only on the server via `process.env`. `.env.example` contains placeholders only.
