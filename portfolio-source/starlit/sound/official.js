/* CMJ · 所念皆星河. The providers retain their complete players and controls.
   No audio bytes, media URLs or credentials are copied into the static site. */
(()=>{
 'use strict';
 const sources={
   netease:{name:'网易云音乐',page:'https://music.163.com/song?id=1384026889',url:on=>'https://music.163.com/outchain/player?type=2&id=1384026889&auto='+(on?'1':'0')+'&height=66'},
   youtube:{name:'YouTube',page:'https://www.youtube.com/watch?v=ZPsbvoMvsz4',url:on=>'https://www.youtube-nocookie.com/embed/ZPsbvoMvsz4?autoplay='+(on?'1':'0')+'&controls=1&playsinline=1&rel=0'}
 };
 let root=null,provider='netease',folded=false;
 function available(){return ['http:','https:'].includes(location.protocol)&&navigator.onLine!==false}
 const css=`
#cm-original-player[hidden]{display:none!important}
#cm-original-player{--disc-bg:#232d27;--disc-ink:#f6eddb;--disc-brass:#d4b98d;position:fixed;z-index:62;left:max(60px,calc(env(safe-area-inset-left) + 54px));bottom:max(12px,env(safe-area-inset-bottom));max-width:calc(100vw - 74px);box-sizing:border-box;color:var(--disc-ink);font:500 12px/1.45 "DM Sans","Noto Sans CJK SC",system-ui,sans-serif;pointer-events:auto}
#cm-original-player .cm-disc{box-sizing:border-box;width:310px;max-width:100%;padding:7px 9px 8px;background:var(--disc-bg);color:var(--disc-ink);border:1px solid #978565;box-shadow:0 5px 17px #10231838;border-radius:3px}
#cm-original-player[data-provider=youtube] .cm-disc{width:min(420px,100%)}#cm-original-player[data-provider=youtube]{width:420px}
#cm-original-player .cm-disc-bar,#cm-original-player .cm-disc-links{display:flex;align-items:center;justify-content:space-between;gap:4px 8px}
#cm-original-player .cm-disc-bar{margin:0 0 4px}
#cm-original-player .cm-disc-title{color:var(--disc-ink);font:500 14px/1.35 "Chenmu Songti",Georgia,serif;letter-spacing:.035em;white-space:nowrap}
#cm-original-player .cm-disc-title small{font:500 10px Georgia,serif;letter-spacing:.06em;color:var(--disc-brass)}
#cm-original-player :is(a,button){box-sizing:border-box;appearance:none;min-height:24px;display:inline-flex;align-items:center;justify-content:center;color:var(--disc-ink);padding:2px 3px;border:0;background:transparent;cursor:pointer;font:inherit;line-height:1.25;white-space:nowrap;text-decoration:none}
#cm-original-player :is(a,button):hover{color:#fff3cc;text-decoration:underline}
#cm-original-player :is(a,button):focus-visible{outline:2px solid #efdcb3;outline-offset:-1px}
#cm-original-player iframe{display:block;width:100%;height:86px;border:0;margin:0;background:#f8f6ed;box-sizing:border-box}
#cm-original-player[data-provider=youtube] iframe{background:#191919;height:clamp(200px,25vw,240px);min-width:200px;min-height:200px}
#cm-original-player .cm-disc-note{margin:3px 2px 2px;font:inherit;line-height:1.45;color:#e1d6bf;font-size:11px}
#cm-original-player .cm-disc-links{flex-wrap:wrap;justify-content:flex-start}
#cm-original-player .cm-disc-links :last-child{margin-left:auto}
#cm-original-player[data-folded=true]{width:auto}
#cm-original-player[data-folded=true] .cm-disc-resume{min-height:33px;padding:4px 13px;background:var(--disc-bg);border:1px solid #8a795d;border-radius:18px}
@media(max-width:620px){#cm-original-player{left:max(47px,calc(env(safe-area-inset-left) + 44px));max-width:calc(100vw - 59px);bottom:max(8px,env(safe-area-inset-bottom))}#cm-original-player .cm-disc{padding:4px 6px;font-size:11px}#cm-original-player :is(a,button){min-height:23px}#cm-original-player .cm-disc-links{gap:2px 5px}}
@media(max-height:390px) and (orientation:landscape){#cm-original-player{max-height:calc(100dvh - 45px);overflow:auto}}
`;
 function theme(){
   if(document.getElementById('cm-original-type'))return;
   const style=document.createElement('style');style.id='cm-original-type';style.textContent=css;document.head.append(style);
 }
 function add(tag,cl='',str=''){const el=document.createElement(tag);if(cl)el.className=cl;if(str)el.textContent=str;return el}
 function button(cl,name,fn){const a=add('button',cl,name);a.type='button';a.addEventListener('click',fn);return a}
 function link(text,to){const a=add('a','',text);a.href=to;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',text+'（在新标签页打开）');return a}
 function removePlayer(){
   // Remove the iframe's browsing context instead of hiding or globally muting it.
   const f=root?.querySelector('iframe');if(f){f.removeAttribute('allow');f.remove()}
 }
 function paint(auto){
   if(!root)return;
   removePlayer();root.replaceChildren();root.hidden=false;root.dataset.provider=provider;
   root.dataset.folded=String(folded);root.setAttribute('role','region');root.setAttribute('aria-label','首页原曲播放器');
   if(folded){
     const resume=button('cm-disc-resume','▷ 恢复原曲',()=>{folded=false;paint(true);root.querySelector('.cm-disc-fold')?.focus({preventScroll:true})});
     resume.setAttribute('aria-expanded','false');root.append(resume);return;
   }
   const def=sources[provider],disc=add('section','cm-disc'),bar=add('header','cm-disc-bar'),title=add('span','cm-disc-title','所念皆星河 ');
   title.append(add('small','','/ CMJ'));
   const fold=button('cm-disc-fold','收起并暂停',()=>{folded=true;paint(false);root.querySelector('.cm-disc-resume')?.focus({preventScroll:true})});
   fold.setAttribute('aria-expanded','true');bar.append(title,fold);
   const frame=add('iframe');frame.id='cm-original-audio';frame.title='CMJ《所念皆星河》 · '+def.name+'官方播放器';
   frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=provider==='youtube';
   frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=def.url(Boolean(auto));
   const note=add('p','cm-disc-note','若未响起，请点播放器的播放键。');const links=add('div','cm-disc-links');
   links.append(link('原曲页面 ↗',def.page));
   const alt=button('cm-disc-provider',provider==='netease'?'换用 YouTube':'换用网易云',()=>{provider=provider==='netease'?'youtube':'netease';paint(true);root.querySelector('.cm-disc-provider')?.focus({preventScroll:true})});
   const use=button('cm-disc-local','内置原创',()=>{window.cmChooseTrack?.('local')});use.setAttribute('data-cm-use-local','');use.title='改听内置原创《星河夜航》';
   links.append(alt,use);disc.append(bar,frame,note,links);root.append(disc);
 }
 function start({anchor,gesture=false}={}){
   if(!available()||document.hidden||!(anchor instanceof HTMLElement))return false;
   if(root===anchor&&!root.hidden&&root.childElementCount)return true;
   if(root&&root!==anchor)pause();root=anchor;theme();paint(gesture);return true
 }
 function pause(){if(!root)return;removePlayer();root.replaceChildren();root.hidden=true;delete root.dataset.provider;delete root.dataset.folded;root=null}
 window.cmOfficialTrack=Object.freeze({start,pause,available});
})();
