import { randomBytes } from "node:crypto";
import { localJwtSecret, usesPersistedSessionSecret } from "./config";
import { query } from "./db";

const SECRET_NAME = "session_secret";

const cache = globalThis as unknown as {
  cjcSessionSecret?: Promise<string>;
};

async function loadOrCreatePersistedSecret(): Promise<string> {
  const existing = await query<{ value: string }>(
    "select value from app_runtime_secrets where name = $1",
    [SECRET_NAME],
  );
  if (existing[0]?.value) {
    return existing[0].value;
  }

  const generated = randomBytes(32).toString("hex");
  await query(
    `insert into app_runtime_secrets (name, value)
     values ($1, $2)
     on conflict (name) do nothing`,
    [SECRET_NAME, generated],
  );
  const stored = await query<{ value: string }>(
    "select value from app_runtime_secrets where name = $1",
    [SECRET_NAME],
  );
  if (!stored[0]?.value) {
    throw new Error("Session secret could not be persisted.");
  }
  return stored[0].value;
}

export async function getSessionSecret(): Promise<string> {
  if (!usesPersistedSessionSecret()) {
    return localJwtSecret();
  }
  cache.cjcSessionSecret ??= loadOrCreatePersistedSecret().catch((error: unknown) => {
    cache.cjcSessionSecret = undefined;
    throw error;
  });
  return cache.cjcSessionSecret;
}

export async function ensureSessionSecret(): Promise<void> {
  await getSessionSecret();
}
