import { createHash } from "node:crypto";

const DEV_JWT_SECRET = "dev-only-change-me-not-for-production";

export type AppConfig = {
  appEnv: string;
  jwtSecret: string;
  jwtExpireMinutes: number;
  cookieSecure: boolean;
  seedOnStartup: boolean;
  liveTradingEnabled: boolean;
  aiProvider: "stub" | "local_mock";
  seedAdminEmail: string;
  seedAdminPassword: string;
  seedUserEmail: string;
  seedUserPassword: string;
};

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

function jwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim() ?? "";
  if (configured && configured !== DEV_JWT_SECRET) {
    return configured;
  }
  if (published() || process.env.APP_ENV === "production") {
    const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
    if (!databaseUrl) {
      throw new Error("JWT_SECRET must be set to a non-default value.");
    }
    return createHash("sha256").update(`cjc-hosted-jwt:${databaseUrl}`).digest("hex");
  }
  return configured || DEV_JWT_SECRET;
}

export function getConfig(): AppConfig {
  const liveTradingEnabled = (process.env.LIVE_TRADING_ENABLED ?? "false").toLowerCase() === "true";
  if (liveTradingEnabled) {
    throw new Error("LIVE_TRADING_ENABLED is not allowed in the simulated build.");
  }
  const aiProvider = process.env.AI_PROVIDER === "local_mock" ? "local_mock" : "stub";
  if (process.env.AI_PROVIDER && !["stub", "local_mock"].includes(process.env.AI_PROVIDER)) {
    throw new Error("AI_PROVIDER must be stub or local_mock. Paid AI providers are not enabled.");
  }
  return {
    appEnv: process.env.APP_ENV?.trim() || (published() ? "hosted-simulated" : "development"),
    jwtSecret: jwtSecret(),
    jwtExpireMinutes: Number(process.env.JWT_EXPIRE_MINUTES ?? "480"),
    cookieSecure:
      (process.env.COOKIE_SECURE ?? "").toLowerCase() === "true" || published(),
    seedOnStartup: (process.env.SEED_ON_STARTUP ?? "true").toLowerCase() !== "false",
    liveTradingEnabled: false,
    aiProvider,
    seedAdminEmail: process.env.SEED_ADMIN_EMAIL?.trim() || "admin@cjc.local",
    seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || "AdminDev123!",
    seedUserEmail: process.env.SEED_USER_EMAIL?.trim() || "user@cjc.local",
    seedUserPassword: process.env.SEED_USER_PASSWORD || "UserDev123!",
  };
}

export function normalizeDatabaseUrl(raw: string): string {
  return raw.trim().replace(/^postgresql\+psycopg:\/\//, "postgresql://");
}
