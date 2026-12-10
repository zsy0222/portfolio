"""Keep the artist's single-file offline edition, make large resources inert and lazy.

Repacking changes their HTML transport only. Call apply on the completed site's
bytes after other patches that rely on the original embedding syntax.
"""
from __future__ import annotations

import io
import json
import re

_CHUNK = 64 * 1024
_INDEX = b'cm-offline-index-script'
_PROJECT = re.compile(rb'<script id="(packed-project-[\w-]+)" type="application/octet-stream">')
_VIEW = re.compile(rb'<script type="text/x-chenmu-view" id="(packed-view-[\w-]+)">')
_B64 = re.compile(rb'[A-Za-z0-9+/]+={0,2}')
_IMAGE = re.compile(rb'data:image/[A-Za-z0-9.+-]+;base64,[A-Za-z0-9+/]+={0,2}')
_JS = b"""<script id="cm-offline-index-script">
window.__chenmuOfflineImages=function(keys,prefix){
 const result={};
 function put(k,v){Object.defineProperty(result,k,{value:v,enumerable:true,configurable:true,writable:true});return v}
 keys.forEach(function(k,i){Object.defineProperty(result,k,{
  configurable:true,enumerable:true,
  get:function(){return put(k,document.getElementById(prefix+i).textContent)},
  set:function(v){put(k,v)}
 })});
 return result;
};
</script>"""

def _split(data:bytes):
    p=0
    while p<len(data):
        e=min(len(data),p+_CHUNK)
        # Never insert an element or a comment inside a UTF-8 sequence.
        while e<len(data) and data[e]&0xc0==0x80:
            e-=1
        yield data[p:e]
        p=e

def _div(key:bytes,contents:bytes)->bytes:
    return b'<div hidden style="display:none!important" id="'+key+b'">'+contents+b'</div>'

def _resource_div(key:bytes,data:bytes)->bytes:
    # The decoder explicitly consumes TEXT_NODE children, skipping comments.
    return _div(key,b'<!---->'.join(_split(data)))

def apply(page:bytes)->bytes:
    if b'id="'+_INDEX+b'"' in page:
        return page
    changes=[]
    for m in _PROJECT.finditer(page):
        a=m.end(); b=page.index(b'</script>',a)
        value=page[a:b]
        if not _B64.fullmatch(value):
            raise ValueError('Unexpected packed project encoding: '+m.group(1).decode())
        changes.append((m.start(),b+9,_resource_div(m.group(1),value)))
    for m in _VIEW.finditer(page):
        a=m.end(); b=page.index(b'</script>',a)
        value=page[a:b]
        if b'<' in value:
            raise ValueError('Missing raw markup escaping in '+m.group(1).decode())
        # Raw-text elements preserve literal ampersands. A parent element's
        # textContent concatenates them, which is how the view loader reads it.
        raw=b''.join(b'<script type="application/octet-stream">'+chunk+b'</script>' for chunk in _split(value))
        changes.append((m.start(),b+9,_div(m.group(1),raw)))
    entry=page.index(b'<script>window.previewPosts=')
    archive=io.BytesIO()
    for name,prefix in [(b'window.previewImages',b'cm-img-p-'),(b'taThumbs',b'cm-img-t-'),(b'taPrints',b'cm-img-f-')]:
        a=page.rfind(name+b'={')
        if a<0:
            # Older revisions did not include thumbnail and print indexes.
            if name==b'window.previewImages': raise ValueError('Missing main picture index')
            continue
        a+=len(name)+1
        b=page.index(b'}',a)+1
        obj=json.loads(page[a:b])
        for i,(key,data) in enumerate(obj.items()):
            val=data.encode('ascii')
            if not _IMAGE.fullmatch(val):
                raise ValueError('Unexpected encoded image: '+key)
            archive.write(_resource_div(prefix+str(i).encode(),val))
        keys=json.dumps(list(obj),ensure_ascii=True,separators=(',',':')).replace('<','\\u003c').encode('ascii')
        changes.append((a,b,b'window.__chenmuOfflineImages('+keys+b',"'+prefix+b'")'))
    archive.write(_JS)
    changes.append((entry,entry,archive.getvalue()))
    changes.sort(key=lambda c:c[0])
    result=io.BytesIO()
    previous=0
    with memoryview(page) as source:
        for a,b,replacement in changes:
            if previous>a: raise ValueError('Overlapping resource embeds')
            result.write(source[previous:a]);result.write(replacement)
            previous=b
        result.write(source[previous:])
    return result.getvalue()
