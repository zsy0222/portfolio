"""Restore byte-identical editor inputs from an already materialized public edition."""
import argparse,base64,hashlib,json,re
from pathlib import Path
P=Path(__file__).resolve().parent
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('public',nargs='?',type=Path,default=P.parents[1]/'public'/'editions'/'starlit')
ap.add_argument('--out',type=Path,default=P)
args=ap.parse_args();src=args.public.resolve();out=args.out.resolve()
config=json.loads((P/'authoring-assets.json').read_text())
def hashed(raw):return hashlib.sha256(raw).hexdigest()
def asset(spec):
 file=(src/spec['asset']).resolve()
 if src not in file.parents:raise ValueError('Unexpected external asset path')
 if not file.is_file() and src.name=='starlit':
  overlay=src.with_name('portfolio')
  candidate=(overlay/spec['asset']).resolve()
  if overlay not in candidate.parents:raise ValueError('Unexpected external overlay asset path')
  file=candidate
 raw=file.read_bytes()
 if hashed(raw)!=spec['sha256']:raise ValueError('Asset differs: '+spec['asset'])
 return raw
def rebuild(value):
 if isinstance(value,dict) and 'uriPrefix' in value:return value['uriPrefix']+base64.b64encode(asset(value)).decode('ascii')
 if isinstance(value,dict):return {k:rebuild(v) for k,v in value.items()}
 if isinstance(value,list):return [rebuild(v) for v in value]
 return value
outputs={}
for key,separators in [('albums',(',',':')),('posters',None)]:
 name=key+'.json';data=json.dumps(rebuild(config[key]),ensure_ascii=False,separators=separators).encode()
 if hashed(data)!=config['checksums'][name]:raise ValueError('Archive encoding differed: '+name)
 outputs['gallery/'+name]=data
scene=(src/config['three']['scene']).read_bytes()
three=[m[1] for m in re.finditer(rb'<script>(.*?)</script>',scene,re.S) if hashed(m[1])==config['three']['sha256']]
if len(three)!=1:raise ValueError('The original Three.js library could not be identified')
outputs['gallery/node_modules/three/build/three.min.js']=three[0]
outputs['gallery/node_modules/three/LICENSE']=(P/'THREE-LICENSE.txt').read_bytes()
outputs['sound/assets/star-river.mp3']=asset(config['localMusic'])
outputs['sound/river.jpg']=asset(config['shareCover'])
for name,raw in outputs.items():
 target=out/name;target.parent.mkdir(parents=True,exist_ok=True)
 if target.exists() and target.read_bytes()!=raw:raise ValueError('Refusing to overwrite an edited input: '+str(target))
 if not target.exists():target.write_bytes(raw)
 print(name,len(raw),hashed(raw))
