"""Share the site's existing typefaces, palette and editorial measures across its authored interfaces."""
from pathlib import Path
import re,json
D=Path(__file__).resolve().parent
PART=re.compile(r'/\* @part ([a-z]+) \*/')
def apply(page:bytes)->bytes:
    if b'id="cm-suite-type"' in page:return page
    raw=PART.split((D/'suite_type.css').read_text('utf8'))
    pieces=dict(zip(raw[1::2],raw[2::2]));assert set(pieces)=={'tokens','shell','home','projects','work','contact'}
    def one(a,b):
        nonlocal page
        a=a.encode();b=b.encode()
        if page.count(a)!=1:raise ValueError('Cannot identify authored interface: '+a[:60].decode())
        page=page.replace(a,b,1)
    # The outer document already owns DM Sans, Playroom Roman and its complete offline CJK
    # fallback. A frame only receives its missing @font-face rules when it is actually opened.
    inner={key:pieces[key] for key in ('home','projects','work','contact')}
    js=r'''<script id="cm-type-frame-bridge">(()=>{
      const styles=STYLES, shared=TOKENS, cache=new Map();
      let faces;
      function faceCSS(names){
        if(!faces){faces=[];for(const sheet of document.styleSheets){let rules;try{rules=sheet.cssRules}catch{continue}
          for(const rule of rules){if(rule.type!==CSSRule.FONT_FACE_RULE)continue;
            const name=rule.style.getPropertyValue('font-family').trim().replace(/^['"]|['"]$/g,'');
            if(['DM Sans','Playroom Roman','Chenmu Songti'].includes(name))faces.push([name,rule.cssText]);
          }
        }}return faces.filter(([n])=>names.includes(n)).map(([,v])=>v).join('');
      }
      window.cmTypesetOwnFrame=(source,kind)=>{
        if(!['work','contact','projects'].includes(kind))return source;
        const hit=cache.get(kind);if(hit?.source===source)return hit.doc;
        const missing=kind==='projects'?['Chenmu Songti']:['DM Sans','Playroom Roman','Chenmu Songti'];
        const rules='<style id="cm-type-'+kind+'">'+faceCSS(missing)+shared+styles[kind]+'</style>';
        const doc=source.replace(/<\/head>/i,()=>rules+'\x3c/head>');cache.set(kind,{source,doc});return doc;
      };
      window.cmHomeType=styles.home;
    })();</script>'''.replace('STYLES',json.dumps(inner,ensure_ascii=True)).replace('TOKENS',json.dumps(pieces['tokens']))
    head='<style id="cm-suite-type">'+pieces['tokens']+pieces['shell']+'</style>'+js
    page=page.replace(b'</head>',head.encode()+b'</head>',1)
    one("root.innerHTML = '<style>'+assets.css+'</style>'+assets.html;", "root.innerHTML = '<style>'+assets.css+window.cmHomeType+'</style>'+assets.html;")
    one('srcDoc:window.previewFrames[t]','srcDoc:window.cmTypesetOwnFrame(window.previewFrames[t],t)')
    one('doc.write(storedPage("gallery"))','doc.write(window.cmTypesetOwnFrame(storedPage("gallery"),"projects"))')
    return page
