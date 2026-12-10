const T=THREE,PI=Math.PI,tau=2*PI,V=(...a)=>new T.Vector3(...a),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,f)=>a+(b-a)*f;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.048,56),view=document.getElementById('world');
const renderer=new T.WebGLRenderer({canvas:view,antialias:innerWidth>=970&&devicePixelRatio<1.75,powerPreference:'high-performance',alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;
// A continuous moon-blue haze. At a walking pace the next picture emerges
// as the present light pool falls away; the unlit end of the bend stays dark.
scene.background=new T.Color(0x0c1218);scene.fog=new T.FogExp2(0x0d141b,.091);
const lam=(color,map)=>new T.MeshLambertMaterial({color,map:map||null,side:T.DoubleSide}),base=(color,map,options={})=>new T.MeshBasicMaterial({color,map:map||null,...options});
function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const unit=new T.BoxGeometry(),quad=new T.PlaneGeometry(),sphere=new T.SphereGeometry(1,10,7);
function box(p,m,x,y,z,w,h,d){let o=mesh(p,unit,m,x,y,z);o.scale.set(w,h,d);return o}
function plane(p,m,x,y,z,w,h){let o=mesh(p,quad,m,x,y,z);o.scale.set(w,h,1);return o}
function oval(p,m,x,y,z,a,b=a,c=a){let o=mesh(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o}
function rod(p,m,a,b,r,r2=r,n=8){const d=b.clone().sub(a),pt=a.clone().add(b).multiplyScalar(.5),o=mesh(p,new T.CylinderGeometry(r2,r,d.length(),n),m,...pt.toArray());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function tube(p,m,pts,r,seg=18){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),seg,r,6,false),m)}
function tor(p,m,x,y,z,r,t,n=32){return mesh(p,new T.TorusGeometry(r,t,6,n),m,x,y,z)}
function flat(p,m,a,b,c,d){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a,b,c,d].flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return mesh(p,g,m)}
const gold=new T.MeshPhongMaterial({color:0xa97b48,specular:0xbf9866,shininess:23}),bronze=lam(0x90653d),black=lam(0x251b20),dark=lam(0x412526),trim=lam(0x855033),plaster=lam(0x88968b),walnut=lam(0xd3bdab,oak),wallM=lam(0xd4cabc,paper),panelM=lam(0xdfd1be,paneled),roofM=lam(0xc0b7ac,roofTex),parquet=new T.MeshPhongMaterial({color:0xffffff,map:floorTex,specular:0x5c4e40,shininess:31,side:T.DoubleSide}),carpet=lam(0xd9bdac,runner),fire=base(0xe6c18b),ivory=lam(0xf1cc91),gilt=lam(0xffedce,frameTex),velvet=lam(0x62222e);
const mask=(color,opacity,blend=T.NormalBlending)=>base(color,halo,{transparent:true,depthWrite:false,blending:blend,opacity,side:T.DoubleSide}),warmMask=mask(0xe5c08a,.20,T.AdditiveBlending),shade=mask(0x0f0710,.89),blueMask=mask(0x95acb7,.075,T.AdditiveBlending);
const flameM=new T.SpriteMaterial({map:halo,color:0xedc38b,blending:T.AdditiveBlending,transparent:true,opacity:.225,depthWrite:false});
function glow(p,x,y,z,s){let o=new T.Sprite(flameM);o.scale.set(s,s,1);o.position.set(x,y,z);p.add(o)}
function floorShade(p,x,z,w,d,m=shade){const o=plane(p,m,x,.017,z,w,d);o.rotation.x=-PI/2;return o}
function compress(b){
 b.updateWorldMatrix(true,true);let inv=b.matrixWorld.clone().invert(),dict=new Map;
 b.traverse(o=>{if(!o.isMesh||o.material.transparent||o.material.vertexColors||o.userData.floor||o.userData.art!==undefined)return;let m=o.material;if(!dict.has(m))dict.set(m,[]);dict.get(m).push(o)});
 for(let [m,arr] of dict){if(arr.length<3)continue;let n=0,ni=0;for(let o of arr){n+=o.geometry.attributes.position.count;ni+=o.geometry.index?.count||o.geometry.attributes.position.count}
 let p=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2),ix=new (n>=65536?Uint32Array:Uint16Array)(ni),i=0,j=0;
 // Transform straight into the batched buffers. Repeated ribs, drapery and
 // frames can share primitives without cloning every attribute during startup.
 const xf=new T.Matrix4(),normal3=new T.Matrix3(),v=new T.Vector3();
 for(let o of arr){
   const g=o.geometry,ps=g.attributes.position,ns=g.attributes.normal,k=ps.count;
   xf.multiplyMatrices(inv,o.matrixWorld);normal3.getNormalMatrix(xf);
   for(let j=0;j<k;j++){const dst=(i+j)*3;
     v.fromBufferAttribute(ps,j).applyMatrix4(xf);p[dst]=v.x;p[dst+1]=v.y;p[dst+2]=v.z;
     v.fromBufferAttribute(ns,j).applyNormalMatrix(normal3);norm[dst]=v.x;norm[dst+1]=v.y;norm[dst+2]=v.z;
   }
   if(g.attributes.uv)uv.set(g.attributes.uv.array,i*2);
   if(g.index)for(let value of g.index.array)ix[j++]=i+value;else for(let t=0;t<k;t++)ix[j++]=i+t;
   i+=k;o.removeFromParent()
 }
 let g=new T.BufferGeometry();for(let [k,val,s] of [['position',p,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(k,new T.BufferAttribute(val,s));g.setIndex(new T.BufferAttribute(ix,1));mesh(b,g,m)}
}
const L=4.65,R=2.58,H=4.88,RISE=1.68,angles=[0,0,.19,.49,.81,1.085,1.085,.825,.5,.165,-.17,-.47,-.63,-.63],end=L*angles.length,pts=[V(0,0,0)],num=i=>String(i+1).padStart(2,'0');
const fw=a=>V(Math.sin(a),0,-Math.cos(a)),rt=a=>V(Math.cos(a),0,Math.sin(a));
for(let a of angles)pts.push(pts.at(-1).clone().addScaledVector(fw(a),L));
let turns=pts.map((p,i)=>((angles[i-1]??angles[0])+(angles[i]??angles.at(-1)))/2),normals=turns.map((a,i)=>rt(a).multiplyScalar(1/Math.cos((angles[i]??a)-a)));
function where(s,u=0){let i=cl(Math.floor(s/L),0,angles.length-1),f=cl(s/L-i,0,1);return pts[i].clone().lerp(pts[i+1],f).addScaledVector(normals[i].clone().lerp(normals[i+1],f),u)}
function angle(s){let i=cl(Math.floor(s/L),0,angles.length-1),f=cl(s/L-i,0,1);return mix(turns[i],turns[i+1],f)}
const bays=[],arts=[],surfaces=[],loader=new T.TextureLoader(),craft=createGalleryCraft();
const blueglass=paint(384,768,(c,w,h)=>{
 c.filter="blur(4px)"; c.fillStyle=grad(c,0,0,0,h,['#a5e2ff44','#7cceffda','#a9ddf2ad','#5198c211']);
 c.fill(new Path2D('M18 761V268 Q18 103 192 8 Q366 103 366 268 V761Z'));
 c.globalCompositeOperation='destination-out';
 for(let x of [76,191,304])stroke(c,'M'+x+' 185v620','#100f19',x===191?16:7);
 for(let y of [313,480,645])stroke(c,'M0 '+y+'h384','#100f19',10);
 for(let j=0;j<8;j++){c.save();c.translate(192,171);c.rotate(j*PI/4);c.beginPath();c.ellipse(0,-64,22,49,0,0,tau);ink(c,'black',7);c.restore()}
 c.beginPath();c.arc(192,171,121,0,tau);ink(c,'black',10)
});
const reflection=base(0xb7c5cb,blueglass,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.21,side:T.DoubleSide});
const windows=[0,1,2].map(i=>{let canvas=glassCanvas(i),src=document.createElement("canvas");src.width=canvas.width;src.height=canvas.height;let ctx=src.getContext("2d");ctx.filter="saturate(.73) sepia(.18)";ctx.drawImage(canvas,0,0);let t=new T.CanvasTexture(src);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return base(0xadbab6,t,{alphaTest:.3})});
function windowBay(p,i,w=1.49,h=3.68,y=.57){
 let win=group(p,0,y,.07),r=w*.5;
 plane(win,windows[i%3],0,h/2,.018,w,h);plane(win,blueMask,0,h*.53,.095,w*1.4,h*1.4);
 box(win,walnut,0,-.035,.04,w+.22,.1,.21);box(win,gold,0,.017,.115,w+.19,.016,.07);
 for(let d of [-1,1]){
 let path=[V(d*r,0,.054),V(d*r,h*.36,.054),V(d*r,h*.59,.054),V(d*r*.91,h*.74,.054),V(d*r*.61,h*.887,.054),V(0,h,.054)];tube(win,dark,path,.064);tube(win,gold,path.map(q=>q.clone().add(V(0,0,.063))),.012);
 let sig=path.map(q=>V(q.x*1.105,q.y*1.012,q.z-.026));tube(win,trim,sig,.046);
 tube(win,bronze,sig.map(q=>V(q.x*1.03,q.y*1.006,q.z+.034)),.009);
 box(win,trim,d*(r+.07),.31,.039,.11,.64,.083);box(win,bronze,d*(r+.07),.624,.051,.16,.033,.10);
 for(let k=0;k<3;k++){let a=.54+k*.21,xx=d*r*(.98-.28*k), yy=h*a;oval(win,bronze,xx,yy,.084,.024,.027,.011)}
 }
 craft.curtain(p,i,w,h,y);vellumWindowLight(p,i,w,h,y);
}
function sconce(p,sign=1){let u=group(p,0,2.41,.15);oval(u,bronze,0,-.16,0,.099,.235,.035);tube(u,gold,[V(0,-.14,0),V(0,-.27,.18),V(0,-.2,.26),V(0,0,.23)],.023,10);rod(u,bronze,V(0,-.05,.23),V(0,.03,.23),.067,.112);rod(u,fire,V(0,.03,.23),V(0,.29,.23),.088,.117,6);
 for(let t=0;t<6;t++){let a=t*PI/3;rod(u,gold,V(Math.sin(a)*.09,.03,.23+.09*Math.cos(a)),V(Math.sin(a)*.12,.29,.23+.12*Math.cos(a)),.008)}
 rod(u,bronze,V(0,.29,.23),V(0,.37,.23),.14,.033);oval(u,gold,0,.38,.23,.033);glow(u,0,.16,.25,.91);plane(u,warmMask,0,.11,.04,1.5,2.35)
}
function chandelier(p){
 let g=group(p,0,H+RISE-1.33,0);g.scale.set(.70,.85,.70);rod(g,bronze,V(0,.18,0),V(0,1.60,0),.018);for(let y=.6;y<1.54;y+=.105){tor(g,gold,0,y,0,.054,.011,9).rotation.y=y*14}
 oval(g,bronze,0,.21,0,.158,.225,.158);oval(g,gold,0,-.065,0,.069,.16,.069);
 for(let y of [.08,.31,.48])tor(g,gold,0,y,0,.135,.025).rotation.x=PI/2;
 for(let i=0;i<8;i++){let a=i*PI/4,j=group(g);j.rotation.y=a;tube(j,bronze,[V(.05,.26,0),V(.25,.015,0),V(.52,0,0),V(.68,.13,0),V(.65,.24,0)],.022,10);tube(j,gold,[V(.05,.65,0),V(.33,.32,0),V(.63,.18,0)],.01,9);rod(j,gold,V(.65,.19,0),V(.65,.26,0),.041,.099);
 rod(j,ivory,V(.65,.26,0),V(.65,.42,0),.03);oval(j,fire,.65,.475,0,.031,.066,.031);if(i%2===1)glow(j,.65,.48,0,.75);oval(j,gold,.5,-.09,0,.022,.089,.022)}
 glow(g,0,.42,0,2.3);floorShade(p,0,0,4.08,4.45,mask(0xea9a4f,.14,T.AdditiveBlending))
}
function rib(g,i){
 let q=group(g);q.scale.x=normals[i].length();craft.archBand(q,i);let path=[];for(let j=0;j<=22;j++){let a=PI*j/22;path.push(V(R*Math.cos(a),H+RISE*Math.sin(a),0))}
 tube(q,dark,path,.099,40);tube(q,bronze,path.map(v=>v.clone().add(V(0,-.084,0))),.016,40);
 for(let d of [-1,1]){
 tube(q,trim,path.map(v=>v.clone().add(V(0,0,d*.085))),.037,40);
 let k=group(q,d*R,0,0);k.rotation.y=-d*PI/2;
 box(k,dark,0,H/2,0,.34,H,.32);
 for(let x of [-.13,0,.13]){rod(k,walnut,V(x,.14,.17),V(x,H,.17),.045,.045,8);box(k,bronze,x,H/2,.216,.009,H-.16,.009)}
 for(let [y,w,h,m] of [[.14,.5,.28,dark],[.32,.44,.055,gold],[1.03,.4,.08,trim],[H-.48,.4,.11,trim],[H-.39,.43,.045,bronze],[H-.23,.49,.23,walnut],[H-.084,.57,.075,gold],[H,.59,.1,dark]])box(k,m,0,y,.02,w,h,w*.8);
 craft.order(k,i);if((i+(d>0?1:0))%2===0)sconce(k);floorShade(k,0,.18,1.08,1.22)}
}
function label(i){
 return base(0xd6bf91,paint(512,126,(c,w,h)=>{
  fill(c,0,0,w,h,'#aa8d5e');fill(c,4,4,w-8,h-8,'#393934');c.strokeStyle='#928369';c.strokeRect(9,9,w-18,h-18);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#cbb28a';c.font='15px Georgia';c.fillText('PLATE',67,34);
  c.font='38px Georgia';c.fillText(num(i),67,76);fill(c,120,22,1,82,'#a28d6e');c.fillStyle='#e7d5b6';c.font='bold 38px serif';c.fillText(plates[i].name,309,65);
  for(let x of [17,w-17]){c.fillStyle='#d2b478';c.beginPath();c.arc(x,h/2,2.2,0,tau);c.fill()}
 }))
}
// Original image aspect ratio is retained. Mount elevations vary across the
// route, with two high cabinet prints and three large exhibition plates.
const hangHeights=[2.82,2.75,2.38,3.20,2.62,2.39,2.96,2.43,3.10,2.60],
      hangSills=[1.36,1.14,2.10,1.37,1.17,1.14,1.36,2.10,1.44,1.30];
function exhibit(g,idx,bay,side){
 const h=hangHeights[idx],w=h*.75,y=hangSills[idx]+h*.5;
 const t=loader.load(plates[idx].src,()=>{state.still=-1});t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 plane(g,shade,0,y,.017,w+.98,h+1.3);craft.frame(g,idx,w,h,y);
 // Low fixed picture-light exposure keeps the printed artwork readable even
 // with the hand lantern stowed. Nearby lanterns and cool glass still light its paper.
 const printInk=new T.MeshLambertMaterial({map:t,color:0xede6d4,emissiveMap:t,emissive:0xf7ecd9,emissiveIntensity:.48,side:T.DoubleSide});
 const face=plane(g,printInk,0,y,.152,w,h);face.userData.art=idx;const pick=plane(g,black,0,y-.075,.158,w+.29,h+.446);pick.userData.art=idx;pick.visible=false;surfaces.push(pick);
 // The eye-level brass caption remains within sight below raised frames.
 const captionY=hangSills[idx]>2?1.63:y-h/2-.218;
 plane(g,label(idx),0,captionY,.125,.62,.153);
 const tagPick=plane(g,black,0,captionY,.15,.68,.18);tagPick.visible=false;tagPick.userData.art=idx;surfaces.push(tagPick);
 craft.lamp(g,idx,w,h,y);
 g.updateWorldMatrix(true,true);arts[idx]={idx,s:(bay+.5)*L,side,h,w,center:face.getWorldPosition(V()),normal:V(0,0,1).transformDirection(g.matrixWorld),face}
}
// Each bay shares the original centreline and both continuous side walls.
const plan=[['panel','glass'],[0,'glass'],['glass',1],[2,'panel'],['panel','glass'],['glass',3],[4,'panel'],['panel',5],['glass','panel'],[6,'glass'],['panel',7],[8,'panel'],['glass',9],['panel','glass']];
const fieldBronze=lam(0x887055),panelBead=lam(0x6f6951);
const corniceShadow=base(0x342821,paint(8,192,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);for(let [o,v] of [[0,.64],[.21,.34],[.6,.08],[1,0]])g.addColorStop(o,'rgba(255,255,255,'+v+')');fill(c,0,0,w,h,g)}),{transparent:true,opacity:.66,depthWrite:false});
// Quiet plaster moulding, curved at its corners with a fine gilded slip. No door or alcove.
function wallField(g,w,y,h,m=panelBead){
 const z=.046,r=.135,p=w*.5,top=y+h*.5,bot=y-h*.5;
 box(g,m,0,top,z,w-2*r,.023,.025);box(g,m,0,bot,z,w-2*r,.023,.025);
 for(let d of [-1,1]){
  box(g,m,p*d,y,z,.025,h-2*r,.025);
  for(let u of [-1,1]){
   let b=group(g,d*(p-r),u===1?top-r:bot+r,z);const path=[];
   for(let k=0;k<=8;k++){let a=k/8*PI/2;path.push(V(d*r*Math.cos(a),u*r*Math.sin(a),0))}
   tube(b,m,path,.014,8)
  }
 }
}
function foliate(g,x,y,z,a=1){
 const p=group(g,x,y,z);p.scale.setScalar(a);
 for(let d of [-1,1]){
  let pts=[V(0,-.022,0),V(d*.103,.061,0),V(d*.245,.009,0),V(d*.351,.042,0),V(d*.405,.104,0)];
  tube(p,fieldBronze,pts,.007,13);
  for(let j=0;j<4;j++){let n=oval(p,j%2===1?fieldBronze:panelBead,d*(.101+j*.066),.05+(j===3?.025:0),.004,.018,.044,.008);n.rotation.z=d*(-.95+j*.14)}
 }
 let k=box(p,fieldBronze,0,.015,.012,.064,.064,.013);k.rotation.z=PI/4;
}
function joinery(g,w){
  const n=Math.max(3,Math.round(w/.82));
  // Thin slips project past the painted panels and catch grazing light.
  for(let k=0;k<n;k++){const gap=w/n,x=-w/2+gap*(k+.5),ww=gap*.77;
   for(let side of [-1,1])box(g,trim,x+side*ww*.5,.575,.047,.028,.717,.022);
   for(let y of [.209,.935])box(g,trim,x,y,.047,ww+.018,.024,.022);
  }
  plane(g,corniceShadow,0,H-.37,.025,w,.43);
  const cnt=Math.max(7,Math.round(w/.105));
  for(let j=0;j<cnt;j++)box(g,trim,-w/2+(j+.5)*w/cnt,H-.18,.072,.046,.046,.052)
}
function bay(i){
 const a=angles[i],q=group(scene,...where((i+.5)*L).toArray());q.rotation.y=-a;
 let e1=Math.tan(a-turns[i]),e2=Math.tan(turns[i+1]-a),f=(x,y,b)=>[x,y,b===0?L/2-x*e1:-L/2+x*e2];
 for(let [m,y,r] of [[parquet,0,R+.002],[carpet,.012,.94]]){let z=flat(q,m,f(-r,y,0),f(r,y,0),f(r,y,1),f(-r,y,1));z.userData.floor=true;if(m===parquet)grounds.push(z)}
 const arr=[],uv=[],ix=[];for(let k=0;k<=24;k++){let t=k*PI/24,xx=Math.cos(t)*R,yy=H+RISE*Math.sin(t);arr.push(...f(xx,yy,0),...f(xx,yy,1));uv.push(k/24,0,k/24,1);if(k<24){let j=k*2;ix.push(j,j+1,j+2,j+2,j+1,j+3)}}
 let gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(arr,3));gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gg.setIndex(ix);gg.computeVertexNormals();mesh(q,gg,roofM);
 for(let side of [-1,1]){
 const x=side*R,len=L-x*(e1+e2),g=group(q,x,0,x*(e2-e1)*.5);g.rotation.y=-side*PI/2;
 plane(g,wallM,0,H/2,0,len+.012,H);plane(g,panelM,0,.54,.026,len,1.08);
 for(let [y,h,z,m] of [[.09,.18,.084,dark],[.177,.026,.094,bronze],[1.02,.1,.075,dark],[1.08,.04,.083,bronze],[1.117,.023,.046,trim],[H-.14,.18,.07,dark],[H-.245,.032,.08,gold],[H-.01,.064,.068,trim]])box(g,m,0,y,z/2,len,h,z);
 joinery(g,len);
 let val=plan[i][side<0?0:1];if(typeof val==='number'){
  const lo=1.13,hi=H-.26;
  wallField(g,Math.min(len-.43,hangHeights[val]*.75+.73),(lo+hi)*.5,hi-lo);exhibit(g,val,i,side)
 }else if(val==='glass'){
  windowBay(g,i);
  for(let d of [-1,1]){let x=(len*.25+.45)*d,w=len*.48-1.12;if(w>.32){const k=group(g,x,0,0);wallField(k,w,2.77,2.98)}}
 }else{
  // Three blind fields in the same wall plane let one's eye rest between posters.
  const c=Math.min(1.80,len*.43),ow=(len-c-.62)/2;
  wallField(g,c,2.77,3.02);if(i===0||i===8)craft.mapPanel(g,i,side);else foliate(g,0,2.76,.048,1.45);
  for(let d of [-1,1]){let k=group(g,d*(c/2+.12+ow/2),0,0);wallField(k,ow,2.77,3.02)}
 }
 }
 if(i===3||i===9)chandelier(q);
 let rr=group(q);rr.position.z=L/2;rr.rotation.y=a-turns[i];rib(rr,i);compress(q);bays.push(q)
}
const grounds=[],blockers=[];for(let i=0;i<angles.length;i++)bay(i);
for(let j of [0,angles.length]){const p=group(scene,...pts[j].toArray());p.rotation.y=-turns[j]+(j===0?PI:0);box(p,wallM,0,(H+RISE)/2,-.095,R*2+.08,H+RISE+.04,.19);box(p,walnut,0,.49,.016,R*2+.05,.98,.05);windowBay(p,1,1.79,4.76,.58);for(let d of [-1,1]){let k=group(p,d*1.87,0,.06);sconce(k);wallField(k,.70,2.77,3.03)}compress(p)}
const ambient=new T.HemisphereLight(0xb5c9d5,0x554c4b,.32);scene.add(ambient);
const key=new T.DirectionalLight(0xe4c5a0,.245);key.position.set(-6,8,4);scene.add(key);
const moon=new T.DirectionalLight(0x9bb9d1,.335);moon.position.set(4,3,-7);scene.add(moon);
const accent=new T.PointLight(0xd9b682,.39,4.65,1.85),rim=new T.PointLight(0xa6c2d4,1.08,5.05,1.85);accent.userData.baseIntensity=.39;scene.add(accent,rim);
let dustG=new T.BufferGeometry(),dustA=[];for(let i=0;i<1100;i++){let p=where(rand()*end,(rand()-.5)*5.8);dustA.push(p.x,.25+rand()*4.38,p.z)}dustG.setAttribute('position',new T.Float32BufferAttribute(dustA,3));const dust=new T.Points(dustG,new T.PointsMaterial({color:0xf5d39e,size:.018,map:halo,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust);
const doll=createActor();scene.add(doll.root);const cloth=new Set();doll.root.traverse(o=>{if(o.isMesh)cloth.add(o.material)});const foot=floorShade(scene,0,0,1.03,.68),contact=floorShade(scene,0,0,.61,.38);contact.position.y=.019;
