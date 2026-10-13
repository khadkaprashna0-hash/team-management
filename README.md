# TeamFlow — Collaborative Task & Payment Management Platform

[![Next.js 16](https://img.shields.io/badge/Next.js-16.4.0-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3.0-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%20%2F%20Supabase-336791?logo=postgresql)](https://supabase.com/)
[![Drizzle ORM](https://img.shields.io/badge/ORM-Drizzle-C5F74F?logo=drizzle)](https://orm.drizzle.team/)
[![Tailwind CSS v4](https://img.shields.io/badge/CSS-Tailwind%20v4-38B2AC?logo=tailwindcss)](https://tailwindcss.com/)
[![Biome](https://img.shields.io/badge/Linter%20%26%20Formatter-Biome-60A5FA?logo=biome)](https://biomejs.dev/)

TeamFlow is a full-stack, enterprise-grade task and payment management application designed for agile teams, agencies, and cross-functional organizations. It solves complex task lifecycle tracking, unambiguous handover requests, subtask progression, and financial payment ledger reconciliation with precision.

---

## Key Features

- **Executive KPI Dashboard**: Real-time task breakdown by status and priority, active handovers, revenue totals, collection rates, and quick actions.
- **Interactive Kanban & List Views**: Drag-and-drop Kanban board powered by `dnd-kit` with keyboard accessibility and rapid inline status updates.
- **Unambiguous Task Transfers**: Formal handover handshake protocol (pending, accepted, rejected, cancelled) with mandatory handover notes and audit logs to eliminate lost work.
- **Subtask Progress Calculation**: Automatic derived completion percentages with real-time recalculations on subtask toggles.
- **Financial Payment Ledger**:
  - Exact 2-decimal arithmetic using integer cents (`BigInt`) to eliminate floating-point drift.
  - Tracking of agreed contract obligations, partial payment milestones, outstanding balances, and payment methods.
  - Reversible payment records with full audit trail rationale (no hard deletes).
- **Role-Based Access Control (RBAC)**: Granular workspace permissions (`owner`, `admin`, `manager`, `member`, `viewer`).
- **Activity Stream & Notifications**: Chronological audit trail for task creation, reassignments, comments, and payment status updates.
- **Light & Dark Themes**: System-aware theme toggling with curated design tokens.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router, Partial Prefetching, Turbopack) |
| **UI Library** | React 19, Radix UI primitives, Lucide Icons |
| **Styling** | Tailwind CSS v4, CSS custom properties |
| **State Management** | TanStack React Query v5 |
| **Interactivity** | dnd-kit (Kanban Board) |
| **Database & ORM** | PostgreSQL (Supabase) + Drizzle ORM |
| **Validation** | Zod schemas for all APIs and mutation payloads |
| **Linter / Formatter** | Biome (strict config) |
| **Testing** | Vitest (unit & integration), Playwright (E2E) |

---

## Getting Started

### 1. Prerequisites
- [Bun](https://bun.sh/) (recommended) or Node.js >= 20.x

### 2. Installation
```bash
# Clone the repository and install dependencies
git clone https://github.com/your-org/teamflow.git
cd teamflow
bun install
```

### 3. Environment Configuration
Copy the example environment file:
```bash
cp .env.example .env.local
```

Populate the required credentials in `.env.local`:
```env
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
DATABASE_URL="postgresql://postgres:password@db.your-project.supabase.co:5432/postgres"
```

### 4. Database Migrations
```bash
bun run db:migrate
```

### 5. Start Development Server
```bash
bun run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## Project Structure

```
├── docs/                 # System architecture, database schema, and workflows
│   ├── architecture.md
│   ├── database.md
│   ├── workflows.md
│   └── deployment.md
├── e2e/                  # Playwright end-to-end tests
├── src/
│   ├── app/              # Next.js App Router pages and Route Handlers
│   │   ├── api/          # RESTful JSON API endpoints
│   │   ├── dashboard/    # Executive KPI Dashboard
│   │   ├── tasks/        # List view, Kanban board, and Task Detail
│   │   ├── payments/     # Financial ledger & obligations
│   │   ├── projects/     # Projects management
│   │   ├── members/      # Workspace roster
│   │   └── ...
│   ├── components/       # Reusable UI & layout components
│   │   ├── ui/           # Radix UI primitives (Button, Dialog, Select, etc.)
│   │   ├── layout/       # AppShell, Sidebar, Header
│   │   ├── kanban/       # Drag-and-drop task board
│   │   └── tasks/        # Task detail client & forms
│   ├── db/               # Drizzle ORM schema, relations, & migrations
│   ├── lib/              # Decimal calculations, Supabase clients, utils
│   ├── server/           # Business services, permissions, repositories
│   └── types/            # TypeScript domain types & interfaces
├── tests/                # Vitest unit and integration test suites
├── biome.json            # Biome linting & formatting configuration
├── drizzle.config.ts     # Drizzle Kit configuration
└── next.config.ts        # Next.js 16 configuration
```

---

## Quality Assurance & Verification

```bash
# Run Biome linter and formatter checks
bun run lint

# Run Unit and Integration tests with Vitest
bun run test

# Run End-to-End Playwright tests
bun run test:e2e

# Build production bundle with Next.js Turbopack
bun run build
```

---

## Documentation

For in-depth architectural and operational guides, see:
- [Architecture & Design](docs/architecture.md)
- [Database Schema & Models](docs/database.md)
- [Business Workflows & Handover Lifecycle](docs/workflows.md)
- [Deployment & CI Setup](docs/deployment.md)

---

## License

This project is licensed under the MIT License.
