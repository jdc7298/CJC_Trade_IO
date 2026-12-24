-- Hosted session secret. Generated at runtime and stored in the app database.
-- Additive only. The value is created by the app, not by this migration.

CREATE TABLE IF NOT EXISTS app_runtime_secrets (
  name text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
