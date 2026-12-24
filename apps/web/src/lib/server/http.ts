export class ApiError extends Error {
  status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  return Response.json(data, { status, headers });
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return json({ detail: error.message }, error.status);
  }
  const message = error instanceof Error ? error.message : "Internal server error";
  return json({ detail: message }, 500);
}

export function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (!email.includes("@")) {
    throw new ApiError(422, "Invalid email address");
  }
  const [local, domain] = email.split("@");
  if (!local || !domain || !domain.includes(".")) {
    throw new ApiError(422, "Invalid email address");
  }
  return email;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError(400, "Invalid JSON body");
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(400, "Invalid JSON body");
  }
}

export function cookieHeader(token: string, maxAgeSeconds: number, secure: boolean): string {
  const parts = [
    `cjc_session=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function clearCookieHeader(secure: boolean): string {
  const parts = ["cjc_session=", "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) {
    return null;
  }
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) {
      return rest.join("=");
    }
  }
  return null;
}
