import { getConfig, localSeedAccountsConfigured } from "./config";
import { query } from "./db";
import { ensurePaperAccount, seedSampleStrategy, syncSimulatedSnapshot, type UserRow } from "./finance";
import { ingestSyntheticBars } from "./market";
import { hashPassword } from "./security";

async function ensureUser(email: string, password: string, displayName: string, role: string): Promise<UserRow> {
  let user = (await query<UserRow>("select * from users where email = $1", [email.toLowerCase()]))[0];
  if (!user) {
    user = (
      await query<UserRow>(
        `insert into users (email, display_name, password_hash, role, is_active)
         values ($1, $2, $3, $4, true) returning *`,
        [email.toLowerCase(), displayName, hashPassword(password), role],
      )
    )[0];
  }
  const snapshot = await query("select id from simulated_accounts where user_id = $1", [user.id]);
  if (!snapshot[0]) {
    await query("insert into simulated_accounts (user_id, cash_usd) values ($1, 100000.00)", [user.id]);
  }
  const paper = await ensurePaperAccount(user.id);
  await syncSimulatedSnapshot(user.id, paper.id);
  return user;
}

export async function seedLocalAccounts(): Promise<void> {
  const settings = getConfig();
  if (!localSeedAccountsConfigured(settings)) {
    return;
  }
  await ensureUser(settings.seedAdminEmail, settings.seedAdminPassword, "Local Admin", "admin");
  await ensureUser(settings.seedUserEmail, settings.seedUserPassword, "Local User", "customer");
}

export async function seedSimulatedTesterData(): Promise<void> {
  await seedLocalAccounts();
  await ingestSyntheticBars();
  await seedSampleStrategy();
}
