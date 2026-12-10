// Named cues from actual state transitions. No input polling or extra animation loop.
(()=>{if(window.cmHallCue)return;
 const valid=new Set(['step','run','lamp-on','lamp-off','album-open','page']);
 window.cmHallCue=kind=>{
   if(document.hidden||!valid.has(kind))return;
   if(window===parent){window.cmAudioFX?.play(kind);return}
   const target=location.origin;
   parent.postMessage({type:'vesper:sfx',kind},target==='null'?'*':target);
 };
})();
