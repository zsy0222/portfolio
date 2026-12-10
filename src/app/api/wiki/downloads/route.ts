import { allowedOrigin, catalog, goodPassword, headersFor } from "@/lib/wiki-downloads";
import { hasDb } from "@/lib/turso";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return Response.json(await catalog(false), {headers:headersFor(request, true)});
}
export async function OPTIONS(request: Request) {
  const h = headersFor(request);
  if (!allowedOrigin(request.headers.get("Origin"))) return new Response(null, {status:403, headers:h});
  h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  h.set("Access-Control-Allow-Headers", "Content-Type");
  return new Response(null, {status:204, headers:h});
}
export async function POST(request: Request) {
  const h = headersFor(request);
  if (!allowedOrigin(request.headers.get("Origin"))) return Response.json({error:"Origin denied"},{status:403, headers:h});
  if (!hasDb()) return Response.json({error:"Wiki access temporarily unavailable"},{status:503, headers:h});
  const data = await request.json().catch(() => null);
  if (!data || typeof data.password !== "string" || data.password.length > 1024) return Response.json({error:"Password required"},{status:400,headers:h});
  try {
    if (!await goodPassword(data.password)) return Response.json({error:"Password incorrect"},{status:401, headers:h});
    return Response.json(await catalog(true),{headers:h});
  } catch { return Response.json({error:"Wiki access temporarily unavailable"},{status:503, headers:h}); }
}
