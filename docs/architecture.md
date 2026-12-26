# System Architecture

## Overview
GrantPilot AI is built with **Next.js App Router**, **TypeScript**, and **Tailwind CSS**.

- **Public Routes**: `/`, `/auth`, `/features`, `/security`, `/architecture`, `/data`, `/presentation`, `/pitchdeck`, `/audit`.
- **Workspace Routes**: `/app`, `/app/opportunities`, `/app/opportunities/new`, `/app/opportunities/[id]`, `/app/requirements`, `/app/tasks`, `/app/knowledge`, `/app/proposals`, `/app/proposals/[id]`, `/app/reviews`, `/app/reports`, `/app/team`, `/app/admin`, `/app/audit`, `/settings`.
- **API Layer (`src/app/api/**`)**: RESTful Next.js route handlers validated with `zod`, gated by `requireSession(permission)`, and logged to the session's immutable audit list.
- **Persistence (`src/lib/store.ts`)**: Each visitor receives an HTTP-only `gp_session_id` cookie mapped to `.data/sessions/<sessionId>.json` with atomic temp-file writes and a synthetic demo seed (`src/lib/demo-seed.ts`).
