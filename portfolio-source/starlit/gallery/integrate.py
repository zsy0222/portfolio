"""Build a separate website. The previous offline portfolio is read only."""
import sys,json
from pathlib import Path
d=Path(__file__).resolve().parent
original=Path(sys.argv[1]) if len(sys.argv)>1 else d.parent/'revision'/'Chenmu-Portfolio.html'
s=original.read_bytes()
def swap(a,b):
 global s
 a,b=a.encode(),b.encode()
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
# The site already holds these poster bytes. Inject its archive when the iframe mounts.
html=(d/'暮钟回廊.html').read_text(encoding="utf-8")
plates=(d/'posters.json').read_text(encoding='utf-8')
assert html.count(plates)==1
initial="""
<script>(()=>{const target=!!OPENING_WORK!!;
 if(Number.isInteger(target.id)&&target.id>=0&&target.id<=10){
   const boot=document.getElementById('boot');let watcher;
   function enter(){
    if(!boot.hidden&&!boot.classList.contains('fault'))return;
    watcher?.disconnect();if(failed){if(target.id<10)original(target.id);return}
    visit(target.id);
    if(target.tab==='ticket'&&target.id!==5){
      if(book)changeKind('ticket');
      else{const listen=e=>{if(e.source===parent&&e.data?.type==='vesper:reply'&&e.data?.key===destinations[target.id]){
        removeEventListener('message',listen);if(trip.open&&bookId===target.id&&book)changeKind('ticket')
      }};addEventListener('message',listen)}
    }
   }
   watcher=new MutationObserver(enter);watcher.observe(boot,{attributes:true});enter();
 }
 addEventListener('pagehide',()=>{if(!failed&&typeof renderer!=='undefined'){renderer.dispose();renderer.forceContextLoss()}});
})();</script></body>"""
a0=html.index('<!-- begin-photo-stock -->');a1=html.index('<!-- end-photo-stock -->',a0)+len('<!-- end-photo-stock -->')
html=html[:a0]+html[a1:]
game=html.replace('id="books">local</script>','id="books">remote</script>').replace(plates,'!!TRAVEL_POSTERS!!').replace('antialias:true','antialias:innerWidth>=1000').replace('</body>',initial)
source=json.dumps(game,ensure_ascii=False).replace('<',r'\u003c')
extra='''
const vesperHTML=DATA_HERE;
function scrollToBlogWriting(e){
 if(e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 const el=document.getElementById('blog-writing');
 if(!el)return;
 e.preventDefault();el.focus({preventScroll:true});
 el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function VesperRoom({home=false}={}){
 const h=Ot.jsx, hh=Ot.jsxs;
 const focusFrame=Ai.useRef(null);
 Ai.useEffect(()=>{
   const frame=focusFrame.current;let url=null,start=0;
   const params=new URLSearchParams(location.hash.split('?')[1]||''),idx=params.get('work');
   const target={id:/^(?:[0-9]|10)$/.test(idx||'')?Number(idx):-1,tab:params.get('tab')==='ticket'?'ticket':'photos'};
   start=requestAnimationFrame(()=>{
   const src=vesperHTML.replace('<html lang="zh-CN">','<html lang="zh-CN" data-gallery-theme="'+(document.documentElement.classList.contains('dark')?'night':'day')+'">').replace('!!OPENING_WORK!!',()=>JSON.stringify(target)).replace('!!TRAVEL_POSTERS!!',()=>JSON.stringify(co.map((v,i)=>({src:window.previewImages[v.image],name:V_NAMES[i],ratio:.75}))));
   url=URL.createObjectURL(new Blob([src],{type:'text/html;charset=utf-8'})); frame.src=url;
   });
   function dispatch(e){
    if(e.source!==frame.contentWindow||!e.data)return;
    const d=e.data;
    if(d.type!=='vesper:album')return;
    const ticket={taiwan:'06-taiwan-new-taipei',wuxi:'05-wuxi-jiangsu',wenzhou:'09-zhejiang-wenzhou',hulunbuir:'03-inner-mongolia',chongqing:'04-chongqing',harbin:'08-harbin-heilongjiang',xian:'01-xian-shaanxi','qinghai-gansu':'02-qinghai-gansu',malaysia:'10-malaysia-kuala-lumpur',maanshan:'07-anhui-maanshan'};
    if(!Object.hasOwn(ticket,d.key))return;
    const a=yr.find(x=>x.id===d.key);if(!a)return;
    const photos=a.photos.map(x=>window.previewImages[x.src]);
    const book={name:a.place,photos,ticket:window.previewImages['/images/v2/travel-wall/concept-covers/'+ticket[d.key]+'.webp']};
    e.source.postMessage({type:'vesper:reply',key:d.key,book},'*');
   }
   const sendMode=()=>frame.contentWindow?.postMessage({type:'vesper:theme',night:document.documentElement.classList.contains('dark')},'*');
   const relay=new MutationObserver(sendMode);relay.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   frame.addEventListener('load',sendMode);
   window.addEventListener('message',dispatch);
   return ()=>{relay.disconnect();frame.removeEventListener('load',sendMode);window.removeEventListener('message',dispatch);cancelAnimationFrame(start);frame.src='about:blank';if(url)URL.revokeObjectURL(url)};
 },[]);
 return hh('section',{className:'tr-shell vesper-wrap',children:[
   h(TravelEntryBar,{active:'corridor',home}),
   h('iframe',{ref:focusFrame,className:'vesper-frame',title:'暮钟回廊 · 可漫游的三维海报展',allowFullScreen:true,tabIndex:0,onLoad:()=>{const a=document.activeElement,f=focusFrame.current;if(!f||!f.src.startsWith('blob:')||document.hidden||new URLSearchParams(location.hash.split('?')[1]||'').get('section')==='articles')return;if(a===document.body||a===f||a?.closest('.studio-header'))f.focus({preventScroll:true})}}),
   hh('div',{className:'vesper-meta',children:[h('span',{children:'WASD 行走　·　点画框翻阅照片　·　H 操作说明'}),h('a',{href:'#/blog?section=articles',onClick:home?scrollToBlogWriting:undefined,children:'阅读 Blog 文章　↓'})]})
 ]})
}
'''.replace('V_NAMES',json.dumps([p['name'] for p in json.loads(plates)],ensure_ascii=False)).replace('DATA_HERE',source)
swap("function TravelEntryBar({active}){",extra+"function TravelEntryBar({active,home=false}){")
swap("href:'#/blog/travel','aria-current':active==='room'?'page':undefined,children:'展厅漫游'", "href:'#/blog','aria-current':active==='corridor'?'page':undefined,children:'暮钟回廊'")
swap("h('span',{children:'CHENMU  /  TRAVEL'},'wordmark')", "h('a',{href:'#/blog?section=articles',onClick:home?scrollToBlogWriting:undefined,children:'文章'},'journal'), h('span',{children:'CHENMU  /  TRAVEL'},'wordmark')")
from blog_margin import apply as apply_blog_margin
from blog_patch import apply as apply_blog
from navpatch import apply as apply_nav
from editorial import apply as apply_editorial
from typography import apply as typeset
from offline_assets import apply as prepare_offline_media
s=prepare_offline_media(typeset(apply_nav(apply_editorial(apply_blog_margin(apply_blog(s))))))
from site_opening import apply as add_title_leaf
s=add_title_leaf(s)
reader=(d/'blog_reading.css').read_bytes()
assert b'</style' not in reader.lower() and b'cm-blog-reading-measures' not in s
s=s.replace(b'</head>',b'<style id="cm-blog-reading-measures">'+reader+b'</style></head>',1)
# The downloadable site and its future domain share the same public feed.
from rss_build import build_feed_and_rebase
s,_public_count=build_feed_and_rebase(s,d)
(d/'Chenmu-Portfolio-Explore.html').write_bytes(s)
