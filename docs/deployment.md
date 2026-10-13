# Deployment & Environment Setup Guide

## 1. Prerequisites
- Node.js >= 20.x or Bun >= 1.2
- A Supabase project or any standard PostgreSQL instance (version 14+)

---

## 2. Environment Variables

Create a `.env.local` or `.env` file in the project root:

```env
# Next.js Application URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Supabase Auth & Storage API
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# PostgreSQL Connection String (Direct pooler or direct connection)
DATABASE_URL="postgresql://postgres:password@db.your-project.supabase.co:5432/postgres"

# Optional: Service Role Key for elevated administrative tasks
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

---

## 3. Database Migration

Run Drizzle migrations to initialize all tables, types, and constraints:

```bash
# Push or migrate directly to PostgreSQL
bun run db:migrate
```

---

## 4. Building and Running Production

### Using Bun:
```bash
bun install
bun run build
bun run start
```

### Using Node / NPM:
```bash
npm install
npm run build
npm run start
```

---

## 5. Continuous Integration (CI) Verification Commands

Ensure these pass in CI before deploying:
```bash
# Linting & Formatting Check (Biome)
bun run lint

# Vitest Unit and Integration Tests
bun run test

# Turbopack Production Compilation
bun run build
```
