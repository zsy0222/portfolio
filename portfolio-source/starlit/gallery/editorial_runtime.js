/* Progressive enhancement. The original React pages own all data and route state. */
(()=>{
 'use strict';
 const routes={
  wiki:['.wiki-index-page','cmWikiArt'],rss:['.rss-page','cmRSSArt'],about:['.about-archive','cmAboutArt']
 };
 const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
 let installed=null,scheduled=0;
 function mount(name,root,fn){
  const removers=[],seen=new Set(),reduced=()=>preference.matches;
  let watch;
  const appear=e=>{if(!e.isConnected)return;e.classList.add('cm-art-seen');e.dataset.cmSeen='true'};
  if('IntersectionObserver' in window){
   watch=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){appear(e.target);watch.unobserve(e.target)}
   },{rootMargin:'0px 0px -3% 0px',threshold:0});
  }
  function reveal(items){
   if(!items)return;
   if(typeof items==='string')items=root.querySelectorAll(items);
   if(items instanceof Element)items=[items];
   for(const e of items){
    if(!(e instanceof Element)||seen.has(e))continue;
    seen.add(e);e.classList.add('cm-art-watch');
    if(reduced()||!watch){appear(e);continue}
    watch.observe(e);
   }
  }
  const listener=()=>{if(reduced()){for(const e of seen)appear(e);watch?.disconnect()}};
  preference.addEventListener('change',listener);
  root.dataset.cmArt=name;document.documentElement.dataset.cmEditorial=name;
  const api={reduced,reveal,cleanups:removers,el:(tag,cls,content)=>{
    const node=document.createElement(tag);if(cls)node.className=cls;if(content!=null)node.textContent=String(content);return node;
  },onCleanup:fn=>{if(typeof fn==='function')removers.push(fn)}};
  try{const detach=fn(root,api);if(typeof detach==='function')removers.push(detach)}
  catch(err){console.error('Cannot display the editorial ornament',err)}
  return ()=>{for(const fn of removers.reverse())try{fn()}catch(err){console.error(err)}
   watch?.disconnect();preference.removeEventListener('change',listener);
   for(const el of seen){el.classList.remove('cm-art-watch','cm-art-seen');delete el.dataset.cmSeen}
   seen.clear();delete root.dataset.cmArt;delete document.documentElement.dataset.cmEditorial;
  };
 }
 function match(){
  const path=(location.hash.split('?')[0]||'').slice(2);
  if(!Object.hasOwn(routes,path))return null;
  const [selector,fn]=routes[path],root=document.querySelector(selector);
  return root&&typeof window[fn]==='function' ? {name:path,root,fn:window[fn]} :null;
 }
 function sync(){
  scheduled=0;const next=match();
  if(installed&&(!next||next.root!==installed.root||next.name!==installed.name)){installed.detach();installed=null}
  if(next&&!installed){installed={...next,detach:mount(next.name,next.root,next.fn)}}
 }
 const queue=()=>{if(!scheduled)scheduled=requestAnimationFrame(sync)};
 function start(){
  const app=document.getElementById('root');if(!app)return;
  const tree=new MutationObserver(()=>{if(!installed||!installed.root.isConnected)queue()});
  tree.observe(app,{childList:true,subtree:true});addEventListener('hashchange',queue);addEventListener('pageshow',queue);sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
