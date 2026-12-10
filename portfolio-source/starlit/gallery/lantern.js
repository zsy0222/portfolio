// A brass-and-mica travelling lamp. The bail follows the palm while gravity
// keeps the glazed body vertical as the wrist rotates.
function makeTravellingLamp(actor){
 const grip=actor.root.getObjectByName('lanternGrip'),carrier=group(scene),g=group(carrier);
 const copper=new T.MeshPhongMaterial({color:0x6e5534,specular:0xbfa36d,shininess:36}),
       goldLeaf=new T.MeshPhongMaterial({color:0xb79859,specular:0xd7c28e,shininess:50}),
       patina=new T.MeshPhongMaterial({color:0x382d2a,specular:0x977145,shininess:36}),
       clear=new T.MeshPhongMaterial({color:0xddbc81,emissive:0xb69046,emissiveIntensity:.09,specular:0xe2d2a2,shininess:65,opacity:.115,transparent:true,depthWrite:false,side:T.DoubleSide}),
       eye=new T.MeshBasicMaterial({color:0x312427}), wickM=base(0x37231b),flameM=base(0xe4b859),heartM=base(0xffdf91);
 const center=V(),prev=V(),vel=V(),wanted=V(),tmp=V(),anchor=V();
 let on=true,reset=true,sx=0,sz=0,handYaw=0,stepPhase=0,stepBlend=0;
 const ring=(y,r,t,m,n=24)=>{let o=tor(g,m,0,y,0,r,t,n);o.rotation.x=PI/2;return o};
 const cyl=(lo,hi,r0,r1,m,n=8)=>rod(g,m,V(0,lo,0),V(0,hi,0),r0,r1,n);
 // A forged oval carrying loop, hinged at the crown.
 const bail=[];for(let j=0;j<=18;j++){let a=j*PI/18;bail.push(V(-Math.cos(a)*.079,-.108+Math.sin(a)*.111,0))}
 tube(g,patina,bail,.006,24);
 tube(g,goldLeaf,bail.map(v=>v.clone().add(V(0,0,.004))),.0021,24);
 for(let side of [-1,1]){
    rod(g,copper,V(side*.079,-.109,0),V(side*.063,-.153,0),.007);
    oval(g,goldLeaf,side*.072,-.13,0,.013,.014,.012);
 }
 cyl(-.159,-.103,.070,.024,patina,8);cyl(-.111,-.097,.03,.012,goldLeaf,8);
 cyl(-.186,-.154,.109,.062,copper,8);cyl(-.188,-.181,.113,.111,goldLeaf,8);
 cyl(-.369,-.187,.081,.099,clear,8);
 cyl(-.399,-.37,.096,.087,copper,8);cyl(-.405,-.398,.080,.10,goldLeaf,8);
 cyl(-.416,-.403,.055,.079,patina,8);cyl(-.426,-.412,.016,.046,copper,8);
 ring(-.374,.088,.004,goldLeaf,8);ring(-.179,.097,.0035,goldLeaf,8);
 for(let i=0;i<8;i++){
    let a=i*PI/4,s=Math.sin(a),c=Math.cos(a);
    rod(g,patina,V(s*.082,-.37,c*.082),V(s*.101,-.188,c*.101),.006,.0055,6);
    rod(g,goldLeaf,V(s*.087,-.37,c*.087),V(s*.105,-.188,c*.105),.0018,.0024,5);
    // Tiny vents around the octagonal smoke hood and the lower pierced band.
    const aa=a+PI/8,u=Math.sin(aa),v=Math.cos(aa);
    oval(g,eye,.075*u,-.166,.075*v,.006,.008,.006);
    oval(g,goldLeaf,.09*u,-.384,.09*v,.004,.004,.004);
 }
 cyl(-.37,-.356,.067,.049,patina,16);cyl(-.357,-.322,.025,.014,goldLeaf,12);
 cyl(-.324,-.31,.009,.0075,wickM,8);
 const fireGroup=group(carrier,0,-.314,0);
 const outer=oval(fireGroup,flameM,0,.026,0,.021,.041,.021);
 oval(fireGroup,heartM,.002,.012,.003,.016,.022,.014);
 compress(g);
 const shine=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xf0cb80,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.30}));
 carrier.add(shine);shine.position.y=-.287;shine.scale.set(.46,.46,1);
 // A lamp-sized wick, not a fill for the whole hall. The filament's gold
 // reaches the hem and the nearest moulding; the next bay stays outside its throw.
 const wickPower=4.72;
 const light=new T.PointLight(0xf6d596,0,5.48,1.54);scene.add(light);
 const walls=makeWickWallLighting(scene,light);
 // The lower cage breaks the pool into a ring of eight soft spokes.
 const texture=paint(256,256,(c,w,h)=>{
   let fade=c.createRadialGradient(128,128,2,128,128,126);
   for(const [f,k] of [[0,.63],[.15,.59],[.29,.38],[.54,.13],[.79,.025],[1,0]])fade.addColorStop(f,'rgba(244,223,164,'+k+')');
   c.fillStyle=fade;c.fillRect(0,0,w,h);c.save();c.translate(128,128);
   c.globalCompositeOperation='destination-out';c.strokeStyle='rgba(0,0,0,.36)';c.lineWidth=5;c.filter='blur(2.4px)';
   for(let q=0;q<8;q++){c.rotate(PI/4);c.beginPath();c.moveTo(0,-13);c.lineTo(0,-109);c.stroke()}
   c.restore()
 });
 const poolM=new T.MeshBasicMaterial({color:0xe6c581,map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.15,polygonOffset:true,polygonOffsetFactor:-1});
 const pool=plane(scene,poolM,0,.029,0,2.08,2.08);pool.rotation.x=-PI/2;
 // Project the actual toe, calf and knee of each animated leg from the wick
 // onto the carpet. The two soft silhouettes share the previous shadow's one
 // draw call, so a moving point light needs no six-face shadow-map pass.
 const legBones=[];
 actor.root.traverse(b=>{
   if(!b.isGroup)return;
   const shin=b.children.find(c=>c.isGroup && Math.abs(c.position.y+.338)<.002);
   const toe=shin?.children.find(c=>c.isGroup && Math.abs(c.position.y+.338)<.002);
   if(toe)legBones.push({shin,toe});
 });
 const landmarks=Array.from({length:6},()=>new T.Vector2()),groundCenter=new T.Vector2();
 const shadowM=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{joints:{value:landmarks},anchorPt:{value:groundCenter},strength:{value:.6},ink:{value:new T.Color(0x111016)}},
   vertexShader:`varying vec2 at;void main(){vec4 pos=modelMatrix*vec4(position,1.);at=pos.xz;gl_Position=projectionMatrix*viewMatrix*pos;}`,
   fragmentShader:`varying vec2 at;uniform vec2 joints[6];uniform vec2 anchorPt;uniform float strength;uniform vec3 ink;
   float occlusion(vec2 a,vec2 b,float ra,float rb){vec2 d=b-a;float t=clamp(dot(at-a,d)/max(dot(d,d),.0002),0.,1.);
     vec2 c=a+t*d;float len=length(c-anchorPt);float r=mix(ra,rb,t);float pen=.025+.135*min(len,2.);
     return 1.-smoothstep(max(.004,r-pen),r+pen,length(at-c));}
   void main(){float a=max(occlusion(joints[0],joints[1],.073,.12),occlusion(joints[1],joints[2],.12,.23));
     float b=max(occlusion(joints[3],joints[4],.073,.12),occlusion(joints[4],joints[5],.12,.23));
     float softness=exp(-.63*length(at-anchorPt));float alpha=max(a,b)*softness*strength;
     if(alpha<.006)discard;gl_FragColor=vec4(ink,alpha);
     #include <colorspace_fragment>
   }`});
 const footShadow=plane(scene,shadowM,0,.033,0,4.9,4.9);footShadow.rotation.x=-PI/2;footShadow.renderOrder=2;
 function castLandmark(bone,lx,ly,lz,index){
   tmp.set(lx,ly,lz);bone.localToWorld(tmp);
   const t=Math.max(1,(center.y-.033)/Math.max(.08,center.y-tmp.y));
   let x=center.x+(tmp.x-center.x)*t-groundCenter.x,z=center.z+(tmp.z-center.z)*t-groundCenter.y;
   const scale=Math.min(1,2.13/Math.max(.001,Math.hypot(x,z)));
   landmarks[index].set(groundCenter.x+x*scale,groundCenter.y+z*scale);
 }
 const set=v=>{on=!!v;reset=true;actor.setLantern?.(on);carrier.visible=pool.visible=footShadow.visible=on;light.intensity=on?wickPower:0};
 set(true);
 return {light,pool,walls,root:carrier,set,update(dt,time,speed,alpha){
   if(!on)return;
   if(grip)grip.getWorldPosition(anchor);else{anchor.set(.41,1.00,-.11);actor.root.localToWorld(anchor)}
   if(reset||dt<=0||prev.distanceToSquared(anchor)>1.1){prev.copy(anchor);vel.set(0,0,0);sx=sz=0;handYaw=actor.root.rotation.y;reset=false}
   wanted.copy(anchor).sub(prev).divideScalar(Math.max(.002,dt));prev.copy(anchor);
   const t=1-Math.exp(-8*dt);vel.lerp(wanted,t);
   const yaw=actor.root.rotation.y,si=Math.sin(yaw),co=Math.cos(yaw);
   const x=vel.x*co-vel.z*si,z=vel.z*co+vel.x*si;
   // Integrate the photographer's continuously blended walk/run cadence.
   // The measured hand velocity drives most of the tilt; this short residual
   // swing follows each step without resetting when the pace changes.
   const gait=cl((speed-1.76)/1.90,0,1);
   stepBlend+=(gait*gait*(3-2*gait)-stepBlend)*(1-Math.exp(-7.6*dt));
   if(speed>.13)stepPhase=(stepPhase+dt*PI/(.305-.081*stepBlend))%(2*PI);
   const stride=Math.min(1.25,speed/2.4);
   sx+=(-cl(z*.093,-.23,.23)+.034*stride*Math.cos(stepPhase)-sx)*t;
   sz+=(cl(x*.12,-.18,.18)+.027*stride*Math.sin(stepPhase)-sz)*t;
   handYaw+=Math.atan2(Math.sin(yaw-handYaw),Math.cos(yaw-handYaw))*(1-Math.exp(-11*dt));
   carrier.position.copy(anchor);carrier.rotation.set(sx,handYaw+PI*.18,sz,'YXZ');
   const flame=.035*Math.sin(time*6)+.022*Math.sin(time*11.34+1.3)+.018*Math.sin(time*2.51);
   outer.rotation.z=flame*.77-sz*.21;fireGroup.scale.y=1+flame;
   shine.material.opacity=.285+flame*.22;shine.scale.setScalar(.46+flame*.24);
   carrier.visible=alpha>.08;carrier.updateWorldMatrix(true,false);
   center.set(0,-.279,0).applyMatrix4(carrier.matrixWorld);
   light.position.copy(center);if(state.detail<.998)walls.update(center);light.intensity=wickPower*(1+flame*.33)*(1-state.detail);
   const extent=1.42+Math.min(1.55,Math.max(0,center.y))*.92;
   pool.visible=state.detail<.98;pool.position.set(center.x,.029,center.z);pool.rotation.z=-handYaw;pool.scale.set(extent,extent,1);poolM.opacity=.142*(1+flame*.25)*(1-state.detail);
   groundCenter.set(actor.root.position.x,actor.root.position.z);footShadow.position.x=groundCenter.x;footShadow.position.z=groundCenter.y;
   footShadow.visible=alpha>.045&&legBones.length===2;
   if(footShadow.visible){
     for(let i=0;i<2;i++){
       const {shin,toe}=legBones[i];castLandmark(toe,0,-.043,-.067,i*3);
       castLandmark(shin,0,-.21,0,i*3+1);castLandmark(shin,0,-.018,0,i*3+2);
     }
     shadowM.uniforms.strength.value=.60*alpha*(1-state.detail)*(1+.17*flame);
   }
 }};
}
