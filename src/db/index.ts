import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString =
	process.env.DATABASE_URL ||
	"postgres://postgres:postgres@localhost:5432/team_management";

// Configure client for Supabase / PostgreSQL transaction pooler compatibility
const client = postgres(connectionString, {
	prepare: false,
	max: 10,
});

export const db = drizzle(client, { schema });
export type Database = typeof db;
