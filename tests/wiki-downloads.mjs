// Run with Node 22.13+; uses fixture notes and passwords only. No live database traffic.
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import { randomBytes } from "node:crypto";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const work = await mkdtemp(join(tmpdir(), "wiki-download-tests-"));
const pass = randomBytes(28).toString("hex");
const site = "https://chenmuqingtongyan.vercel.app";
const url = site + "/api/wiki/downloads";
const origin = "https://chenmuqingtongyan.bond";
let active = true;
let fetchCalls = 0;
const db = [
  {slug:"freshman-experience-summary", title:"公开学习指引", section:"nju-guides"},
  {slug:"fixture-section", title:"示例笔记", section:"macro-notes"},
];
const previousFetch = globalThis.fetch, savedToken = process.env.TURSO_AUTH_TOKEN, savedBase = process.env.TURSO_DB_URL;
try {
  process.env.TURSO_AUTH_TOKEN = randomBytes(32).toString("hex");
  process.env.TURSO_DB_URL = "https://fixture.invalid";
  const compile = async (path, name) => {
    let source = stripTypeScriptTypes(await readFile(join(root,path), "utf8"));
    source = source.replaceAll('"@/lib/turso"', '"./turso.mjs"').replaceAll('"@/lib/wiki-downloads"', '"./wiki.mjs"').replaceAll('"@/data/wiki-download-files.json"', '"./files.json" with {type:"json"}');
    await writeFile(join(work, name), source);
  };
  await compile("src/lib/turso.ts","turso.mjs");
  await compile("src/lib/wiki-downloads.ts","wiki.mjs");
  await compile("src/app/api/wiki/downloads/route.ts","catalog.mjs");
  await compile("src/app/api/wiki/downloads/item/route.ts","item.mjs");
  await writeFile(join(work,"files.json"), await readFile(join(root,"src/data/wiki-download-files.json")));
  globalThis.fetch = async (address, options) => {
    assert.equal(String(address),"https://fixture.invalid/v2/pipeline");
    ++fetchCalls;
    if (!active) throw Error("simulated database unavailability");
    const {sql,args=[]} = JSON.parse(options.body).requests[0].stmt;
    let rows;
    if (sql.includes("site_settings")) { assert.equal(args[0].value,"wiki_password"); rows=[{value:pass}]; }
    else {
      assert.match(sql,/is_draft\s*=\s*0/);
      const subset = args.length ? db.filter(x => x.slug === args[0].value) : db;
      rows = sql.includes("SELECT title, content") ? subset.map(x=>({title:x.title,content:"资料 [公开附件](/files/example.pdf)"})) : subset;
    }
    const cols = Object.keys(rows[0] || {});
    return Response.json({results:[{response:{result:{cols:cols.map(name=>({name})), rows:rows.map(row=>cols.map(name=>({type:"text",value:row[name]})))}}}]});
  };
  const api = await import(pathToFileURL(join(work, "catalog.mjs")));
  const item = await import(pathToFileURL(join(work, "item.mjs")));
  const req=(fields={}, from=origin)=>new Request(url,{method:"POST",headers:{Origin:from,"Content-Type":"application/json"},body:JSON.stringify(fields)});
  const pre=await api.OPTIONS(new Request(url,{method:"OPTIONS",headers:{Origin:origin}}));
  assert.equal(pre.status,204);assert.equal(pre.headers.get("Access-Control-Allow-Origin"),origin);
  assert.equal((await api.OPTIONS(new Request(url,{method:"OPTIONS",headers:{Origin:"https://unrelated.invalid"}}))).status,403);
  assert.equal((await api.OPTIONS(new Request(url,{method:"OPTIONS",headers:{Origin:"http://localhost:8145"}}))).status,204);
  const open = await (await api.GET(new Request(url))).json();
  assert.equal(open.unlocked,false);assert.equal(open.notesAvailable,true);assert.equal(open.items.length,3);
  assert.ok(open.items.every(it=>!it.url.includes("ticket") && it.url.startsWith(site+"/api/wiki/downloads/item?")));
  assert.equal((await api.POST(req())).status,400);
  assert.equal((await api.POST(req({password:pass+"wrong"}))).status,401);
  assert.equal((await api.POST(req({password:pass},"https://unrelated.invalid"))).status,403);
  const fullResp=await api.POST(req({password:pass}));
  assert.equal(fullResp.headers.get("Cache-Control"),"private, no-store");
  const full = await fullResp.json();
  assert.equal(full.unlocked,true);assert.equal(full.notesAvailable,true);
  const files=JSON.parse(await readFile(join(work,"files.json")));assert.equal(full.items.length,files.length+db.length);
  const openPDF = await item.GET(new Request(open.items.find(it=>it.format==="PDF").url));
  assert.equal(openPDF.status,302);assert.match(openPDF.headers.get("Location"),/eng-listening\/.+\.pdf\?wiki-download=1$/);
  const privateFile=full.items.find(it=>it.url.includes("ticket") && it.format==="PDF");
  const checked=await item.GET(new Request(privateFile.url));assert.equal(checked.status,302);
  assert.equal(new URL(checked.headers.get("Location")).origin,site);
  const note=full.items.find(it=>it.id==="p_fixture-section");
  const good=await item.GET(new Request(note.url));assert.equal(good.status,200);assert.match(good.headers.get("Content-Disposition"),/attachment.+filename\*=UTF-8''/);
  assert.match(await good.text(),/https:\/\/chenmuqingtongyan.vercel.app\/files\/example\.pdf/);
  const u=new URL(privateFile.url), secret=u.searchParams.get("ticket");
  u.searchParams.delete("ticket"); assert.equal((await item.GET(new Request(u))).status,403);
  u.searchParams.set("id",note.id);u.searchParams.set("ticket",secret);assert.equal((await item.GET(new Request(u))).status,403);
  u.searchParams.set("id",privateFile.id);u.searchParams.set("ticket","0000000000000."+secret.split(".")[1]);
  assert.equal((await item.GET(new Request(u))).status,403);
  u.searchParams.set("ticket","x");assert.equal((await item.GET(new Request(u))).status,403);
  u.searchParams.set("id","../../notes"); assert.equal((await item.GET(new Request(u))).status,404);
  u.searchParams.set("id","p_nonexistent");assert.equal((await item.GET(new Request(u))).status,403);
  active=false;
  const outage=await (await api.GET(new Request(url))).json();assert.equal(outage.items.length,2);assert.equal(outage.notesAvailable,false);
  assert.equal((await api.POST(req({password:pass}))).status,503);
  assert.ok(fetchCalls>0);
  console.log("PASS Wiki fixtures: public, protected password, 105 attachments, notes, CORS, per-file signatures, expiry, unavailable database.");
} finally {
  globalThis.fetch = previousFetch;
  if (savedToken === undefined) delete process.env.TURSO_AUTH_TOKEN; else process.env.TURSO_AUTH_TOKEN=savedToken;
  if (savedBase === undefined) delete process.env.TURSO_DB_URL; else process.env.TURSO_DB_URL=savedBase;
  await rm(work,{recursive:true,force:true});
}
