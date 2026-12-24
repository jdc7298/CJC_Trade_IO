import { handleApi } from "@/lib/server/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function dispatch(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return handleApi(request, path);
}

export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
