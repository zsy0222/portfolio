// The free cursor casts from its own position. In captured mode the reticle
// casts from the centre and all deltas are relative, even past the screen edge.
let edgeResumeAt=0;
document.addEventListener("close",()=>{edgeResumeAt=performance.now()+200;resetMouse()},true);
let mousePos=null,aimed=-1,aimTick=-1;
const captured=()=>document.pointerLockElement===view;
// A rate independent of mouse deltas continues even when the cursor is still.
// Keep this separate from the smoothed target so no queued turn builds up.
let edgeRate=0,edgeTarget=0,returnSide=0,lastFree=-1,mouseAway=false,realMouse=true;
function stopEdge(){
 if(edgeRate||edgeTarget)state.goal=state.yaw;
 edgeRate=edgeTarget=returnSide=0;lastFree=-1;
}
function resetMouse(){stopEdge();mousePos=null;aimed=-1;view.classList.remove('onArt');$('#reticle').classList.remove('acquired');$('#aimName').hidden=true}
function unsnap(){for(let id of ['#leftLook','#rightLook'])$(id).classList.remove('active')}
async function lockMouse(){
 if(!ready()||state.focus>=0)return;
 if(captured()){document.exitPointerLock();return}
 try{view.focus({preventScroll:true});await view.requestPointerLock()}catch{notice('此窗口未开启锁鼠，仍可直接移动鼠标转向')}
}
if(!view.requestPointerLock)$('#lock').hidden=true;
$('#lock').onclick=lockMouse;
document.addEventListener('pointerlockchange',()=>{
 let on=captured();endPortrait();resetMouse();unsnap();stopAll();
 $('#reticle').hidden=!on;view.classList.toggle('locked',on);$('#lock').setAttribute('aria-pressed',String(on));
 if(on){notice('移动鼠标上下左右环视，点击准星处的海报进入 · Esc 释放',2200)}
 else{state.goal=state.yaw}
});
addEventListener('blur',()=>{mouseAway=true;resetMouse()});
addEventListener('focus',()=>{mouseAway=false;resetMouse()});
addEventListener('resize',resetMouse);
document.addEventListener('visibilitychange',resetMouse);
function inputType(e){
 realMouse=e.pointerType==='mouse';
 if(!realMouse&&!captured()&&mousePos)resetMouse()
}
document.addEventListener('pointerdown',inputType,true);
document.addEventListener('pointermove',inputType,true);
function edgeTurn(dt){
 if(!edgeTarget&&!edgeRate)return;
 if(mouseAway||document.hidden||!ready()||state.focus>=0||held||stickId!==null||captured()||!mousePos){stopEdge();return}
 // Exponential response, integrated analytically for equal travel at 30/60/120 Hz.
 const tau=edgeTarget?.105:.061, diff=edgeRate-edgeTarget, t=damp(dt,1/tau);
 const turn=edgeTarget*dt+diff*tau*t;
 edgeRate-=diff*t;
 if(!edgeTarget&&Math.abs(edgeRate)<.001)edgeRate=0;
 state.yaw=toAngle(state.yaw+turn);state.goal=toAngle(state.goal+turn)
}
// Reserve the middle of the left/right edge for continuous rotation. At the
// top and bottom the cursor can still look up/down and click a hanging print.
function edgeBand(y){
 const h=Math.max(1,innerHeight);
 return y>h*.20&&y<h*.80
}
function insideView(x,y){return x>=0&&x<innerWidth&&y>=0&&y<innerHeight}
function cast(x,y){
 ptr.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ptr,camera)
}
function artRay(x,y){
 cast(x,y);
 const hits=ray.intersectObjects(surfaces,false);
 for(const h of hits){
  const id=h.object.userData.art,art=arts[id];
  if(!art.face.parent.parent.visible||h.distance>30||Math.abs(art.s-state.s)>26)continue;
  // Check architectural occlusion only for rays which really reached a print.
  const before=ray.far;ray.far=Math.max(0,h.distance-.06);
  const obstructed=ray.intersectObjects(bays.filter(b=>b.visible),true).some(v=>v.object.isMesh&&v.object.visible&&!v.object.material.transparent&&v.object.userData.art!==id);
  ray.far=before;if(!obstructed)return id;break
 }
 return -1
}
function aim(force=false){
 if(!ready()||state.focus>=0||!captured()&&!mousePos)return;
 if(!force&&age-aimTick<.068)return;aimTick=age;
 const id=captured()?artRay(innerWidth/2,innerHeight/2):artRay(mousePos.x,mousePos.y);
 if(id===aimed)return;aimed=id;view.classList.toggle('onArt',id>=0);
 $('#reticle').classList.toggle('acquired',id>=0);$('#aimName').hidden=!captured()||id<0;
 if(id>=0)$('#aimName').textContent='进入 · '+plates[id].name;
}
function enterAt(x,y){
 const picked=artRay(x,y);
 if(picked>=0){visit(picked);return}
 let f=ray.intersectObjects(grounds,false)[0];if(!f||f.distance>15||captured())return;
 let block=ray.intersectObjects(blockers,true)[0];if(block&&block.distance<f.distance)return;
 let v=f.point,best=Infinity;
 for(let k=0;k<angles.length;k++){let a=angles[k],dd=v.clone().sub(pts[k]),s=k*L+cl(dd.dot(fw(a)),0,L),u=cl(dd.dot(rt(a)),-clickHalfWidth,clickHalfWidth),d=where(s,u).distanceTo(v);if(d<best){state.travel={s:cl(s,1.1,end-1.15),u};best=d}}
}
function mouseLook(e){
 if(!ready()||state.focus>=0||document.hidden||mouseAway||held||stickId!==null)return;
 const lock=captured(),x=e.clientX,y=e.clientY;
 if(!lock){
  if(!realMouse||e.sourceCapabilities?.firesTouchEvents||e.target!==view||!insideView(x,y)||e.buttons){
   if(mousePos)resetMouse();return
  }
  // Layout changes after closing a dialog can emit a zero-motion mousemove.
  if(!mousePos&&e.movementX===0&&e.movementY===0&&performance.now()<edgeResumeAt)return;
 }
 let dx=lock?e.movementX:(mousePos?x-mousePos.x:0),dy=lock?e.movementY:(mousePos?y-mousePos.y:0);
 if(!lock){
  const u=x/Math.max(1,innerWidth)-.5;
  const strength=edgeBand(y)?cl((Math.abs(u)-.37)/.13,0,1):0;
  // Clutch while travelling back to centre: do not undo an edge turn.
  // A pause inside the middle area returns ordinary fine control.
  if(returnSide&&!edgeTarget&&age-lastFree>.16)returnSide=0;
  if(returnSide*dx<0)dx=0;
  if(u*returnSide<=0)returnSide=0;
  if(strength>0)returnSide=Math.sign(u);
  edgeTarget=Math.sign(u)*1.66*strength*strength*(3-2*strength);
  lastFree=age;
 }
 mousePos={x,y};
 if(!dx&&!dy&&!edgeTarget)return;endPortrait();unsnap();$('#hint').style.opacity=0;
 // Slow only small manual corrections over a picture, never the continuous turn.
 let gain=lock?.00265:2.85/Math.max(770,innerWidth);
 let tilt=lock?.0024:2.15/Math.max(395,innerHeight);
 if(!lock&&aimed>=0&&Math.abs(dx)<25)gain*=.32;
 if(!lock&&aimed>=0&&Math.abs(dy)<18)tilt*=.45;
 state.goal=toAngle(state.goal+dx*gain);state.pitch=cl(state.pitch+dy*tilt,pitchUp,pitchDown);
}
document.addEventListener('mousemove',mouseLook);
view.onpointerleave=()=>{if(!captured()&&!held)resetMouse()};
view.onpointerdown=e=>{
 if(e.button!==0||held||state.focus>=0||!ready())return;
 if(captured())return;
 stopEdge();view.setPointerCapture(e.pointerId);held={x:e.clientX,y:e.clientY,p:state.pitch,g:state.goal,id:e.pointerId,m:false,art:artRay(e.clientX,e.clientY)};
};
view.onpointermove=e=>{
 if(!held||held.id!==e.pointerId)return;
 const dx=e.clientX-held.x,dy=e.clientY-held.y;
 if(Math.hypot(dx,dy)>(e.pointerType==='touch'?10:6))held.m=true;
 if(held.m){endPortrait();state.goal=held.g+dx*(e.pointerType==='mouse'?2.85:-4.6)/Math.max(480,innerWidth);state.pitch=cl(held.p+dy*2.05/Math.max(310,innerHeight),pitchUp,pitchDown);unsnap()}
};
view.onpointerup=e=>{
 if(held?.id!==e.pointerId||captured())return;
 let hit=held;held=null;mousePos=e.pointerType==='mouse'?{x:e.clientX,y:e.clientY}:null;
 if(!hit.m&&Math.hypot(e.clientX-hit.x,e.clientY-hit.y)<10){if(hit.art>=0)visit(hit.art);else enterAt(e.clientX,e.clientY)}
};
document.addEventListener('mousedown',e=>{if(captured()&&e.button===0&&ready()&&state.focus<0)enterAt(innerWidth/2,innerHeight/2)});
view.onpointercancel=view.onlostpointercapture=e=>{if(e.pointerId===held?.id){held=null;resetMouse()}};
view.ondblclick=()=>{if(ready()&&state.focus<0&&!captured())look(0)};
