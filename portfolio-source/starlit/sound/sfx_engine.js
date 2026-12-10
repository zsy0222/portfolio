// Chenmu, gallery sound. Every cue is synthesized locally from its physical gesture.
(()=>{
'use strict';
if(window.cmAudioFX)return;
const lengths={'step':.24,'run':.27,'lamp-on':.51,'lamp-off':.38,'album-open':.53,'page':.33};
const levels={'step':.105,'run':.135,'lamp-on':.14,'lamp-off':.12,'album-open':.13,'page':.14};
const guard={'step':85,'run':78,'lamp-on':75,'lamp-off':75,'album-open':120,'page':85};
const active=new Set(),cache=new Map(),last=new Map(),sequence=new Map();
let ctx=null,bus=null,enabled=false,consented=false,disposed=false;
const tau=2*Math.PI,clamp=v=>Math.min(1,Math.max(0,v));
function seedNoise(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}}
function makeCue(kind,variant){
 const sr=ctx.sampleRate,k=Object.keys(lengths).indexOf(kind),rnd=seedNoise(0xaceb121+k*26571+variant*17027);
 const time=lengths[kind],n=Math.ceil((time+.109)*sr),b=ctx.createBuffer(2,n,sr);
 const dry=new Float32Array(n),a=b.getChannelData(0),z=b.getChannelData(1),j=.94+(rnd()+1)*.064;
 let lp=0,hp=0,grain=0,ph=0,peak=.0001;const envelope=(u,decay,attack)=>u<=0?0:Math.exp(-u/decay)*(1-Math.exp(-u/attack));
 for(let i=0;i<Math.ceil(time*sr);i++){
   const t=i/sr,x=rnd(),rough=rnd();lp+=.12*(x-lp);hp+=.41*(x-hp);grain+=.042*(rough-grain);
   let y=0;
   if(kind==='step'||kind==='run'){
     const fast=kind==='run',lung=t*j;
     // A soft leather heel arrives first; the forefoot settles into the carpet.
     ph+=tau*(fast?78:70)*(1+.60*Math.exp(-lung/.022))*j/sr;
     const toe=lung-(fast?.056:.080);
     y=.8*Math.sin(ph)*envelope(lung,fast?.035:.028,.0027)
      +.49*(lp+1.8*grain)*envelope(lung,.028,.0017)
      +.32*(hp-lp)*envelope(toe,fast?.029:.021,.006)
      +.14*Math.sin(tau*142*toe*j)*envelope(toe,.028,.006);
   }else if(kind==='lamp-on'||kind==='lamp-off'){
     const on=kind==='lamp-on',e=on?.083:.048;
     // Brass wire and glass lightly touch twice. The wick adds a close breath.
     const ping=(u,f,d,w)=>w*Math.sin(tau*f*j*u)*envelope(u,d,.0022);
     y=ping(t,on?815:684,.105,.28)+ping(t,(on?815:684)*2.47,.055,.09)
       +ping(t-e,on?1068:902,.084,.13)+ping(t-e,(on?1068:902)*1.8,.05,.042)
       +(hp-lp)*envelope(t,.010,.001)*.43+(on?.18:.12)*(2.1*lp+grain)*envelope(t-e,on?.072:.043,.020);
   }else {
     const open=kind==='album-open',phase=clamp(t/(open?.39:.245)),swish=Math.sin(Math.PI*phase)**1.75;
     // A wide paper flex followed by a quieter, slightly asynchronous edge.
     const rib=.75+.25*Math.sin(tau*(17+10*phase)*t+2*grain);
     y=(.60*(hp-lp)+.70*lp+.35*grain)*swish*rib
       +.32*(hp-lp)*envelope(t-(open?.30:.18),.025,.002)
       +(open?.30:.15)*Math.sin(tau*(open?123:183)*j*t)*envelope(t-(open?.085:.215),.023,.004);
   }
   dry[i]=y*Math.min(1,(time-t)/.010);peak=Math.max(peak,Math.abs(y));
 }
 const r1=Math.round(sr*.026),r2=Math.round(sr*.052),r3=Math.round(sr*.078),r4=Math.round(sr*.097);
 const amp=levels[kind]/peak;const tap=(i,d)=>i>=d?dry[i-d]:0;
 for(let i=0;i<n;i++){const base=dry[i]*amp;a[i]=base+amp*(.085*tap(i,r1)+.035*tap(i,r4));z[i]=base+amp*(.065*tap(i,r2)+.046*tap(i,r3))}
 return b;
}
function stopVoices(){
 active.forEach(v=>{try{v.stop()}catch{}try{v.disconnect()}catch{}});active.clear();last.clear();
}
function sync(){
 if(!ctx)return;
 const audible=enabled&&consented&&!document.hidden&&!disposed;
 bus.gain.value=audible?1:0;
 if(!audible){stopVoices();if(ctx.state==='running')ctx.suspend().catch(()=>{})}
 else if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});
}
function unlock(){
 if(disposed)return false;
 try {
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
   ctx=new AC({latencyHint:'interactive'});bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)}
  consented=true;sync();return true;
 }catch{return false}
}
function setEnabled(on){enabled=on===true;sync()}
function play(kind){
 if(disposed||!enabled||!consented||!ctx||ctx.state!=='running'||document.hidden||!Object.hasOwn(lengths,kind))return false;
 const now=performance.now();if(now-(last.get(kind)??-Infinity)<guard[kind])return false;
 const serial=(sequence.get(kind)||0),variant=serial%3,id=kind+':'+variant;
 try{
  if(!cache.has(id))cache.set(id,makeCue(kind,variant));sequence.set(kind,serial+1);last.set(kind,now);
  while(active.size>=5){const v=active.values().next().value;active.delete(v);try{v.stop();v.disconnect()}catch{}}
  const v=ctx.createBufferSource();v.buffer=cache.get(id);v.connect(bus);
  v.onended=()=>{active.delete(v);try{v.disconnect()}catch{}};active.add(v);v.start();
  window.dispatchEvent(new CustomEvent('cm:sfx-play',{detail:{kind}}));return true;
 }catch{return false}
}
function onCue(e){
 const d=e.data;if(!d||d.type!=='vesper:sfx'||!Object.hasOwn(lengths,d.kind))return;
 const frame=document.querySelector('iframe.vesper-frame');if(!frame||frame.contentWindow!==e.source)return;
 // Chromium serializes local HTML as "file://" and its authored Blob frame as "null".
 // Limit that exception to the exact mounted frame with a local Blob URL.
 const localOpaque=location.protocol==='file:'&&e.origin==='null'&&/^blob:(?:null|file:)/.test(frame.src);
 if(e.origin!==location.origin&&!localOpaque)return;
 if(!/^#\/blog(?:\/|\?|$)/.test(location.hash))return;
 play(d.kind);
}
window.addEventListener('message',onCue);
document.addEventListener('visibilitychange',sync);
window.addEventListener('hashchange',stopVoices);
window.addEventListener('pagehide',e=>{stopVoices();if(e.persisted){if(ctx?.state==='running')ctx.suspend().catch(()=>{});return}
 disposed=true;cache.clear();if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})});
window.addEventListener('pageshow',sync);
window.cmAudioFX=Object.freeze({unlock,setEnabled,play});
})();
