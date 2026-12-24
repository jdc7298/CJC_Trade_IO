import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { normalizeDatabaseUrl } from "./config";

export type QueryResultRow = Record<string, unknown>;

type QueryFn = <T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
) => Promise<T[]>;

export type { QueryFn };

const databaseUrl = normalizeDatabaseUrl(process.env.DATABASE_URL ?? "");
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

const cache = globalThis as unknown as {
  cjcPool?: pg.Pool;
  cjcLocal?: Promise<PGlite>;
  cjcReady?: Promise<void>;
};

async function pgQuery<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  cache.cjcPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
  return (await cache.cjcPool.query(text, params)).rows as T[];
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await applyMigrations(async (sqlText) => {
      await db.exec(sqlText);
    }, async <T extends QueryResultRow>(text: string, params: unknown[] = []) =>
      (await db.query<T>(text, params)).rows,
    );
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

async function localDb(): Promise<PGlite> {
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building && databaseUrl === "") {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.cjcLocal ??= startLocal().catch((error: unknown) => {
    cache.cjcLocal = undefined;
    throw error;
  });
  return cache.cjcLocal;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    return pgQuery<T>(text, params);
  }
  return (await (await localDb()).query<T>(text, params)).rows;
}

export async function withTransaction<T>(fn: (q: QueryFn) => Promise<T>): Promise<T> {
  if (databaseUrl !== "") {
    cache.cjcPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const client = await cache.cjcPool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(async (text, params = []) => (await client.query(text, params)).rows);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  const db = await localDb();
  return db.transaction(async (tx) =>
    fn(async <T extends QueryResultRow>(text: string, params: unknown[] = []) =>
      (await tx.query<T>(text, params)).rows,
    ),
  );
}

async function applyMigrations(
  exec: (sqlText: string) => Promise<void>,
  q: QueryFn,
): Promise<void> {
  await exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await q<{ name: string }>("select name from schema_migrations")).map((row) => row.name));
  const migrationsDir = path.join(process.cwd(), "migrations");
  const files = (await readdir(migrationsDir).catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((name) => !done.has(name))) {
    const migration = await readFile(path.join(migrationsDir, file), "utf8");
    await exec(migration);
    await q("insert into schema_migrations (name) values ($1)", [file]);
  }
}

export async function ensureSchema(): Promise<void> {
  cache.cjcReady ??= (async () => {
    if (databaseUrl !== "") {
      await applyMigrations(
        async (sqlText) => {
          await query(sqlText);
        },
        query,
      );
      return;
    }
    await localDb();
  })().catch((error: unknown) => {
    cache.cjcReady = undefined;
    throw error;
  });
  await cache.cjcReady;
}

export function asString(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value ?? "");
}

export function asDateOnly(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value ?? "").slice(0, 10);
}

export function asIso(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value ?? "");
}
