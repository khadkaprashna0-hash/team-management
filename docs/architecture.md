# Architecture & Technical Design

## 1. System Overview

TeamFlow is a full-stack collaborative Task, Team Assignment, and Financial Payment Management web application built with:
- **Next.js 16 (App Router)** with Partial Prefetching (PPR) and Turbopack compiler.
- **React 19** with Server and Client Components, React 19 hooks (`use`, transitions), and optimistic updates.
- **TypeScript 5.x** in strict mode (`noImplicitAny`, `strictNullChecks`).
- **PostgreSQL via Supabase** with **Drizzle ORM** type-safe schema definitions and automated versioned SQL migrations.
- **Tailwind CSS v4** with a custom design system tokens, CSS variables, and light/dark theme support.
- **TanStack React Query v5** for client-side asynchronous state caching, background invalidation, and mutation management.
- **dnd-kit** for interactive drag-and-drop Kanban task boards with keyboard accessibility fallbacks.
- **Biome** for lightning-fast linting, formatting, and import organization.
- **Vitest & Playwright** for comprehensive unit, integration, and end-to-end testing.

---

## 2. Layered Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       Client Layer                          │
│  - App Router Pages (/dashboard, /tasks, /payments, etc.)  │
│  - Radix UI & Custom Design System Components              │
│  - TanStack React Query v5 (Caching & Invalidation)         │
│  - dnd-kit Drag and Drop Task Columns                       │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / JSON
┌──────────────────────────────▼──────────────────────────────┐
│                    Route Handler API Layer                  │
│  - /api/tasks, /api/transfers, /api/payments, etc.          │
│  - Zod Request Body & Parameter Validation                  │
│  - Session Resolution & Role Authorization Checks           │
└──────────────────────────────┬──────────────────────────────┘
                               │ Typed Service Invocations
┌──────────────────────────────▼──────────────────────────────┐
│                     Domain Service Layer                    │
│  - TaskService (State machines, assignment guards)          │
│  - TransferService (Handover request & response lifecycles) │
│  - PaymentService (Ledger calculations, reversal audit)     │
│  - NotificationService (In-app alerts on events)            │
└──────────────────────────────┬──────────────────────────────┘
                               │ Normalized Entities
┌──────────────────────────────▼──────────────────────────────┐
│                   Domain Repository Layer                   │
│  - Centralized Workspace, Project, Task, Payment Repos      │
│  - Normalized in-memory seed and persistence adapters       │
│  - Full Drizzle ORM Schema & PostgreSQL Migrations          │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Data Integrity & Financial Precision

All monetary amounts are represented as integer cents (`BigInt`) during intermediate calculation and stored as fixed two-decimal strings (`100.00`). Floating-point arithmetic inaccuracies (e.g. `0.1 + 0.2 = 0.30000000000000004`) are eliminated at the domain boundary:

```typescript
// Example from src/lib/calculations.ts
export const toCents = (dollars: number | string): bigint => {
  const [whole = "0", fraction = "0"] = String(dollars).trim().split(".");
  const paddedFraction = fraction.padEnd(2, "0").slice(0, 2);
  return BigInt(whole) * BigInt(100) + BigInt(paddedFraction);
};
```

All payment totals, partial collections, and outstanding obligations adhere strictly to:
$$\text{Outstanding Balance} = \text{Agreed Amount} - \sum(\text{Active Non-Reversed Records})$$

---

## 4. Authorization & Role-Based Access Control (RBAC)

Every workspace member possesses a defined role:
- **`owner`**: Complete administrative authority, workspace deletion, member management, financial adjustments.
- **`admin`**: Project creation, member management, task assignment, financial ledger creation and reversals.
- **`manager`**: Project management, task creation and reassignment, payment obligation logging.
- **`member`**: Assigned task execution, subtask progression, initiating handovers to team members.
- **`viewer`**: Read-only visibility over tasks, projects, and dashboard metrics.

Role verification is executed server-side in `src/server/permissions.ts` before any mutation is committed.
