import { baseHeaders, downloadHeaders, fileById, isPublicFile, isPublicSlug, pageBySlug, site, ticketValid } from "@/lib/wiki-downloads";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams, id = q.get("id") || "";
  const bad = (status: number, msg: string) => new Response(msg, {status,headers:baseHeaders});
  const expired = () => bad(403, "下载授权已失效。回到本页 Wiki 输入原密码，再点击下载。");
  const file = fileById(id);
  if (file) {
    if (!isPublicFile(file.path) && !ticketValid(id, q.get("ticket"))) return expired();
    // These existing Vercel static files include large PDFs. Send the browser directly
    // to the CDN. The explicit query selects the attachment headers in next.config.ts.
    const url = new URL("/files/" + file.path.split("/").map(encodeURIComponent).join("/"), site);
    url.searchParams.set("wiki-download", "1");
    return new Response(null, {status:302, headers:{...baseHeaders, Location:url.href}});
  }
  if (!/^p_[\w.-]{1,190}$/.test(id)) return bad(404, "找不到这份资料。");
  const slug = id.slice(2);
  if (!isPublicSlug(slug) && !ticketValid(id, q.get("ticket"))) return expired();
  try {
    const note = await pageBySlug(slug);
    if (!note) return bad(404, "这篇笔记未发布，或已移除。");
    // Preserve the author's Markdown. Relative links must also work from a saved file.
    const content = (note.content ?? "").replace(/(\]\(\s*<?)(\/(?!\/)[^)\s>]+)(?=[\s)>])/g, (_, prefix: string, path: string) => prefix + new URL(path, site).href);
    const body = /^#\s/.test(content.trimStart()) ? content : "# " + (note.title || slug) + "\n\n" + content;
    return new Response(body + "\n", {headers:downloadHeaders((note.title || slug) + ".md")});
  } catch { return bad(503, "资料暂时无法读取，请稍后重试。"); }
}
