const state={s:4.22,u:0,v:0,z:0,yaw:0,goal:0,pitch:0,angle:0,run:false,focus:-1,near:0,travel:null,detail:0,low:false,lantern:true,burstKey:null,burstStick:false};
const keys=new Set(),seen=new Set(),axis={x:0,y:0},ray=new T.Raycaster(),ptr=new T.Vector2(),clock=new T.Clock(),toAngle=a=>Math.atan2(Math.sin(a),Math.cos(a)),damp=(d,t)=>1-Math.exp(-d*t);
const ready=()=>$('#boot').hidden&&!document.querySelector('dialog[open]');
let age=0,toastTimer=0,old=-1,held=null,stickId=null,prevHint=0,frameCost=0,perfN=0;
function notice(t,n=1800){let m=$('#toast');m.textContent=t;m.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>m.style.opacity=0,n)}
function resize(){state.still=-1;
 let ar=innerWidth/Math.max(1,innerHeight);camera.aspect=ar;camera.fov=ar<.86?72:ar>2?55:59;camera.updateProjectionMatrix();
 let budget=state.low?740000:2320000;renderer.setPixelRatio(Math.min(devicePixelRatio,state.low?1:1.6,Math.sqrt(budget/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',resize);resize();
const lantern=makeTravellingLamp(doll);
// The original continuous gallery has a single clear aisle across every bay.
const walkHalfWidth=R-.95, cameraHalfWidth=R-.46, clickHalfWidth=walkHalfWidth-.07;
// All pointing modes share a pitch measured in radians from the default
// composition. Negative is up. Clamp before the polar singularities.
const pitchUp=-1.19,pitchDown=.98;
const TAP=310,directional=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const headingKey=k=>['n','s','w','e'][directional.indexOf(k)%4];
let lastKeyTap=null,lastStickTap=null,stickHeading=null,stickDown=0,pressAt=new Map();
function stopAll(){lastKeyTap=lastStickTap=stickHeading=null;pressAt.clear();state.burstKey=null;state.burstStick=false;state.v=state.z=0;keys.clear();axis.x=axis.y=0;held=null;stickId=null;$('#stick').style.transform='';state.travel=null}
function approach(i){if(i===old)return;old=i;state.near=i;$('#nearest').textContent=(arts[i].side<0?'‹ ':'')+plates[i].name+(arts[i].side>0?' ›':'');$('#count').innerHTML=num(i)+'<i> / 10</i>';all('#rail i').forEach((e,k)=>e.className=(seen.has(k)?'seen ':'')+(i===k?'here':''))}
function endPortrait(restore=false){
 if(!state.portrait)return;state.portrait=false;
 if(restore){state.goal=state.returnYaw;state.pitch=state.returnPitch}else state.goal=state.yaw;
 $('#portrait').setAttribute('aria-pressed','false');
}
function look(dir){endPortrait();resetMouse();if(state.focus>=0)leave();state.goal=dir*PI*.463;state.pitch=0;state.travel=null;$('#leftLook').classList.toggle('active',dir<0);$('#rightLook').classList.toggle('active',dir>0)}
function inspect(i,jump=false){
 if(!ready())return;if(captured())document.exitPointerLock();resetMouse();i=(i+10)%10;const a=arts[i];stopAll();state.v=state.z=0;
 if(jump||Math.abs(state.s-a.s)>5.1||state.focus>=0){state.s=a.s;state.u=0;state.yaw=state.goal=0;state.angle=angle(state.s);state.detail=1}
 state.focus=i;seen.add(i);old=-1;approach(i);$('#work').textContent=num(i)+' · '+plates[i].name;$('#focus').hidden=false;document.body.classList.add('inspecting');$('#toast').style.opacity=0;$('#exitLook').focus({preventScroll:true})
}
function leave(){state.focus=-1;$('#focus').hidden=true;document.body.classList.remove('inspecting');view.focus({preventScroll:true})}
function show(id){if(captured())document.exitPointerLock();resetMouse();stopAll();$(id).showModal()}
$('#enterArt').onclick=()=>visit(state.focus);$('#source').onclick=()=>original(state.focus);$('#next').onclick=()=>inspect(state.focus+1);$('#prev').onclick=()=>inspect(state.focus-1);
$('#exitLook').onclick=leave;$('#catalog').onclick=()=>show('#list');$('#help').onclick=()=>show('#guide');$('#interact').onclick=()=>visit(state.near);
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('此窗口暂不支持全屏')}};
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#lantern').onclick=()=>{
 state.lantern=!state.lantern;lantern.set(state.lantern);$('#lantern').setAttribute('aria-pressed',String(state.lantern));
 $('#lantern').title=state.lantern?'收起提灯 · G':'提起灯笼 · G';notice(state.lantern?'已提灯':'已收灯',850)
};
$('#leftLook').onclick=()=>look(-1);$('#rightLook').onclick=()=>look(1);$('#centerLook').onclick=()=>look(0);
$('#portrait').onclick=()=>{
 if(state.portrait){endPortrait(true);return}
 resetMouse();stopAll();unsnap();state.returnYaw=state.yaw;state.returnPitch=state.pitch;state.portrait=true;
 const bounds=new T.Box3().setFromObject(doll.root);state.portraitH=cl(bounds.max.y-bounds.min.y,1.55,2.3);
 state.goal=toAngle(PI+state.angle-angle(state.s));state.pitch=0;$('#portrait').setAttribute('aria-pressed','true')
};$('#pace').onclick=()=>{state.run=!state.run;$('#pace').classList.toggle('active',state.run);$('#pace').setAttribute('aria-pressed',state.run);$('#pace').textContent=state.run?'走路':'跑步';notice(state.run?'已切换为奔跑':'已切换为步行',900)};
addEventListener('blur',stopAll);document.addEventListener('visibilitychange',stopAll);
const moves=directional;
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;let k=e.code;
 if(!ready()){if($('#viewprint').open&&['ArrowRight','ArrowLeft'].includes(k)){e.preventDefault();original(peek+(k==='ArrowRight'?1:-1))}return}
 if(k==='Space'&&e.target.closest('button')&&e.target.matches(':focus-visible')&&Math.abs(state.goal)<.01)return;
 if([...moves,'Space','KeyF','KeyE','KeyQ','KeyH','KeyP','PageUp','PageDown','KeyI','KeyK'].includes(k))e.preventDefault();
 if(state.focus>=0){if(e.repeat)return;if(['Escape','KeyF'].includes(k))leave();if(k==='ArrowLeft')inspect(state.focus-1);if(k==='ArrowRight')inspect(state.focus+1);return}
 if(moves.includes(k)){endPortrait();state.travel=null;$('#hint').style.opacity=0;
   if(!e.repeat&&!keys.has(k)){
     const t=performance.now(),d=headingKey(k);pressAt.set(k,t);
     if(lastKeyTap&&lastKeyTap.dir===d&&t-lastKeyTap.t<=TAP){state.burstKey=k;notice('奔跑',500)}
     lastKeyTap=null;
   }
 }
 keys.add(k);if(e.repeat)return;
 if(['PageUp','PageDown','KeyI','KeyK'].includes(k)){
   endPortrait();state.pitch=cl(state.pitch+(['PageUp','KeyI'].includes(k)?-.067:.067),pitchUp,pitchDown);$('#hint').style.opacity=0
 }
 if(k==='KeyQ')look(-1);if(k==='KeyE')look(1);if(k==='Space'||k==='Escape')look(0);if(k==='KeyF')visit(aimed>=0?aimed:state.near);if(k==='KeyL')lockMouse();if(k==='KeyG')$('#lantern').click();if(k==='KeyV')inspect(state.near);if(k==='KeyC')$('#portrait').click();
 if(k==='KeyH')show('#guide');if(k==='KeyP'){state.low=!state.low;resize();notice(state.low?'轻量画质':'精细画质')}
});addEventListener('keyup',e=>{
 const k=e.code,t=performance.now();
 if(keys.has(k)&&directional.includes(k)&&pressAt.has(k)){
   if(state.burstKey===k){state.burstKey=null;lastKeyTap=null}
   else lastKeyTap=t-pressAt.get(k)<=TAP?{dir:headingKey(k),t}:null;
   pressAt.delete(k)
 }
 keys.delete(k)
});
function endStick(canTap){
 if(stickHeading!==null)lastStickTap=canTap&&!state.burstStick&&performance.now()-stickDown<=TAP?{dir:stickHeading,t:performance.now()}:null;
 stickHeading=null;state.burstStick=false
}
function sampleStick(){
 const amount=Math.hypot(axis.x,axis.y);
 if(amount<.23){endStick(true);return}
 if(amount<.53)return;
 const heading=(Math.round(Math.atan2(axis.y,axis.x)/(PI/4))+8)%8;
 if(stickHeading===null){const now=performance.now();stickHeading=heading;stickDown=now;
   if(lastStickTap&&lastStickTap.dir===heading&&now-lastStickTap.t<=TAP){state.burstStick=true;notice('奔跑',500)}
   lastStickTap=null
 }else if(heading!==stickHeading){stickHeading=heading;stickDown=-Infinity;lastStickTap=null}
}
const joy=$('#joy');function joystick(e){if(e.pointerId!==stickId)return;let b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,r=b.width*.33,k=Math.max(r,Math.hypot(x,y));let a=cl((Math.hypot(x,y)/k-.12)/.88,0,1);axis.x=a*x/Math.max(.01,Math.hypot(x,y));axis.y=-a*y/Math.max(.01,Math.hypot(x,y));$('#stick').style.transform='translate('+axis.x*r+'px,'+(-axis.y*r)+'px)';sampleStick()}
joy.onpointerdown=e=>{e.preventDefault();if(stickId!==null)return;endPortrait();state.travel=null;stickId=e.pointerId;joy.setPointerCapture(stickId);joystick(e)};joy.onpointermove=joystick;
joy.onlostpointercapture=joy.onpointercancel=joy.onpointerup=e=>{if(e.pointerId!==stickId)return;endStick(e.type==='pointerup');stickId=null;axis.x=axis.y=0;$('#stick').style.transform=''};
const heldKey=(l,r)=>+(keys.has(l)||keys.has(r));
function move(dt){
 // Sample foot contacts between rendered frames when the GPU is slow.
 // Input events and the scene clock still advance only once per frame.
 if(dt>1/30){
   const pieces=Math.ceil(dt*30);
   for(let i=0;i<pieces;i++)move(dt/pieces);
   return;
 }
 let s=state,walk=heldKey('KeyW','ArrowUp')-heldKey('KeyS','ArrowDown')+axis.y,strafe=heldKey('KeyD','ArrowRight')-heldKey('KeyA','ArrowLeft')+axis.x;
 if(!s.travel){let y=s.yaw;let w=walk*Math.cos(y)-strafe*Math.sin(y);strafe=walk*Math.sin(y)+strafe*Math.cos(y);walk=w}
 if(s.travel){let a=s.travel.s-s.s,b=s.travel.u-s.u,k=Math.hypot(a,b);if(k<.13)s.travel=null;else{walk=a/Math.max(k,.44);strafe=b/Math.max(k,.44)}}
 const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||s.run||s.burstKey!==null||s.burstStick,rate=(run?3.86:1.87)/Math.max(1,Math.hypot(walk,strafe)),k=damp(dt,13);
 s.v=mix(s.v,walk*rate,k);s.z=mix(s.z,strafe*rate,k);
 let oldS=s.s,oldU=s.u;s.s=cl(s.s+s.v*dt,1.03,end-1.13);s.u=cl(s.u+s.z*dt,-walkHalfWidth,walkHalfWidth);
 const previous=where(oldS,oldU),body=where(s.s,s.u),dx=body.x-previous.x,dz=body.z-previous.z;
 const velocity=Math.hypot(dx,dz)/Math.max(.0005,dt);s.actualSpeed=velocity;
 // Face the actual displacement, including corner geometry and sliding
 // along a wall. Limit turn rate when reversing, keeping the same walk speed.
 if(velocity>.065){
   const change=toAngle(Math.atan2(dx,-dz)-s.angle);
   s.angle+=cl(change*damp(dt,13),-9*dt,9*dt);
 }
 doll.update(dt,velocity,age,body,s.angle);
 if(s.focus<0){let id=0;for(let i=1;i<arts.length;i++)if(Math.abs(arts[i].s-s.s)<Math.abs(arts[id].s-s.s))id=i;approach(id)}
}
function pose(dt){
 let s=state,a=angle(s.s),body=where(s.s,s.u);
 edgeTurn(dt);
 const keyboardPitch=+(keys.has('PageDown')||keys.has('KeyK'))-+(keys.has('PageUp')||keys.has('KeyI'));
 if(keyboardPitch&&s.focus<0&&!s.portrait)s.pitch=cl(s.pitch+keyboardPitch*.81*dt,pitchUp,pitchDown);
 s.drawPitch=mix(s.drawPitch??s.pitch,s.pitch,damp(dt,24));
 const expression=s.portrait?1:0;
 s.portraitMix=mix(s.portraitMix??0,expression,damp(dt,7.7));
 if(s.portrait)s.goal=toAngle(PI+s.angle-a);
 s.yaw=toAngle(s.yaw+toAngle(s.goal-s.yaw)*damp(dt,captured()?22:14));
 let viewA=a+s.yaw,f=fw(viewA),lateral=rt(viewA),dist=camera.aspect<.86?3.48:3.55;
 const close=s.portraitMix, h=s.portraitH??1.8, tan=Math.tan(camera.fov*PI/360);
 dist=mix(dist,Math.max(1.72,h*.68/tan,.63/(tan*camera.aspect)),close);
 const back=-Math.cos(s.yaw),side=-Math.sin(s.yaw);
 if(back<-.04)dist=Math.min(dist,(s.s-.31)/(-back));if(back>.04)dist=Math.min(dist,(end-s.s-.34)/back);
 if(Math.abs(side)>.04)dist=Math.min(dist,(cameraHalfWidth-Math.sign(side)*s.u)/Math.abs(side));
 // Find the camera on the curved path, including the bend behind the traveller.
 if(s.boom===undefined)s.boom=dist;
 s.boom=Math.min(dist,mix(s.boom,dist,damp(dt,10)));dist=s.boom;
 let pos=where(s.s+dist*back,s.u+dist*side);pos.y=mix(1.88+.18*s.drawPitch,h*.68,close);
 let center=body.clone().addScaledVector(f,.8*(1-close));center.y=mix(1.198,h*.51,close);
 if(captured()){
   const shoulder=.32*cl((dist-1)/1.3,0,1);
   center.addScaledVector(lateral,shoulder);center.y+=.33;
 }
 let follow=cl((dist-.7)/.84,0,1);
 if(follow<1){center.y=mix(1.67,center.y,follow);pos.y=mix(1.69,pos.y,follow)}
 // Tilt around the camera's eye instead of dropping it under the carpet.
 // The elevation remains usable when a wall has shortened the camera boom.
 let horizontal=Math.max(.12,Math.hypot(center.x-pos.x,center.z-pos.z));
 let elevation=cl(Math.atan2(center.y-pos.y,horizontal)-s.drawPitch*(1-close),-1.19,1.18);
 center.y=pos.y+horizontal*Math.tan(elevation);
 let focus=s.focus>=0?1:0;if(s.focus>=0)s.last=s.focus;
 s.detail=mix(s.detail,focus,damp(dt,8.2));if(Math.abs(s.detail-focus)<.002)s.detail=focus;
 if(s.detail>0){let art=arts[s.last],k=s.detail*s.detail*(3-2*s.detail),tan=Math.tan(camera.fov*PI/360);
 let gap=Math.max((art.h+.36)/(1.56*tan),(art.w+.42)/(1.8*tan*camera.aspect));gap=Math.min(gap,2*R-.53);
 let p=art.center.clone().addScaledVector(art.normal,gap);p.y-=.14;let target=art.center.clone();target.y-=.14;pos.lerp(p,k);center.lerp(target,k)}
 doll.root.position.copy(body);doll.root.rotation.y=-s.angle;let alpha=cl((dist-.68)/.94,0,1)*cl(1-s.detail*4,0,1);doll.root.visible=alpha>.02;
 for(let m of cloth){const opacity=alpha*(m.userData.baseOpacity??1);if(m.transparent!==(opacity<.999)){m.transparent=opacity<.999;m.needsUpdate=true}m.opacity=opacity}
 lantern.update(dt,age,s.actualSpeed||0,alpha);
 for(let o of [foot,contact]){o.position.x=body.x;o.position.z=body.z;o.visible=doll.root.visible}
 camera.position.copy(pos);camera.lookAt(center);camera.updateMatrixWorld();
 const above=where(s.s+2.85,Math.sin(s.s*.26)*1.28);accent.position.copy(above);accent.position.y=3.17;accent.intensity=(accent.userData.baseIntensity??1.55)+Math.sin(age*2.25)*.035+Math.sin(age*4.3)*.015;
 vellumFill(body,dt);
 for(let i=0;i<bays.length;i++)bays[i].visible=Math.abs((i+.5)*L-s.s)<(s.detail>.985?10:s.low?33:39);
 dust.position.y=.068*Math.sin(age*.4);dust.position.x=.098*Math.sin(age*.23);dust.visible=!s.low;
}
function step(dt){age+=dt;move(dt);pose(dt);renderer.render(scene,camera)}
function tick(){
 requestAnimationFrame(tick);let raw=clock.getDelta();if(!ready()||document.hidden||failed)return;
 if(age>7.5&&!prevHint){prevHint=1;$('#hint').style.opacity=0}
 if(state.detail===1&&state.focus>=0&&age>1.5){if(state.still===state.focus)return;state.still=state.focus}else state.still=-1;
 step(Math.min(.083,raw));aim();if(perfN<50&&age>1.25){frameCost+=raw;perfN++;if(perfN===50&&frameCost>2.65&&!state.low){state.low=true;resize()}}
}
addEventListener('resize',()=>state.still=-1);
view.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});view.addEventListener('webglcontextrestored',()=>{failed=false;state.still=-1;try{step(.001);openGallery()}catch(err){console.error(err);fail()}});
// Count real outcomes from the existing ten card image decodes, without a timer.
bootStage('plates');
const galleryCovers=all('.cards img');let coversChecked=0;
const checkCover=el=>(typeof el.decode==='function'?el.decode().catch(()=>{}):Promise.resolve()).then(()=>{
 const b=$('#boot');if(b.dataset.stage==='plates')$('#press-folio').textContent=(++coversChecked)+' / '+galleryCovers.length+'　海报已检查'
});
Promise.all([document.readyState==='loading'?new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true})):Promise.resolve(),...galleryCovers.map(checkCover)]).then(()=>{
 if(failed)return;bootStage('drawing');step(.001);openGallery();tick()
}).catch(e=>{console.error(e);fail()});
