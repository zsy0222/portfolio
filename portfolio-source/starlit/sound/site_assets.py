"""Unpack an offline Chenmu edition for same-origin HTTP hosting without changing its artwork."""
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import re

EMBED=re.compile(rb'<div hidden style="display:none!important" id="([\w-]+)">')
URIS=re.compile(rb'data:(image/(?:webp|jpeg|png|gif|avif)|font/(?:woff2?|ttf|otf));base64,([a-zA-Z0-9+/]+={0,2})')
EXT={b'image/jpeg':'jpg',b'image/webp':'webp',b'image/gif':'gif',b'image/avif':'avif',b'image/png':'png',b'font/woff':'woff',b'font/woff2':'woff2',b'font/ttf':'ttf',b'font/otf':'otf'}
PART_SIZE=2*1024*1024
GALLERY=r'''function PlayableGallery(){
  const frame=Ai.useRef(null);
  Ai.useLayoutEffect(()=>{
    const holder=frame.current, controller=new AbortController(); let observer;
    const address=storedPage("gallery");
    fetch(address,{signal:controller.signal}).then(response=>{
      if(!response.ok)throw new Error(response.status);return response.text();
    }).then(source=>{
      if(controller.signal.aborted||!holder.isConnected)return;
      const doc=holder.contentDocument;
      doc.open();doc.write(window.cmTypesetOwnFrame(source,"projects"));doc.close();
      const sync=()=>doc.documentElement?.classList.toggle("dark",document.documentElement.classList.contains("dark"));
      sync();observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
    }).catch(()=>{
      if(controller.signal.aborted||!holder.isConnected)return;
      const doc=holder.contentDocument;
      doc.body.replaceChildren(doc.createTextNode("展台未能载入。"));
      const again=doc.createElement("a");again.textContent="重新打开展台";again.href=address;doc.body.append(again);
    });
    return ()=>{controller.abort();observer?.disconnect()};
  },[]);
  return Ie.jsx("iframe",{ref:frame,title:"Playable Worlds",className:"shared-gallery-frame"});
}
'''
STREAM=r'''async function pr(t){
 const segments=CM_SEGMENTS[t];if(!segments)throw Error("Missing project: "+t);
 let cursor=0;const cancel=new AbortController();
 const input=new ReadableStream({async pull(controller){
  if(cursor>=segments.length){controller.close();return}
  const response=await fetch(new URL(segments[cursor++],parent.location.href),{signal:cancel.signal});
  if(!response.ok)throw new Error("Project segment unavailable: "+response.status);
  controller.enqueue(new Uint8Array(await response.arrayBuffer()))
 },cancel(){cancel.abort()}});
 if(typeof DecompressionStream==="function")return new Response(input.pipeThrough(new DecompressionStream("gzip")),{headers:{"Content-Type":cr}}).blob();
 const chunks=[],inflate=new vr(part=>chunks.push(part.slice())),reader=input.getReader();
 for(;;){const step=await reader.read();if(step.done)break;inflate.push(step.value)}
 inflate.push(new Uint8Array(0),true);return new Blob(chunks,{type:cr})
}'''

