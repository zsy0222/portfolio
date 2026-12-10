import { createHash } from "node:crypto";
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "public", "files");
const target = join(root, "src", "data", "wiki-download-files.json");
const allowed = /\.(pdf|docx?|docm|pptx?|xlsx?|txt|md|zip)$/i;
function walk(dir, prefix = "") {
  const found = [];
  for (const node of readdirSync(dir, { withFileTypes: true })) {
    if (node.name.startsWith(".") || node.isSymbolicLink()) continue;
    const name = prefix + node.name, full = join(dir, node.name);
    if (node.isDirectory()) found.push(...walk(full, name + "/"));
    if (node.isFile() && allowed.test(name) && name.includes("/")) {
      const id = "f_" + createHash("sha256").update(name).digest("hex").slice(0, 24);
      found.push({ id, path: name, bytes: statSync(full).size });
    }
  }
  return found;
}
const rows = walk(source).sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
if (new Set(rows.map(row => row.id)).size !== rows.length) throw Error("Wiki attachment ID collision");
const json = JSON.stringify(rows, null, 2) + "\n";
mkdirSync(dirname(target), { recursive: true });
if (!existsSync(target) || readFileSync(target, "utf8") !== json) writeFileSync(target, json);
console.log("Wiki downloadable attachments:", rows.length);
