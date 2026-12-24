import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { getConfig } from "./config";
import { getSessionSecret } from "./session-secret";

export const COOKIE_NAME = "cjc_session";

async function secretKey(): Promise<Uint8Array> {
  return new TextEncoder().encode(await getSessionSecret());
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, passwordHash: string): boolean {
  try {
    return bcrypt.compareSync(password, passwordHash);
  } catch {
    return false;
  }
}

export async function createAccessToken(userId: string, role: string): Promise<string> {
  const settings = getConfig();
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${settings.jwtExpireMinutes}m`)
    .sign(await secretKey());
}

export async function decodeAccessToken(token: string): Promise<{ sub: string; role: string }> {
  const { payload } = await jwtVerify(token, await secretKey(), { algorithms: ["HS256"] });
  if (!payload.sub || typeof payload.role !== "string") {
    throw new Error("Invalid session");
  }
  return { sub: payload.sub, role: payload.role };
}