def js(o):
    return json.dumps(o,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c').encode()

def extract_assets(page,public_dir):
    """Return (index.html bytes, counts). Write only assets below public_dir."""
    root=Path(public_dir);prefix='/assets/'
    seen=set();totalbytes=0
    def save(area,extension,data,stem=''):
        nonlocal totalbytes
        h=hashlib.sha256(data).hexdigest()[:24]
        name=f'{prefix}{area}/'+(stem+'-' if stem else '')+h+'.'+extension
        if name not in seen:
            dest=root/name.lstrip('/');dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(data);seen.add(name);totalbytes+=len(data)
        return name
    def uri(m):
        data=base64.b64decode(m[2],validate=True)
        return save('fonts' if m[1].startswith(b'font/') else 'media',EXT[m[1]],data).encode()
    def swap(p,a,b):
        if p.count(a)!=1:raise ValueError('Unexpected source near '+repr(a[:90]))
        return p.replace(a,b,1)
    store={'cm-img-p-':[],'cm-img-t-':[],'cm-img-f-':[]}; projects={};views={};bounds=[]
    for m in EMBED.finditer(page):
        key=m[1].decode();end=page.index(b'</div>',m.end());body=page[m.end():end]
        if key.startswith('cm-img-'):
            prefixkey,num=key.rsplit('-',1);indices=store[prefixkey+'-']
            assert int(num)==len(indices),key
            match=URIS.fullmatch(body.replace(b'<!---->',b''));assert match,key
            indices.append(uri(match).decode())
        elif key.startswith('packed-project-'):
            name=key.removeprefix('packed-project-')
            pack=base64.b64decode(body.replace(b'<!---->',b''),validate=True)
            # Validate the original compressed stream before emitting its exact bytes.
            with gzip.GzipFile(fileobj=io.BytesIO(pack)) as validate:
                while validate.read(1<<20):pass
            projects[name]=[save('projects','bin',pack[i:i+PART_SIZE],f'{name}-{i//PART_SIZE+1:02d}') for i in range(0,len(pack),PART_SIZE)]
        elif key.startswith('packed-view-'):
            name=key.removeprefix('packed-view-')
            islands=re.findall(rb'<script type="application/octet-stream">([^<]*)</script>',body)
            assert islands and b''.join(b'<script type="application/octet-stream">'+island+b'</script>' for island in islands)==body,key
            views[name]=b''.join(islands).replace(b'~CHENMU_RAW_LT_0~',b'<')
        else:continue
        bounds.append((m.start(),end+len(b'</div>')))
    assert all(store.values()) and set(projects)=={'winter','christmas','charlotte'} and set(views)=={'gallery','1','2','3'}
    html=b'';out=io.BytesIO();at=0
    for a,b in bounds:out.write(page[at:a]);at=b
    out.write(page[at:]);html=out.getvalue()
    # The getter contract remains synchronous; it returns an absolute current-origin
    # reference, suitable for a Blob iframe whose URL is not a valid relative base.
    a=html.index(b'<script id="cm-offline-index-script">');b=html.index(b'</script>',a)+9
    getters=b"""<script id="cm-online-index">(()=>{const media="""+js(store)+b""";
    window.__chenmuOfflineImages=(keys,prefix)=>{const o={},paths=media[prefix];if(keys.length!==paths.length)throw Error('Image catalogue mismatch');
    keys.forEach((key,i)=>Object.defineProperty(o,key,{value:new URL(paths[i],location.href).href,enumerable:true,writable:true,configurable:true}));return o};})();</script>"""
    html=html[:a]+getters+html[b:]
    # Source gallery still decodes the artist's unmodified self-contained projects on demand.
    g=views['gallery'];a=g.index(b'async function pr(t){document.readyState');b=g.index(b'window.portfolioPlayroomAssets=',a)
    views['gallery']=g[:a]+STREAM.encode().replace(b'CM_SEGMENTS',b'('+js(projects)+b')')+g[b:]
    links={}
    for name,doc in views.items():
        doc,n=re.subn(rb'<head\b[^>]*>',rb'\g<0><base href="/">',doc,count=1,flags=re.I);assert n,name
        links[name]=save('views','html',doc,'project-gallery' if name=='gallery' else 'scene-'+name)
    html=swap(html,b'function storedPage(k){return document.getElementById("packed-view-"+k).textContent.replaceAll("~CHENMU_RAW_LT_0~","<")};',b'const cmViews='+js(links)+b';function storedPage(k){return cmViews[k]};')
    html=swap(html,b'frame.srcdoc=assets.worlds[id];',b'frame.src=assets.worlds[id];')
    a=html.index(b'function PlayableGallery(){');b=html.index(b'function kD(){',a)
    html=html[:a]+GALLERY.encode()+html[b:]
    # The hall source is read only after visiting Blog. Injected photo URLs already
    # carry the current origin, avoiding data-URL payload transfer between frames.
    a=html.index(b'const vesperHTML="');b=html.index(b';\nfunction scrollToBlogWriting',a)
    gallery=json.loads(html[a+len(b'const vesperHTML='):b]).encode()
    gallink=save('views','txt',gallery,'vesper')
    html=html[:a]+b'const vesperSource='+js(gallink)+html[b:]
    html=swap(html,b'start=requestAnimationFrame(()=>{\n   const src=vesperHTML','''const request=new AbortController();
   start=requestAnimationFrame(async()=>{let vesperHTML;try{
     const response=await fetch(vesperSource,{signal:request.signal});if(!response.ok)throw Error(response.status);vesperHTML=await response.text()
   }catch(error){
     if(!request.signal.aborted){frame.srcdoc='<p lang="zh-CN">回廊未能载入。请刷新页面重试。</p>'}return
   }if(request.signal.aborted||!frame.isConnected)return;
   const src=vesperHTML'''.encode())
    html=swap(html,b'return ()=>{relay.disconnect();frame.removeEventListener(\'load\',sendMode);',b'return ()=>{request.abort();relay.disconnect();frame.removeEventListener(\'load\',sendMode);')
    # The remaining large URI sets live in the document, Shadow DOM or srcdoc (not
    # Blob documents); root-relative URLs work correctly for all three contexts.
    html=URIS.sub(lambda m:uri(m) if len(m[2])>=2048 else m[0],html)
    return html,dict(index_bytes=len(html),assets=len(seen),asset_bytes=totalbytes,index_images=sum(map(len,store.values())),projects=len(projects),views=len(links)+1,largest_asset=max((root/p.lstrip('/')).stat().st_size for p in seen))
