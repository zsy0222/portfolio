/* The travelling photographer. Local forward -Z. Hand-shaped, rigid-joint
   puppet. Build one vertex-coloured mesh per articulated part at startup. */
function createActor(){
 const T=THREE, root=new T.Group(), groups=[], pi=Math.PI,D=2*pi,sin=Math.sin,cos=Math.cos;
 root.name='The travelling photographer';
 function joint(parent,x=0,y=0,z=0){
   const a=new T.Group();a.position.set(x,y,z);parent.add(a);groups.push({a,p:[],n:[],c:[]});a.userData.slot=groups.length-1;return a;
 }
 const pigment=new Map(),sphere=new T.SphereGeometry(1,16,12),cube=new T.BoxGeometry(1,1,1);
 function draw(g,shape,paint,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
   let q=groups[g.userData.slot],M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)),N=new T.Matrix3().getNormalMatrix(M);
   if(!pigment.has(paint))pigment.set(paint,new T.Color(paint));
   const rgb=pigment.get(paint),v=new T.Vector3(),idx=shape.index,p=shape.attributes.position,n=shape.attributes.normal;
   for(let k=0;k<(idx?idx.count:p.count);k++){
     const i=idx?idx.getX(k):k;
     v.fromBufferAttribute(p,i).applyMatrix4(M);q.p.push(v.x,v.y,v.z);
     v.fromBufferAttribute(n,i).applyMatrix3(N);q.n.push(v.x,v.y,v.z);
     q.c.push(rgb.r,rgb.g,rgb.b);
   }
 }
 function egg(g,c,x,y,z,a,b,d,...r){draw(g,sphere,c,x,y,z,a,b,d,...r)}
 function box(g,c,x,y,z,a,b,d,...r){draw(g,cube,c,x,y,z,a,b,d,...r)}
 function cord(g,c,r,pts,steps,closed=false){
   const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed,'catmullrom',.38);
   draw(g,new T.TubeGeometry(path,steps||Math.max(3,(pts.length-1)*3),r,5,closed),c);
 }
 // Sections are [height, radius x, radius z, optional centre x, centre z].
 function shape(g,c,sections,N=20,flute=0){
   const p=[],I=[];
   for(let k=0;k<sections.length;k++){
     let [y,w,d,x=0,z=0]=sections[k];
     for(let i=0;i<N;i++){
       const t=i*D/N,f=1+flute*cos(6*t+.38*k);
       p.push(x+w*sin(t)*f,y,z+d*cos(t)*f);
       if(k){const a=(k-1)*N+i,b=(k-1)*N+(i+1)%N;I.push(a,b,a+N,b,b+N,a+N)}
     }
   }
   for(let k=1;k<N-1;k++){let a=(sections.length-1)*N;I.push(0,k+1,k,a,a+k,a+k+1)}
   let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(I);geom.computeVertexNormals();draw(g,geom,c);
 }
 const C={fabric:0x385657,high:0x55716b,ink:0x1c3036,shadow:0x23212b,brass:0xc59854,gold:0xf6d18a,shoe:0x3a2624,sole:0x211d20,skin:0xd8b292,fur:0x473134,leather:0x794431,strap:0x4c2d25,scarf:0x9b3731,linen:0xead1a1,hair:0x30242a};
 const hips=joint(root,0,.71,0),torso=joint(hips),head=joint(torso,0,.487,0),arms=[],legs=[],tails=[];
 shape(hips,C.shadow,[[-.06,.099,.08],[.02,.125,.091],[.115,.09,.072]]);
 shape(torso,C.fabric,[[-.037,.142,.109],[.034,.136,.105],[.13,.103,.083],[.242,.112,.091],[.352,.143,.108],[.395,.151,.093],[.443,.077,.063]],24,.019);
 // Front welt, panels and stitched double row.
 for(let s of [-1,1]){
   cord(torso,C.ink,.006,[[s*.087,.414,-.058],[s*.052,.313,-.101],[s*.015,.231,-.095],[s*.011,.09,-.093],[s*.019,.004,-.11]]);
   cord(torso,C.high,.0034,[[s*.105,.365,.064],[s*.056,.27,.082],[s*.036,.16,.084],[s*.036,.05,.098]]);
   for(let k=0;k<4;k++)egg(torso,C.brass,s*.032,.112+.058*k,-.091-k*.002,.0075,.0075,.005);
 }
 shape(torso,C.strap,[[.054,.135,.105],[.105,.115,.098]]);
 box(torso,C.brass,0,.08,-.107,.057,.041,.008);box(torso,C.shoe,0,.08,-.114,.044,.026,.006);
 shape(torso,C.skin,[[.405,.052,.047],[.54,.055,.047]]);
 // High turned collar, knitted neckerchief and free tail.
 shape(torso,C.ink,[[.371,.124,.092],[.404,.138,.102],[.432,.113,.098],[.512,.121,.1]]);
 egg(torso,C.scarf,0,.466,0,.14,.059,.12,0,0,.085);
 egg(torso,0xb44b38,0,.497,-.004,.13,.034,.11,0,0,-.098);
 egg(torso,0x9e3931,-.081,.471,.089,.048,.046,.041);
 const scarf=joint(torso,-.089,.461,.104);
 shape(scarf,C.scarf,[[-.244,.026,.008,-.05,.114],[-.214,.034,.009,-.048,.096],[-.128,.038,.012,-.037,.047],[-.057,.043,.013,-.022,.012],[.008,.025,.012]],12);
 for(let k=0;k<2;k++)cord(scarf,C.brass,.0032,[[-.078,-.218+k*.016,.111-k*.01],[-.051,-.226+k*.016,.115-k*.01],[-.023,-.219+k*.016,.11-k*.01]]);
 // Satchel strap over right shoulder, operator's chest and back.
 for(let s of [-1,1]){
   let line=[[.126,.39,s*.045],[.105,.351,s*.084],[.049,.281,s*.098],[-.006,.208,s*.101],[-.072,.133,s*.083],[-.12,.069,s*.063]];
   cord(torso,C.strap,.017,line,22);cord(torso,0xad7750,.0024,line.map(([x,y,z])=>[x+.006,y+.002,z+s*.016]),22);
 }
 box(torso,C.brass,.075,.314,.112,.036,.042,.009,0,0,-.64);box(torso,C.strap,.075,.314,.118,.021,.032,.004,0,0,-.64);
 // Box camera with brass corner plates and lens carried on the back hip.
 const camera=joint(torso,-.063,.089,.128);camera.rotation.z=.13;
 box(camera,C.shoe,0,0,0,.198,.135,.084);
 box(camera,C.leather,0,.014,.038,.189,.098,.019);
 box(camera,0x342826,0,.074,.002,.2,.019,.082);
 for(let s of [-1,1]){
   box(camera,C.brass,s*.09,0,.048,.008,.119,.006);
   box(camera,C.strap,s*.067,0,.052,.021,.132,.007);
   for(let t of [-1,1])box(camera,C.brass,s*.08,t*.06,.049,.036,.009,.009);
   box(camera,C.brass,s*.066,.019,.058,.027,.027,.008);
   box(camera,C.strap,s*.066,.019,.063,.017,.016,.005);
   for(let k=0;k<7;k++)box(camera,0xc3945e,s*.046,.05-.015*k,.05,.004,.006,.002);
 }
 egg(camera,C.shadow,0,0,.054,.049,.049,.025);
 egg(camera,C.brass,0,0,.067,.041,.041,.02);
 egg(camera,0x1e2529,0,0,.078,.033,.033,.017);
 egg(camera,0x496566,0,0,.086,.021,.021,.012);
 egg(camera,0xead9af,.008,.008,.097,.005,.005,.003);
 box(camera,C.brass,.049,.091,0,.023,.018,.025);
 // Split tails with pleated hems. Each half swings separately.
 for(const s of [-1,1]){
   const flap=joint(hips,0,.059,0);tails.push({s,flap});
   shape(flap,C.fabric,[[-.277,.07,.012,s*.1,.16],[-.242,.091,.045,s*.096,.126],[-.165,.09,.078,s*.088,.084],[-.072,.079,.098,s*.073,.04],[.005,.067,.095,s*.064,.011]],16,.023);
   cord(flap,C.brass,.0035,[[s*.026,-.266,.172],[s*.094,-.262,.178],[s*.154,-.259,.163],[s*.181,-.232,.119],[s*.164,-.157,.05]]);
   cord(flap,C.high,.003,[[s*.024,-.242,.158],[s*.043,-.189,.157],[s*.039,-.131,.146],[s*.038,-.069,.129]]);
   for(let k=0;k<6;k++){
     let x=.049+k*.018;
     cord(flap,C.brass,.0018,[[s*x,-.249,.17],[s*(x+.008),-.249,.17]],2);
   }
   let arm=joint(torso,s*.144,.372,0),elbow=joint(arm,0,-.218,0);arms.push({s,arm,elbow});
   shape(arm,C.fabric,[[-.235,.038,.039],[-.189,.046,.045],[-.103,.049,.047],[-.026,.052,.061],[.013,.053,.058],[.043,.038,.04],[.052,.016,.022]],16,.022);
   egg(arm,C.high,s*.009,.017,0,.056,.036,.063);
   egg(arm,C.brass,s*.062,.013,0,.008,.012,.012);
   cord(arm,C.high,.003,[[s*.046,-.035,.023],[s*.043,-.126,.017],[s*.039,-.207,.012]]);
   shape(elbow,C.fabric,[[-.185,.042,.043],[-.135,.04,.04],[-.088,.043,.045],[-.013,.047,.045],[.018,.036,.038]],16,.018);
   shape(elbow,C.ink,[[-.204,.048,.045],[-.142,.045,.044]]);
   shape(elbow,C.brass,[[-.181,.048,.046],[-.175,.048,.046]]);
   egg(elbow,C.shoe,0,-.239,-.006,.035,.057,.036);
   egg(elbow,C.leather,-s*.022,-.229,-.033,.017,.034,.017,-.26);
   // Use the existing gloved palm. This anchor adds no geometry to the original model.
   if(s===1){
     const grip=new T.Object3D();grip.name='lanternGrip';
     grip.position.set(-.008,-.256,-.024);elbow.add(grip);
   }
   for(let i=0;i<3;i++)cord(elbow,0x553529,.0018,[[s*.029,-.24-i*.011,-.025],[s*.035,-.246-i*.011,0],[s*.023,-.247-i*.011,.017]],4);
   const thigh=joint(hips,s*.068,0,0),shin=joint(thigh,0,-.338,0),boot=joint(shin,0,-.338,0);legs.push({s,thigh,shin,boot});
   shape(thigh,0x343540,[[-.354,.039,.041],[-.309,.045,.048],[-.249,.043,.052],[-.124,.06,.071],[-.048,.063,.067],[.028,.057,.06]],16,.018);
   shape(shin,0x464550,[[-.30,.036,.036],[-.116,.046,.045],[-.045,.038,.039],[0,.043,.044],[.024,.033,.033]],16);
   shape(shin,C.shoe,[[-.355,.044,.045],[-.313,.043,.043],[-.24,.042,.044],[-.152,.052,.056],[-.12,.051,.055]],16,.015);
   for(const y of [-.145,-.251,-.313]){
     const r=y<-.21?.047:.056;
     shape(shin,0x633d30,[[y-.012,r,r+.001],[y+.012,r+.001,r+.002]],16);
     box(shin,C.brass,s*r,y,-.007,.01,.016,.022);
   }
   egg(boot,C.shoe,0,-.021,-.017,.052,.057,.078);
   egg(boot,0x54332a,0,-.044,-.072,.057,.033,.081,-.04);
   egg(boot,C.sole,0,-.067,-.054,.061,.015,.108);
   box(boot,C.sole,0,-.067,.019,.081,.029,.057);
   cord(boot,0x996647,.0035,[[-.052,-.05,-.103],[0,-.021,-.089],[.052,-.05,-.103]]);
 }
 // Rag-doll face: linen cheeks, asymmetric cross-stitched button eyes and ears.
 shape(head,C.skin,[[-.008,.068,.06,0,-.028],[.011,.109,.11,0,-.037],[.064,.16,.15,0,-.022],[.151,.19,.175,0,-.006],[.255,.192,.179],[.332,.166,.163],[.39,.093,.103],[.406,.034,.04]],28);
 for(const s of [-1,1]){
   egg(head,C.skin,s*.187,.134,.001,.039,.054,.032);
   egg(head,0xba856e,s*.199,.134,-.018,.02,.034,.012);
   const ex=s*.084,ey=.161+.007*s;
   egg(head,0x9e735f,ex,ey,-.153,.059,.066,.019,0,-s*.37);
   egg(head,0x2d2428,ex,ey,-.162,.05,.054,.019,0,-s*.37);
   cord(head,0x775749,.0037,Array.from({length:14},(_,i)=>{let a=i*D/14;return[ex+.04*cos(a),ey+.043*sin(a),-.174+s*.016*cos(a)]}),22,true);
   for(let t of [-1,1])cord(head,C.linen,.0037,[[ex-.017,ey+.017*t,-.187-.007*s],[ex,ey,-.19],[ex+.017,ey-.017*t,-.187+.007*s]]);
   cord(head,C.hair,.007,[[s*.038,.228,-.177],[s*.087,.238,-.166],[s*.131,.225,-.133]]);
 }
 egg(head,0xc48e70,0,.115,-.181,.018,.02,.018);
 cord(head,0x794539,.003,[[-.052,.064,-.167],[-.004,.054,-.17],[.058,.068,-.164]]);
 for(let k=0;k<5;k++)cord(head,0x80574c,.002,[[k*.018-.041,.048,-.171],[k*.018-.037,.067,-.171]],2);
 // Dark sculpted locks over the nape; individually tapered and swept around the skull.
 egg(head,C.hair,0,.23,.044,.215,.221,.196);
 for(let k=0;k<19;k++){
   const t=(k-9)*.247,s=sin(t),c=cos(t),cut=.035+.026*sin(k*7.6)+.018*c;
   const locks=[0x39282b,0x453035,0x35232c,0x513638,0x39272b];
   const pigment=locks[(k*3)%5],out=(r,u)=>[r*sin(t+u),r*cos(t+u)+.018];
   let [a,b]=out(.197,-.125),[x,y]=out(.216,0),[m,n]=out(.215,.105),[e,f]=out(.187,.16);
   shape(head,pigment,[[cut,.004,.003,a,b],[cut+.054,.03,.033,x,y],[.176,.044,.043,m,n],[.269,.049,.047,e,f],[.352,.037,.041,.14*s,.14*c+.023]],10);
   if(k%2)cord(head,0x684742,.0026,[[a+.01*s,cut+.022,b+.01*c],[x+.033*s,cut+.073,y+.033*c],[m+.044*s,.168,n+.044*c],[e+.046*s,.257,f+.046*c]]);
 }
 for(let k=0;k<7;k++){
   let x=(k-3)*.053,z=-.19+x*x*2.05;
   shape(head,k%2?0x463031:C.hair,[[.212+.027*sin(k*2),.003,.004,x-.037,z+.009],[.254,.033,.024,x-.016,z],[.302,.048,.031,x+.008,z+.023],[.331,.033,.028,x*.84,z+.065]],12);
 }
 // Asymmetrical eight-panel cap, corded band and antique compass badge.
 const cap=joint(head,0,.315,.01);cap.rotation.z=.126;cap.rotation.x=.018;
 shape(cap,C.ink,[[-.054,.21,.22],[-.014,.218,.227],[.032,.215,.217]],32);
 shape(cap,0x405450,[[-.014,.219,.229],[.012,.25,.254,-.009,.002],[.051,.245,.245,-.018,.006],[.098,.197,.19,-.027,.019],[.125,.111,.103,-.037,.033],[.137,.027,.022,-.038,.035]],32,.019);
 egg(cap,0x3e302a,0,-.03,-.164,.208,.018,.116,.15);
 egg(cap,C.brass,-.038,.138,.035,.021,.008,.021);
 for(let j=0;j<8;j++){
   let a=j*D/8+.18,s=sin(a),c=cos(a);
   cord(cap,0x263d3c,.0042,[[s*.22,-.013,c*.23],[s*.252-.009,.015,c*.257+.002],[s*.246-.017,.054,c*.246+.008],[s*.2-.027,.099,c*.193+.02],[s*.11-.037,.128,c*.102+.033],[-.038,.138,.035]],15);
 }
 for(let k=0;k<44;k++){let t=k*D/44;cord(cap,0xba915c,.002,[[.218*sin(t),-.028,.227*cos(t)],[.218*sin(t+.081),-.028,.227*cos(t+.081)]],2)}
 egg(cap,C.brass,.089,-.02,.209,.027,.027,.009,0,.416);egg(cap,C.ink,.091,-.02,.217,.019,.019,.006,0,.416);
 cord(cap,C.gold,.0034,[[.08,-.032,.227],[.1,-.008,.219]]);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.045});
 for(const g of groups){
   delete g.a.userData.slot;if(!g.p.length)continue;
   const geom=new T.BufferGeometry();
   for(const [key,source] of [['position',g.p],['normal',g.n],['color',g.c]])geom.setAttribute(key,new T.Float32BufferAttribute(source,3));
   const mesh=new T.Mesh(geom,mat);mesh.castShadow=true;mesh.receiveShadow=false;g.a.add(mesh);
 }
 groups.length=0;
 // Each shoe owns its ground contact in corridor coordinates. During support
 // the ankle stays over that mark while the body's two-link leg reaches back.
 const ankle=.082,segment=.338,sole=new T.Quaternion(),soleAngles=new T.Euler();
 const feet=legs.map(({s,thigh})=>{thigh.rotation.order='ZXY';return {s,x:0,z:0,y:0,yaw:0,air:false,settle:false}});
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)},delta=a=>Math.atan2(sin(a),cos(a));
 let phase=0,blend=0,fast=0,lampGoal=0,carry=0,lampMounted=false,nextFoot=1,stepClock=0,active=false,readyFeet=false;
 let lastX=0,lastZ=0,lastYaw=0,virtualZ=0,planX=0,planZ=0;
 function setLantern(on){
   lampGoal=on?1:0;
   if(!lampMounted){carry=lampGoal;lampMounted=true}
 }
 function update(dt,speed,time,body=null,yaw=0){
   dt=Math.max(0,Math.min(.083,dt||0));time=time||0;speed=Math.abs(speed||0);
   if(!body)virtualZ-=dt*speed;
   const bx=body?body.x:0,bz=body?body.z:virtualZ,dx=bx-lastX,dz=bz-lastZ;
   const reset=!readyFeet||Math.hypot(dx,dz)>.64||(!active&&speed<.02&&Math.abs(delta(yaw-lastYaw))>.92);
   const vx=reset||!dt?0:dx/dt,vz=reset||!dt?0:dz/dt,sy=sin(yaw),cy=cos(yaw);
   const guide=1-Math.exp(-dt*14);
   if(reset){planX=vx;planZ=vz}else{planX+=(vx-planX)*guide;planZ+=(vz-planZ)*guide}
   const planSpeed=Math.hypot(planX,planZ);
   const homeX=f=>bx+cy*f.s*.078+sy*f.s*.014,homeZ=f=>bz+sy*f.s*.078-cy*f.s*.014;
   if(reset){for(const f of feet){f.x=homeX(f);f.z=homeZ(f);f.y=0;f.yaw=yaw;f.air=f.settle=false}readyFeet=true;active=false;stepClock=0}
   lastX=bx;lastZ=bz;lastYaw=yaw;
   carry+=(lampGoal-carry)*(1-Math.exp(-dt*11));
   if(Math.abs(carry-lampGoal)<.0001)carry=lampGoal;
   blend+=(smooth(speed/1.04)-blend)*(1-Math.exp(-dt*10));
   fast+=(smooth((speed-1.76)/1.90)-fast)*(1-Math.exp(-dt*7.6));
   // Walk has double support. At running speed the swing lasts a little
   // longer than the interval between left and right take-off (short flight).
   const beat=.305-.081*fast,airtime=beat*(.90+.40*fast),travel=speed>.13;
   function liftFoot(f,settle){
     f.air=true;f.settle=settle;f.t=0;f.fromX=f.x;f.fromZ=f.z;f.fromYaw=f.yaw;
     f.duration=settle?.235:airtime;
     f.reach=settle?0:Math.max(0,2*beat-airtime)*.49;
     f.arc=settle?.044:.065+.072*fast;
   }
   if(travel){
     if(!active){active=true;stepClock=1;if(blend<.035)phase=nextFoot===1?pi:0}
     stepClock+=dt/beat;
     const queued=feet[nextFoot],trailX=homeX(queued)-queued.x,trailZ=homeZ(queued)-queued.z;
     const trailing=(trailX*vx+trailZ*vz)/Math.max(.01,speed);
     if(stepClock>=1||(!queued.air&&trailing>.265&&stepClock>.38)){
       const f=feet[nextFoot];
       if(!f.air){liftFoot(f,false);nextFoot=1-nextFoot;stepClock=stepClock>=1?stepClock%1:0}
     }
     phase=(phase+dt*pi/beat)%D;
   }else{
     active=false;stepClock=0;
     if(!feet.some(f=>f.air)){
       const distances=feet.map(f=>Math.hypot(f.x-homeX(f),f.z-homeZ(f))+.034*Math.abs(delta(f.yaw-yaw)));
       const id=distances[1]>distances[0]?1:0;
       if(distances[id]>.036)liftFoot(feet[id],true);
     }
   }
   for(const f of feet){
     if(!f.air)continue;
     f.t=Math.min(f.duration,f.t+dt);
     const u=f.t/f.duration,weight=smooth(u);
     const remain=f.settle?0:f.duration-f.t+Math.min(f.reach,.265/Math.max(.01,planSpeed));
     const x=homeX(f)+planX*remain,z=homeZ(f)+planZ*remain;
     f.x=f.fromX+(x-f.fromX)*weight;f.z=f.fromZ+(z-f.fromZ)*weight;
     f.yaw=f.fromYaw+delta(yaw-f.fromYaw)*weight;
     const arc=sin(pi*u);
     f.y=f.arc*arc*arc*(f.settle?1:.42+.58*blend);
     // At a sharp acceleration the old foothold prediction can briefly
     // extend beyond the leg. Only an airborne shoe may alter its mark.
     const hx=homeX(f),hz=homeZ(f),rx=f.x-hx,rz=f.z-hz,reach=.284+.74*f.y;
     const radius=Math.hypot(rx,rz);if(radius>reach){f.x=hx+rx*reach/radius;f.z=hz+rz*reach/radius}
     if(u>=1){f.y=0;f.air=false;f.settle=false}
   }
   const swing=cos(phase)*blend;
   const breath=.0017*sin(time*2.1),bob=(.009+.012*fast)*blend;
   hips.position.set(.008*swing,.689+breath+.003*blend-.027*fast+bob*cos(2*phase),0);
   hips.rotation.set(0,0,0);
   // Keep the longest loaded leg just inside its reach without extending a
   // knee backwards. This softens the lowest point of the supporting hip.
   for(const f of feet){
     const vx=f.x-bx,vz=f.z-bz,side=vx*cy+vz*sy-hips.position.x-f.s*.068,front=vx*sy-vz*cy;
     hips.position.y=Math.min(hips.position.y,ankle+f.y+Math.sqrt(Math.max(.53*.53,(segment*2-.002)**2-side*side-front*front)));
   }
   torso.rotation.set(-.022-.075*blend-.19*fast+.012*sin(time*2.56),-.228*swing+.024*sin(time*1.3),.076*swing);
   head.rotation.set(.01+.047*blend+.115*fast+.022*sin(time*2.02),.05*sin(time*.87)+.06*swing,.016*cos(time*1.42)-.033*swing);
   scarf.rotation.x=-.065-blend*.38-fast*.19-.08*sin(time*2.2)-.14*blend*cos(2*phase);
   scarf.rotation.z=.055*sin(time*1.7)+.12*swing;
   camera.rotation.z=.145+.04*sin(time*1.7)+.08*swing;
   camera.rotation.x=.055-.08*blend*cos(2*phase);
   for(const {s,flap} of tails){flap.rotation.x=-.075-.015*sin(time*2.8)-.19*blend-.135*fast+.115*s*swing;flap.rotation.z=s*(.01+.04*blend)}
   for(const {s,arm,elbow} of arms){
     arm.rotation.x=.025-.27*fast-s*swing*(.46+.27*fast)+s*.034*sin(time*2.53);
     arm.rotation.z=s*(.12+.048*blend+.06*fast);elbow.rotation.x=.23+.33*blend+.73*fast+.13*s*swing;
     if(s===1&&carry>0){
       // Shoulder opens away from the coat; the bent elbow bears the lamp's weight.
       arm.rotation.x+=(.29+.027*swing+.013*sin(time*2.1)-arm.rotation.x)*carry;
       arm.rotation.z+=(.49+.028*fast+.008*sin(time*1.72)-arm.rotation.z)*carry;
       elbow.rotation.x+=(1.01+.060*blend-.025*swing-elbow.rotation.x)*carry;
     }
   }
   for(let i=0;i<legs.length;i++){
     const {s,thigh,shin,boot}=legs[i],f=feet[i],x=f.x-bx,z=f.z-bz;
     const lateral=x*cy+z*sy-hips.position.x-s*.068,front=x*sy-z*cy;
     const down=hips.position.y-ankle-f.y,plane=Math.hypot(lateral,down);
     const bend=Math.acos(Math.min(.99998,Math.hypot(front,plane)/(2*segment)));
     thigh.rotation.set(Math.atan2(front,plane)+bend,0,Math.atan2(lateral,down),'ZXY');
     shin.rotation.x=-2*bend;
     const u=f.air?f.t/f.duration:0,rock=f.air&&!f.settle?.13*sin(2*pi*u)*sin(pi*u):0;
     sole.setFromEuler(soleAngles.set(rock,-delta(f.yaw-yaw)-s*.076,0,'YXZ'));
     boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(sole);
   }
 }
 update(0,0,0);
 return {root,update,setLantern};
}
