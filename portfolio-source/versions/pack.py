"""Create a verified delta over the existing Starlit release and its public assets."""
from pathlib import Path
import argparse,base64,binascii,gzip,hashlib,json,re,subprocess,tempfile
P=Path(__file__).resolve().parents[2];LIMIT=1200000
def digest(b):return hashlib.sha256(b).hexdigest()
def dump(obj):return json.dumps(obj,indent=1,ensure_ascii=False)+'\n'
def pack(public,base,out):
    repo=base.parents[2]
    refs={};same={}
    for p in sorted(base.rglob('*')):
        if p.is_file():
            name=p.relative_to(base).as_posix();b=p.read_bytes()
            sha=digest(b);refs[sha]=(name,len(b));same[name]=sha
    tracked=repo/'public'
    for prefix in ('images','fonts','files'):
        for p in sorted((tracked/prefix).rglob('*')):
            if p.is_file() and not p.is_symlink():
                sha=digest(p.read_bytes());refs.setdefault(sha,('@public/'+p.relative_to(tracked).as_posix(),p.stat().st_size))
    out.mkdir(parents=True,exist_ok=True);chunks=out/'chunks';chunks.mkdir(exist_ok=True);files=[];blobmeta={};seen=set();routes=[];small={};locations={}
    def store_part(raw):
        h=digest(raw);z=gzip.compress(raw,compresslevel=6,mtime=0);zh=digest(z);name=zh+'.gz'
        if not (chunks/name).exists():(chunks/name).write_bytes(z)
        seen.add(name);blobmeta[zh]=dict(bytes=len(z),rawBytes=len(raw),rawSha256=h)
        return zh
    def chunks_for(b):
        result=[]
        for i in range(0,len(b),LIMIT):
            raw=bytes(b[i:i+LIMIT])
            if len(raw)<49152:
                h=digest(raw);small[h]=raw;result.append(['small',h])
            else:result.append(['part',store_part(raw)])
        return result
    # The public home and projects are derived only from already-public sources.
    # The downloadable-only Card Studio and the ZIP's gallery are never read.
    def excluded(name):
        return name.startswith('studio/') or name in ('index.html','projects/songyue-card-studio.html') or re.fullmatch(r'assets/views/project-gallery-[a-f0-9]{24}\.html',name)
    paths={p.relative_to(public).as_posix():p for p in public.rglob('*') if p.is_file() and not excluded(p.relative_to(public).as_posix())}
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(['node',str(P/'scripts/build-portfolio-entrypoints.mjs'),td],check=True)
        entrypoints={p.relative_to(td).as_posix():('home' if p.name=='index.html' else 'gallery',p.read_bytes()) for p in Path(td).rglob('*') if p.is_file()}
    nav_source=(P/'portfolio-source/versions/classic-static-navigation.js').read_bytes()
    nav=b'<head><script id="classic-static-navigation">'+nav_source+b'</script>'
    fs=sorted(set(paths)|set(entrypoints))
    for name in fs:
        raw=entrypoints[name][1] if name in entrypoints else paths[name].read_bytes();sha=digest(raw)
        if same.get(name)==sha:continue
        if name in ('wiki-downloads/catalog.css','wiki-downloads/catalog.js') and (tracked/name).is_file() and digest((tracked/name).read_bytes())==sha:continue
        if name in entrypoints:pieces=[['entrypoint',entrypoints[name][0]]]
        elif sha in refs:pieces=[['base',*refs[sha],sha]]
        else:
            pieces=[];pos=0;rest=bytearray()
            if name.endswith('.html') and len(raw)>1200000:
                for m in re.finditer(rb'[A-Za-z0-9+/]{1250,}={0,2}',raw):
                    part=m.group()
                    if len(part)%4:continue
                    try:b=base64.b64decode(part,validate=True)
                    except binascii.Error:continue
                    h=digest(b)
                    if h not in refs or base64.b64encode(b)!=part:continue
                    rest.extend(raw[pos:m.start()]);pieces+=chunks_for(rest);rest.clear()
                    pieces.append(['b64',*refs[h],h]);pos=m.end()
            rest.extend(raw[pos:]);pieces+=chunks_for(rest)
        entry=dict(path=name,bytes=len(raw),sha256=sha,pieces=pieces)
        if name.startswith('versions/classic/') and name.endswith('/index.html'):
            if raw.count(b'<head>')!=1:raise ValueError('Unknown classic HTML head: '+name)
            entry['classicHtml']={'bytes':len(raw),'sha256':sha}
            adapted=raw.replace(b'<head>',nav,1);entry['bytes']=len(adapted);entry['sha256']=digest(adapted)
        if name=='versions/sculpture/index.html':
            entry['sculptureHtml']={'bytes':len(raw),'sha256':sha}
            for tag,file in [('script','catalog.js'),('style','catalog.css')]:
                a=b'id="cm-wiki-download-'+tag.encode()+b'">'
                at=raw.index(a)+len(a);end=raw.index(b'</'+tag.encode()+b'>',at)
                raw=raw[:at]+(tracked/'wiki-downloads'/file).read_bytes()+raw[end:]
            entry.update(bytes=len(raw),sha256=digest(raw))
        files.append(entry)
        if name.endswith('/index.html') or name=='index.html':
            alias='/'+name.removesuffix('index.html').rstrip('/');routes.append({'source':alias,'destination':'/editions/portfolio/'+name})
        if not name.startswith('versions/'):
            routes.append({'source':'/'+name,'destination':'/editions/portfolio/'+name})
    buf=bytearray();group=[]
    def flush():
        if not group:return
        part=store_part(buf)
        for k,off,n in group:locations[k]=[part,off,n]
        buf.clear();group.clear()
    for k,d in sorted(small.items()):
        if len(buf)+len(d)>LIMIT:flush()
        group.append((k,len(buf),len(d)));buf.extend(d)
    flush()
    for f in files:
        f['pieces']=[['slice',*locations[v[1]]] if v[0]=='small' else v for v in f['pieces']]
    routes.append({'source':'/versions/:path*','destination':'/editions/portfolio/versions/:path*'})
    for p in chunks.glob('*.gz'):
        if p.name not in seen:p.unlink()
    (out/'manifest.json').write_text(dump(dict(format=2,base='starlit',files=files,parts=blobmeta)))
    (out/'routes.json').write_text(dump(routes))
    print(f'{len(fs)} static files, {len(files)} overlay entries, {len(seen)} gzip pieces, {sum(x["bytes"] for x in blobmeta.values())/1048576:.2f} MiB.',flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('public',type=Path);p.add_argument('--base',type=Path,default=P/'public/editions/starlit');p.add_argument('--out',type=Path,default=P/'releases/portfolio')
    a=p.parse_args()
    pack(a.public,a.base,a.out)
