// Reconstruct a preverified static release without network, dependencies or Git LFS.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = join(root, 'releases', 'starlit');
const parent = join(root, 'public', 'editions');
const destination = join(parent, 'starlit');
const manifest = JSON.parse(readFileSync(join(base, 'manifest.json'), 'utf8'));
const sha = x => createHash('sha256').update(x).digest('hex');
const requireThat = (ok, note) => { if (!ok) throw Error('Starlit: ' + note); };
const checkBytes = (buffer, m) => buffer.length === m.bytes && sha(buffer) === m.sha256;
const safePath = name => typeof name === 'string' && !name.includes('\\') && !name.includes('\0') && !name.includes(':') && name.split('/').every(x => x && x !== '.' && x !== '..');
requireThat(manifest.format === 1 && manifest.edition === 'starlit' && manifest.archive.format === 'zip', 'unknown release format');
const files = new Map(manifest.files.map(m => [m.path, m]));
requireThat(files.size === manifest.files.length && files.size && [...files].every(([k, v]) => safePath(k) && /^[a-f0-9]{64}$/.test(v.sha256) && Number.isSafeInteger(v.bytes) && v.bytes >= 0), 'invalid file list');
const listFiles = dir => readdirSync(dir, { withFileTypes: true }).flatMap(d => {
  if (d.isDirectory()) return listFiles(join(dir, d.name)).map(p => d.name + '/' + p);
  requireThat(d.isFile(), 'unexpected special file at ' + join(dir, d.name));
  return [d.name];
});
function verifyTree(dir) {
  requireThat(lstatSync(dir).isDirectory(), 'output is not a directory');
  const actual = listFiles(dir);
  requireThat(actual.length === files.size && actual.every(p => files.has(p)), 'file list mismatch');
  for (const [name, meta] of files) requireThat(checkBytes(readFileSync(join(dir, name)), meta), 'file digest mismatch for ' + name);
}
if (existsSync(destination)) {
  verifyTree(destination);
  console.log('Starlit already materialized. Verified ' + files.size + ' files.');
  process.exit(0);
}
if (process.argv.includes('--verify')) throw Error('Starlit release directory has not been materialized.');
const packed = Buffer.concat(manifest.archive.parts.map(meta => {
  requireThat(/^part-\d{3}\.bin$/.test(meta.name) && basename(meta.name) === meta.name, 'invalid part name');
  const bytes = readFileSync(join(base, 'parts', meta.name));
  requireThat(checkBytes(bytes, meta), 'corrupt part ' + meta.name);
  return bytes;
}));
requireThat(checkBytes(packed, manifest.archive), 'ZIP digest mismatch');
// The generated archive has a single disk, no ZIP64, extras, directories or comments.
const end = packed.length - 22;
requireThat(end >= 0 && packed.readUInt32LE(end) === 0x06054b50 && !packed.readUInt32LE(end + 4) && !packed.readUInt16LE(end+20), 'invalid end of ZIP');
const count = packed.readUInt16LE(end + 10), centralSize = packed.readUInt32LE(end + 12), central = packed.readUInt32LE(end + 16);
requireThat(count===files.size && packed.readUInt16LE(end+8)===count && central+centralSize===end, 'central directory size mismatch');
mkdirSync(parent, { recursive: true });
const tmp = mkdtempSync(join(parent, '.starlit-')), seen = new Set();
try {
  let pos = central;
  for (let i=0; i<count; i++) {
    requireThat(pos+46<=end && packed.readUInt32LE(pos)===0x02014b50, 'bad central directory entry');
    const method=packed.readUInt16LE(pos+10), flags=packed.readUInt16LE(pos+8), clen=packed.readUInt32LE(pos+20), size=packed.readUInt32LE(pos+24);
    const nlen=packed.readUInt16LE(pos+28), xlen=packed.readUInt16LE(pos+30), comment=packed.readUInt16LE(pos+32), off=packed.readUInt32LE(pos+42);
    const name=packed.toString('utf8',pos+46,pos+46+nlen), meta=files.get(name);
    requireThat(meta && !seen.has(name) && meta.bytes===size && (method===8 || method===0) && !(flags & ~0x800), 'invalid ZIP entry ' + name);
    requireThat((packed.readUInt32LE(pos+38) >>> 16 & 0o170000)===0o100000, 'non-file ZIP entry');
    requireThat(off+30<central && packed.readUInt32LE(off)===0x04034b50 && packed.readUInt16LE(off+8)===method, 'invalid local header');
    const ln=packed.readUInt16LE(off+26), extra=packed.readUInt16LE(off+28), begin=off+30+ln+extra;
    requireThat(packed.toString('utf8',off+30,off+30+ln)===name && begin+clen<=central, 'local entry name or length mismatch');
    const compressed=packed.subarray(begin,begin+clen);
    const data=method===8?inflateRawSync(compressed,{maxOutputLength:Math.max(1,size)}):compressed;
    requireThat(checkBytes(data,meta),'ZIP entry hash mismatch for '+name);
    mkdirSync(dirname(join(tmp,name)),{recursive:true});
    writeFileSync(join(tmp,name),data,{flag:'wx'});
    seen.add(name);pos+=46+nlen+xlen+comment;
  }
  requireThat(pos===end && seen.size===files.size,'incomplete ZIP directory');
  verifyTree(tmp);renameSync(tmp,destination);
  console.log('Starlit release verified and materialized: '+files.size+' files in public/editions/starlit.');
} finally {
  if(existsSync(tmp))rmSync(tmp,{recursive:true,force:true});
}
