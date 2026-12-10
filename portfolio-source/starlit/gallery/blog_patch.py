"""Mount the playable gallery directly at /blog and retain the original journal."""
def apply(s:bytes)->bytes:
    def cut(start,stop,replacement=b''):
        nonlocal s
        a=s.index(start); b=s.index(stop,a)
        s=s[:a]+replacement+s[b:]
    def once(before,after):
        nonlocal s
        assert s.count(before)==1, before[:70]
        s=s.replace(before,after,1)

    # Remove the field atlas, its renderer & old 2D room outright. Retain gallery art.
    cut(b'/* A small field atlas.', b'/* Routes store stable destination IDs.')
    cut(b'/* The reader and its deep links still use the original archive IDs and arrays. */', b'var xt=ze(et()),RD=')
    cut(b'function TravelFilmStrip({album,onOpen}){',b'function TravelAlbums({onOpen}){')
    once(b" const paired=Object.entries(fieldAtlas).find(([,v])=>v.album===id)?.[0];\n",b'')
    a=s.index(b",paired&&h('a',{className:'ta-paired'")
    b=s.index(b"})]",a)
    s=s[:a]+s[b+2:]
    # New reader mounts only the room or the atlas. No old offscreen galleries are rendered.
    anchor=b'function Cy(){let[t,e]=(0,wa.useState)("posters")'
    cut(anchor,b'var nE=',
        b"""function Cy(){
 const album=new URLSearchParams(location.hash.split('?')[1]||'').get('view')==='albums',reader=wa.useRef(null);
 if(!album)return he.jsx('div',{className:'tr-host',children:he.jsx(VesperRoom,{})});
 return he.jsxs('div',{className:'tr-host',children:[he.jsx(TravelAlbums,{onOpen:(kind,idx,n,from)=>reader.current?.(idx,n,from)}),he.jsx(TravelPhotos,{roomPhotoRef:reader})]});
}""")
    # Normalize old shared hashes before boot and ahead of React on every hashchange.
    js="""<script>(()=>{
 const room='#/blog/travel', albums=room+'?view=albums';
 const ids=['wenzhou','hulunbuir','maanshan','qinghai-gansu','xian','nanjing','chongqing','wuxi','harbin','taiwan','malaysia'];
 const tickets=['zhejiang-wenzhou','inner-mongolia','anhui-maanshan','qinghai-gansu','xian-shaanxi',null,'chongqing','wuxi-jiangsu','harbin-heilongjiang','taiwan-new-taipei','malaysia-kuala-lumpur'];
 function normalize(){
  const [path,q]=location.hash.split('?'); if(path!==room)return; if(!q){history.replaceState(history.state,'','#/blog');return}
  const p=new URLSearchParams(q);if(!['scene','place','poster','focus','collection'].some(k=>p.has(k))&&!['salon','index'].includes(p.get('view')))return;
  const scene=p.get('scene'), place=p.get('place')||p.get('poster')||p.get('focus')||'', m=/^poster-(0[1-9]|10)-/.exec(place), coll=p.get('collection');
  let to='#/blog', i=m?+m[1]-1:ids.indexOf(place);
  if(i<0)i=tickets.indexOf(place);
  if(scene){const places={coast:'wenzhou',meadow:'hulunbuir',river:'chongqing'};if(Object.hasOwn(places,scene))to=albums+'&album='+places[scene]}
  else if(i>=0){to=coll==='photos'&&i!==5?albums+'&album='+ids[i]:room+'?work='+i+(coll==='tickets'?'&tab=ticket':'')}
  else if(p.get('view')==='index'||coll==='photos')to=albums;
  if(location.hash!==to)history.replaceState(history.state,'',to);
 }
 normalize(); addEventListener('hashchange',normalize,true);
})();</script>"""
    s=s.replace(b'</head>', ('<style>#blog-writing{scroll-margin-top:calc(var(--preview-header-height) + 14px)}</style>'+js+'</head>').encode(),1)
    # Real gallery is the first component in the Blog main. The original journal
    # and its filtering, post URLs, and reading pages continue underneath it.
    once(b'!t&&(0,xt.jsx)(xy,{}),',b'')
    once(b'i=vr.find(a=>a.slug===t);return(0,xt.jsxs)(xt.Fragment,{children:[(0,xt.jsxs)("section",{className:"page-intro journal-intro ui-enter"',
         b'i=vr.find(a=>a.slug===t);Ai.useEffect(()=>{if(new URLSearchParams(location.hash.split("?")[1]||"").get("section")==="articles"){const id=requestAnimationFrame(()=>document.getElementById("blog-writing")?.scrollIntoView({behavior:"instant"}));return()=>cancelAnimationFrame(id)}},[location.hash]);return(0,xt.jsxs)(xt.Fragment,{children:[!t&&(0,xt.jsx)(VesperRoom,{home:true}),(0,xt.jsxs)("section",{id:"blog-writing",tabIndex:-1,className:"page-intro journal-intro ui-enter"')
    once(b'bt,{href:"/blog","aria-current":t?void 0:"page",children:["All "',b'bt,{href:"/blog?section=articles","aria-current":t?void 0:"page",children:["All "')
    once(b'bt,{href:"/blog/travel",children:["\\u65C5\\u884C\\u5899 "',b'bt,{href:"/blog/travel?view=albums",children:["\\u65C5\\u884C\\u76F8\\u518C "')
    s=s.replace(b'bt,{href:"/blog",className:"journal-back-link',b'bt,{href:"/blog?section=articles",className:"journal-back-link')
    for t in ('const fieldAtlas=','function makeTravelScene(','北墙与户外','vesper:field','__NOCTURNE_ENTRY_PHOTO__','.nb-exhibit'): assert t.encode() not in s,t
    return s
