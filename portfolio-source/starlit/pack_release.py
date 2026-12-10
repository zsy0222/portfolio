"""Turn a verified domain deployment ZIP into the checked-in Starlit release."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[2]
CHUNK_BYTES=1536*1024
PROTECTED=('/wiki','/status','/wiki/ask')
REQUIRED={'index.html','robots.txt','feed.xml','sitemap.xml','social/river.jpg','assets/audio/home-nocturne.mp3'}
def digest(data):return hashlib.sha256(data).hexdigest()
def safe_path(name):
    return bool(name) and '\x00' not in name and '\\' not in name and ':' not in name and all(p not in ('','.','..') for p in name.split('/'))
def with_robots_exclusions(raw):
    lines=raw.decode('utf-8').splitlines()
    rules=[];active=False;seen=False
    for idx,line in enumerate(lines):
        key,sep,val=line.split('#',1)[0].partition(':')
        if not sep:continue
        key=key.strip().lower();val=val.strip()
        if key=='user-agent':
            if active:break
            if val=='*':active=True;seen=True;start=idx+1;end=len(lines)
        elif active:
            if key=='disallow':rules.append(val)
            if key=='sitemap':end=min(end,idx)
    if not seen:lines[:0]=['User-agent: *',*('Disallow: '+p for p in PROTECTED),'']
    else:
        for idx in range(start,len(lines)):
            if lines[idx].split('#',1)[0].partition(':')[0].strip().lower()=='user-agent':end=min(end,idx);break
        lines[end:end]=['Disallow: '+p for p in PROTECTED if p not in rules]
    return ('\n'.join(lines)+'\n').encode('utf-8')
def verify_managed(out):
    if not out.exists():return
    if out.is_symlink() or not out.is_dir():raise ValueError(f'Not a release directory: {out}')
    if not any(out.iterdir()):return
    if {p.name for p in out.iterdir()}!={'manifest.json','parts'}:raise ValueError(f'Unexpected files in {out}')
    man=out/'manifest.json';parts=out/'parts'
    if man.is_symlink() or parts.is_symlink() or not parts.is_dir():raise ValueError('Invalid existing release')
    cfg=json.loads(man.read_text())
    if cfg.get('edition')!='starlit' or cfg.get('format')!=1:raise ValueError('Destination is not an existing Starlit release')
    declared={x['name'] for x in cfg['archive']['parts']}
    children=list(parts.iterdir())
    if declared!={f.name for f in children} or not all(f.is_file() and not f.is_symlink() and re.fullmatch(r'part-[0-9]{3,}\.bin',f.name) for f in children):
        raise ValueError('Unexpected parts in existing release')
def pack(archive,out,reference=None):
    out=out.resolve() if not out.is_symlink() else out
    verify_managed(out);out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.starlit-pack-') as tmp:
        tmp=Path(tmp);new=tmp/'new';(new/'parts').mkdir(parents=True);records=[]
        repack=tmp/'release.zip'
        with ZipFile(archive) as orig,ZipFile(repack,'w',compression=ZIP_DEFLATED,compresslevel=5,allowZip64=False) as z:
            names=orig.namelist()
            if len(names)!=len(set(names)) or any(not safe_path(s) for s in names) or not REQUIRED<=set(names):raise ValueError('Invalid or incomplete static ZIP')
            if reference:
                checked={p.relative_to(reference).as_posix() for p in reference.rglob('*') if p.is_file()}
                if checked!=set(names):raise ValueError('Unpacked build does not match ZIP paths')
            for name in sorted(names):
                item=orig.getinfo(name);mode=item.external_attr>>16
                if item.is_dir() or stat.S_ISLNK(mode):raise ValueError('Expected regular file: '+name)
                raw=orig.read(item)
                if reference and raw!=(reference/name).read_bytes():raise ValueError('Build differs from ZIP: '+name)
                if name=='robots.txt':raw=with_robots_exclusions(raw)
                h=ZipInfo(name,date_time=(1980,1,1,0,0,0));h.create_system=3;h.compress_type=ZIP_DEFLATED;h.external_attr=0o100644<<16
                z.writestr(h,raw,compress_type=ZIP_DEFLATED,compresslevel=5)
                records.append(dict(path=name,bytes=len(raw),sha256=digest(raw)))
        parts=[];whole=hashlib.sha256()
        with repack.open('rb') as f:
            while block:=f.read(CHUNK_BYTES):
                name=f'part-{len(parts)+1:03}.bin';whole.update(block)
                (new/'parts'/name).write_bytes(block)
                parts.append(dict(name=name,bytes=len(block),sha256=digest(block)))
        cfg=dict(format=1,edition='starlit',archive=dict(format='zip',bytes=repack.stat().st_size,sha256=whole.hexdigest(),parts=parts),files=records)
        (new/'manifest.json').write_text(json.dumps(cfg,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        previous=tmp/'previous'
        if out.exists():out.rename(previous)
        try:new.rename(out)
        except BaseException:
            if previous.exists():previous.rename(out)
            raise
    print(f'{len(records)} files, {len(parts)} parts, archive SHA-256 {whole.hexdigest()}')
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('zip',type=Path,help='Complete static ZIP produced by build_domain.py pack')
    ap.add_argument('--check-directory',type=Path,help='Compare the ZIP to the same unpacked website before repacking')
    ap.add_argument('--out',type=Path,default=ROOT/'releases'/'starlit')
    a=ap.parse_args();pack(a.zip,a.out,a.check_directory)
