import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import files from "@/data/wiki-download-files.json";
import { allRows, firstValue, hasDb, tursoQuery } from "@/lib/turso";

export const site = "https://chenmuqingtongyan.vercel.app";
const publicPage = "freshman-experience-summary";
const listening = new Set([
  "eng-listening/B1英语听说学习资料_Session1.1_2.4.pdf",
  "eng-listening/B2英语听说学习资料_Session2.1-3.4.pdf",
]);
const expiresIn = 60 * 60 * 1000;
const fileIndex = new Map(files.map(f => [f.id, f]));
export const baseHeaders: Record<string, string> = {
  "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
};
export function allowedOrigin(origin: string | null) {
  if (!origin) return true;
  if ([site, "https://chenmuqingtongyan.bond", "https://www.chenmuqingtongyan.bond"].includes(origin)) return true;
  const configured = process.env.VERCEL_URL;
  if (configured && origin === "https://" + configured) return true;
  // Local HTTP previews can unlock with an explicitly entered password. No ambient cookies are used.
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
}
export function headersFor(request: Request, publicOnly = false) {
  const h = new Headers(baseHeaders), origin = request.headers.get("Origin");
  if (publicOnly) h.set("Access-Control-Allow-Origin", "*");
  else if (origin && allowedOrigin(origin)) h.set("Access-Control-Allow-Origin", origin);
  h.set("Vary", "Origin");
  return h;
}
export async function goodPassword(password: unknown) {
  if (typeof password !== "string" || password.length > 1024 || !password.length || !hasDb()) return false;
  const stored = firstValue(await tursoQuery("SELECT value FROM site_settings WHERE key = ? LIMIT 1", [{ type: "text", value: "wiki_password" }]));
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return !!stored && timingSafeEqual(digest(stored), digest(password));
}
function sign(id: string, expiry: string) {
  const secret = process.env.WIKI_DOWNLOAD_SIGNING_SECRET || process.env.TURSO_AUTH_TOKEN;
  if (!secret) throw Error("Downloads are not configured");
  return createHmac("sha256", secret).update("wiki-download:v1:" + id + ":" + expiry).digest("hex");
}
function ticket(id: string, until: number) {
  const exp = String(until);
  return exp + "." + sign(id, exp);
}
export function ticketValid(id: string, token: string | null) {
  const m = /^(\d{13})\.([0-9a-f]{64})$/.exec(token || "");
  if (!m || Number(m[1]) <= Date.now()) return false;
  try { return timingSafeEqual(Buffer.from(m[2], "hex"), Buffer.from(sign(id, m[1]), "hex")); }
  catch { return false; }
}
function subjectOf(section: string) {
  const s = section.split("-")[0];
  return ["macro","micro","calculus","pe","eng"].includes(s) ? s : "other";
}
function uri(id: string, isPublic: boolean, until: number) {
  const u = new URL("/api/wiki/downloads/item", site);
  u.searchParams.set("id", id);
  if (!isPublic) u.searchParams.set("ticket", ticket(id, until));
  return u.href;
}
export function fileById(id: string) { return fileIndex.get(id); }
export function isPublicFile(path: string) { return listening.has(path); }
export function isPublicSlug(slug: string) { return slug === publicPage; }
export function downloadHeaders(filename: string) {
  const h = new Headers(baseHeaders);
  // RFC 5987 preserves Unicode filenames without accepting control bytes as headers.
  const clean = Array.from(filename).filter(c => c.codePointAt(0)! >= 32 && c.codePointAt(0) !== 127).join("").replace(/[\\/]/g, "_").slice(0, 150);
  const encoded = encodeURIComponent(clean).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16));
  h.set("Content-Disposition", "attachment; filename=\"wiki-note.md\"; filename*=UTF-8''" + encoded);
  h.set("Content-Type", "text/markdown; charset=utf-8");
  return h;
}
export async function pageBySlug(slug: string) {
  if (!hasDb()) return undefined;
  const result = await tursoQuery("SELECT title, content FROM wiki_pages WHERE slug = ? AND is_draft = 0 LIMIT 1", [{ type: "text", value: slug }]);
  return allRows(result)[0];
}
type Entry = { id: string; title: string; subject: string; section: string; format: string; bytes?: number; url: string };
export async function catalog(unlocked: boolean) {
  const until = Date.now() + expiresIn;
  const items: Entry[] = [];
  let notesAvailable = false;
  if (hasDb()) {
    try {
      const query = "SELECT wp.slug, wp.title, ws.slug AS section FROM wiki_pages wp LEFT JOIN wiki_sections ws ON ws.id = wp.section_id WHERE wp.is_draft = 0" + (unlocked ? "" : " AND wp.slug = ?") + " ORDER BY wp.created_at,wp.slug";
      const entries = allRows(await tursoQuery(query, unlocked ? [] : [{ type:"text", value:publicPage }]));
      for (const page of entries) {
        if (!/^[\w.-]{1,190}$/.test(page.slug)) continue;
        const id = "p_" + page.slug, section = page.section || "other";
        items.push({id, title: page.title || page.slug, subject: subjectOf(section), section, format:"MD", url:uri(id, isPublicSlug(page.slug), until)});
      }
      notesAvailable = true;
    } catch { /* A temporary database outage must not hide public files. */ }
  }
  for (const file of files) {
    const open = isPublicFile(file.path);
    if (!unlocked && !open) continue;
    const section = file.path.split("/")[0], name = file.path.split("/").pop()!;
    const format = name.split(".").pop()!.toUpperCase();
    items.push({id:file.id, title:name, subject:subjectOf(section), section, format, bytes:file.bytes, url:uri(file.id, open, until)});
  }
  return {version:1, unlocked, protected:true, expiresAt:unlocked ? until : null, notesAvailable, items};
}
