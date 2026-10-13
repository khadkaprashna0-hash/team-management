# Database Schema & Data Models

## 1. Overview

TeamFlow uses PostgreSQL defined with **Drizzle ORM** in `src/db/schema/index.ts`. All relations, foreign key constraints, enum types, indices, and check constraints are managed declaratively.

---

## 2. Entity Relational Model

```
                    ┌──────────────┐
                    │    Users     │
                    └──────┬───────┘
                           │ 1:N
                           ▼
┌──────────────┐    ┌──────────────┐
│  Workspaces  ├────┤   Members    │
└──────┬───────┘ 1:N└──────┬───────┘
       │ 1:N               │
       ▼                   ▼
┌──────────────┐    ┌──────────────┐
│   Projects   ├────┤    Tasks     │
└──────────────┘ 1:N└──────┬───────┘
                           │ 1:N
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
 ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
 │   Subtasks   │   │  Transfers   │   │   Comments   │
 └──────────────┘   └──────────────┘   └──────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │ Payment Obl. │
                    └──────┬───────┘
                           │ 1:N
                           ▼
                    ┌──────────────┐
                    │ Payment Rec. │
                    └──────────────┘
```

---

## 3. Normalized Tables

### `users`
- `id` (uuid, primary key)
- `email` (varchar 255, unique, not null)
- `full_name` (varchar 255, not null)
- `avatar_url` (text)
- `created_at`, `updated_at` (timestamptz)

### `workspaces`
- `id` (uuid, primary key)
- `name` (varchar 255, not null)
- `slug` (varchar 255, unique, not null)
- `currency` (varchar 3, default 'USD')
- `created_at`, `updated_at` (timestamptz)

### `workspace_members`
- `id` (uuid, primary key)
- `workspace_id` (uuid, fk -> workspaces.id, cascade)
- `user_id` (uuid, fk -> users.id, cascade)
- `role` (enum: `owner`, `admin`, `manager`, `member`, `viewer`)
- Unique constraint: `(workspace_id, user_id)`

### `projects`
- `id` (uuid, primary key)
- `workspace_id` (uuid, fk -> workspaces.id)
- `name` (varchar 255, not null)
- `description` (text)
- `status` (enum: `planning`, `active`, `on_hold`, `completed`, `archived`)
- `manager_id` (uuid, fk -> users.id, nullable)
- `start_date`, `due_date` (timestamptz)

### `tasks`
- `id` (uuid, primary key)
- `workspace_id`, `project_id` (uuid, fk)
- `title` (varchar 255, not null)
- `description` (text)
- `status` (enum: `todo`, `in_progress`, `in_review`, `completed`, `cancelled`)
- `priority` (enum: `low`, `medium`, `high`, `urgent`)
- `creator_id`, `assignee_id` (uuid, fk -> users.id)
- `progress_percentage` (integer 0-100)
- `due_date` (timestamptz)

### `task_subtasks`
- `id` (uuid, primary key)
- `task_id` (uuid, fk -> tasks.id, cascade)
- `title` (varchar 255, not null)
- `is_completed` (boolean, default false)
- `position` (integer, default 0)

### `task_transfers`
- `id` (uuid, primary key)
- `task_id` (uuid, fk -> tasks.id, cascade)
- `from_user_id`, `to_user_id` (uuid, fk -> users.id)
- `status` (enum: `pending`, `accepted`, `rejected`, `cancelled`)
- `reason`, `handover_notes` (text)
- `responded_at` (timestamptz)

### `payment_obligations`
- `id` (uuid, primary key)
- `workspace_id`, `task_id` (uuid, fk)
- `payer_name`, `payee_name` (varchar 255)
- `agreed_amount` (numeric 12, 2, not null)
- `currency` (varchar 3, default 'USD')
- `status` (enum: `pending`, `partially_paid`, `paid`, `overdue`, `cancelled`)
- `due_date` (timestamptz)

### `payment_records`
- `id` (uuid, primary key)
- `obligation_id` (uuid, fk -> payment_obligations.id, cascade)
- `amount` (numeric 12, 2, not null)
- `payment_date` (timestamptz, not null)
- `payment_method` (enum: `bank_transfer`, `stripe`, `credit_card`, `cash`, `other`)
- `transaction_reference` (varchar 255)
- `is_reversed` (boolean, default false)
- `reversal_reason` (text)

---

## 4. Migrations & Drizzle Kit Commands

Generate a new SQL migration from schema updates:
```bash
bun run db:generate
```

Apply migrations to target database:
```bash
bun run db:migrate
```
