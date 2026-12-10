// Assemble and verify only the files added by the three-edition release.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildEntrypoint } from './build-portfolio-entrypoints.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),input=join(root,'releases/portfolio'),pub=join(root,'public'),base=join(pub,'editions/starlit'),parent=dirname(base),dest=join(parent,'portfolio');
const raw=readFileSync(join(input,'manifest.json')),manifest=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
function need(v,msg){if(!v)throw Error('Portfolio: '+msg)}
const valid=p=>typeof p==='string'&&p.split('/').every(s=>s.length&&s!=='.'&&s!=='..'&&!s.includes(String.fromCharCode(92))&&!s.includes(String.fromCharCode(0))&&!s.includes(':'));
function check(b,n,h){need(Number.isSafeInteger(n)&&n>=0&&b.length===n&&hash(b)===h,'invalid asset length or digest');return b}
need(manifest.format===2&&manifest.base==='starlit'&&Array.isArray(manifest.files)&&manifest.files.length,'invalid overlay metadata');
const pageNames={home:'index.html',gallery:'assets/views/project-gallery-3c82d12513512ebffe4d3f31.html'};
const builds=new Map();
for(const [kind,path] of Object.entries(pageNames)){
    const f=manifest.files.find(e=>e.path===path);
    need(f && JSON.stringify(f.pieces)===JSON.stringify([['entrypoint',kind]]),'missing plaintext entrypoint');
    builds.set(kind,check(buildEntrypoint(kind),f.bytes,f.sha256));
}
const output=new Set(manifest.files.map(f=>f.path));need(output.size===manifest.files.length&&[...output].every(valid),'invalid path list');
function verify(dir) {
    function walk(p){return readdirSync(p,{withFileTypes:true}).flatMap(d=>{const name=join(p,d.name);if(d.isDirectory())return walk(name);need(d.isFile(),'unexpected entry');return [name.slice(dir.length+1)]})}
    const names=walk(dir);need(names.length===output.size&&names.every(p=>output.has(p)),'overlay file list mismatch');
    for(const f of manifest.files)check(readFileSync(join(dir,f.path)),f.bytes,f.sha256)
}
if(existsSync(dest)){
    try{verify(dest);console.log('Verified '+output.size+' existing portfolio files.');process.exit(0)}
    catch(err){if(process.argv.includes('--verify'))throw err}
}
if(process.argv.includes('--verify'))throw Error('Portfolio overlay has not been built.');
const parts=new Map();
function inflatePart(key){
    need(/^[a-f0-9]{64}$/.test(key),'invalid chunk name');
    if(!parts.has(key)){const m=manifest.parts[key];need(m&&m.rawBytes<=1200000,'invalid chunk size');const b=check(readFileSync(join(input,'chunks',key+'.gz')),m.bytes,key);parts.set(key,check(gunzipSync(b,{maxOutputLength:m.rawBytes}),m.rawBytes,m.rawSha256))}
    return parts.get(key)
}
function buildPiece([k,a,b,c]) {
    if(k==='entrypoint'){need(builds.has(a),'invalid public entrypoint');return builds.get(a)}
    if(k==='part')return inflatePart(a);
    if(k==='slice'){const p=inflatePart(a);need(Number.isSafeInteger(b)&&b>=0&&Number.isSafeInteger(c)&&c>=1&&b+c<=p.length,'invalid chunk slice');return p.subarray(b,b+c)}
    need((k==='base'||k==='b64')&&valid(a),'invalid baseline reference');
    const ref=a.startsWith('@public/')?a.slice(8):a;
    if(a.startsWith('@public/'))need(/^(images|fonts|files)\//.test(ref),'invalid public asset');
    const source=join(a.startsWith('@public/')?pub:base,ref);need(lstatSync(source).isFile(),'baseline asset must be a file');
    const v=check(readFileSync(source),b,c);return k==='base'?v:Buffer.from(v.toString('base64'))
}
const classicNavigation=readFileSync(join(root,'portfolio-source/versions/classic-static-navigation.js'),'utf8');
function adaptClassic(m,v){
    if(m.sculptureHtml){
        need(m.path==='versions/sculpture/index.html','unexpected sculpture adapter');
        check(v,m.sculptureHtml.bytes,m.sculptureHtml.sha256);
        let page=v.toString('utf8');
        for(const [tag,file] of [['script','catalog.js'],['style','catalog.css']]){
            const mark='id="cm-wiki-download-'+tag+'">', at=page.indexOf(mark)+mark.length, end=page.indexOf('</'+tag+'>',at);
            need(at>=mark.length&&end>at,'unknown Wiki markup');
            page=page.slice(0,at)+readFileSync(join(pub,'wiki-downloads',file),'utf8')+page.slice(end);
        }
        return Buffer.from(page);
    }
    if(!m.classicHtml)return v;
    need(m.path.startsWith('versions/classic/')&&m.path.endsWith('/index.html'),'unexpected classic archive adapter');
    check(v,m.classicHtml.bytes,m.classicHtml.sha256);
    const original=v.toString('utf8');
    need(original.split('<head>').length===2,'unexpected archived HTML head');
    return Buffer.from(original.replace('<head>',()=>'<head><script id="classic-static-navigation">'+classicNavigation+'</script>'));
}
mkdirSync(parent,{recursive:true});const tmp=mkdtempSync(join(parent,'.portfolio-')),old=join(tmp,'previous'),next=join(tmp,'next');mkdirSync(next);
try{
    for(const m of manifest.files){const v=check(adaptClassic(m,Buffer.concat(m.pieces.map(buildPiece))),m.bytes,m.sha256);const p=join(next,m.path);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,v,{flag:'wx'})}
    verify(next);
    if(existsSync(dest))renameSync(dest,old);
    try{renameSync(next,dest)}catch(e){if(existsSync(old))renameSync(old,dest);throw e}
    console.log('Materialized and verified '+output.size+' portfolio files.');
} finally {rmSync(tmp,{recursive:true,force:true})}
