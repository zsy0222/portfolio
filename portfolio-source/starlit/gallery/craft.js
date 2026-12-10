/* Joinery and engraved wayfinding for the original, level photographic gallery.
   Dimensions in metres; static meshes share the bay's material batches. */
function createGalleryCraft(){
 const giltSlip=new T.MeshPhongMaterial({color:0xb58b54,specular:0xd7bc8e,shininess:37,side:T.DoubleSide}),
       shadowwood=lam(0x433533),stone=lam(0xa39b86),stoneShadow=lam(0x726d60),backing=lam(0x414443),
       claret=new T.MeshPhongMaterial({color:0x713138,specular:0x8c655c,shininess:15,side:T.DoubleSide}),
       thread=lam(0xb79a70),blueLacquer=lam(0x34474a),rubyLacquer=lam(0x5e3639),ivorySlip=lam(0xbaad91),blackBronze=lam(0x5b4e43);
 // Moulded rails: sloped mitres are real geometry and receive grazing light.
 function molding(g,w,h,y,bands){
  const corner=(i,b,z)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,d])=>[a*(w/2+b),y+d*(h/2+b),z])[i];
  for(let j=1;j<bands.length;j++){
   const [a,az]=bands[j-1],[b,bz,m]=bands[j];
   for(let i=0;i<4;i++) flat(g,m,corner(i,a,az),corner((i+1)%4,a,az),corner((i+1)%4,b,bz),corner(i,b,bz));
  }
 }
 function frame(g,id,w,h,y){
  const family=[0,1,2,0,2,1,2,0,1,2][id],tints=[dark,blueLacquer,rubyLacquer],
        darkline=tints[family],b=[.137,.121,.135][family],top=y+h/2;
  box(g,backing,0,y,.063,w+b*2,h+b*2,.090);
  if(family===0)molding(g,w,h,y,[[.001,.148],[.010,.160,ivorySlip],[.021,.162,giltSlip],[.029,.137,bronze],[.050,.131,darkline],[.065,.141,blackBronze],[.079,.156,giltSlip],[.097,.173,walnut],[.114,.168,walnut],[.120,.151,blackBronze],[b,.132,giltSlip]]);
  if(family===1)molding(g,w,h,y,[[.001,.148],[.013,.158,giltSlip],[.024,.163,ivorySlip],[.028,.146,blackBronze],[.067,.143,darkline],[.074,.151,giltSlip],[.081,.152,giltSlip],[.085,.137,bronze],[.105,.132,shadowwood],[b,.146,bronze]]);
  if(family===2)molding(g,w,h,y,[[.001,.148],[.013,.162,giltSlip],[.026,.155,bronze],[.042,.137,darkline],[.070,.133,darkline],[.079,.144,blackBronze],[.091,.151,giltSlip],[.109,.150,walnut],[.117,.156,giltSlip],[b,.132,blackBronze]]);
  for(let sx of [-1,1])for(let sy of [-1,1]){
    const corner=group(g,sx*(w/2+.087),y+sy*(h/2+.087),.168);corner.scale.set(sx,sy,1);
    if(family===0){
     tube(corner,giltSlip,[V(-.22,0,0),V(-.15,.009,0),V(-.094,-.025,.008),V(-.045,-.017,.012),V(0,0,.005),V(.009,-.105,0),V(-.009,-.165,0)],.008,10);
     for(let j=0;j<3;j++){let a=oval(corner,giltSlip,-.036-j*.042,-.015,.008,.032,.007,.013);a.rotation.z=-.35+j*.33}
     let a=oval(corner,bronze,.001,-.043,.015,.012,.035,.010);a.rotation.z=.43;
    }else if(family===1){
     flat(corner,bronze,[-.114,.031,.001],[.027,.031,.001],[.027,-.110,.001],[-.001,-.041,.001]);
     oval(corner,giltSlip,.002,.001,.011,.012,.012,.006);oval(corner,giltSlip,-.071,.013,.007,.005);
    }else{
     for(let k=0;k<4;k++){let s=.009+(1-k/5)*.004;oval(corner,giltSlip,-k*.027,0,.009,s,s,.007);if(k)oval(corner,giltSlip,0,-k*.027,.009,s,s,.007)}
    }
  }
  // Hanging rings end at the picture rail, little blind sockets sit in the wall.
  const hanger=Math.min(H-.145,top+b+.24);
  for(let sx of [-1,1]){
   let x=sx*w*.35,hi=top+b;
   if(hanger-hi>.048){rod(g,blackBronze,V(x,hi-.016,.086),V(x,hanger,.058),.006,.006,5);tor(g,giltSlip,x,hanger,.062,.017,.004,12)}
  }
 }
 function lamp(g,id,w,h,y){
  const free=H-(y+h/2),len=w*(id%3===1?.45:.61);
  if(free<.22)return;
  let a=group(g,0,y+h/2+.16,.087);
  for(let sx of [-1,1]){
    let k=sx*len*.34;oval(a,bronze,k,.015,.012,.034,.046,.014);
    tube(a,blackBronze,[V(k,.014,0),V(k,.099,.058),V(k,.108,.173),V(k,.047,.249)],.013,7)
  }
  rod(a,giltSlip,V(-len/2,.06,.243),V(len/2,.06,.243),.041,.041,14);
  for(let sx of [-1,1]){const x=sx*len/2;oval(a,bronze,x,.06,.243,.023,.052,.049);oval(a,giltSlip,x+sx*.017,.06,.243,.009,.019,.021)}
  box(a,fire,0,.041,.268,len-.033,.013,.025);
 }
 function curtain(g,idx,w,h,y){
  if(idx===8)return;
  // One tied side drop per bay. Short drawn curtains keep the stained glass clear.
  const s=(idx===1||idx===5||idx===9||idx===12)?-1:1;
  const height=h-.085,baseY=y+.095,bind=.36,z0=.122;
  const path=(u,v)=>{
    let mark=Math.exp(-((v-bind)**2)/.009);
    let spread=.28+.24*Math.pow(v,2.4)+.05*Math.pow(1-v,2)-.195*mark;
    let off=-.025+.23*mark-.10*Math.pow(v,2);
    let r=w*.5+.02+off + spread*(u-.42);
    let fold=(.5+.5*Math.cos(u*7*PI+.7*(1-v)))*(.059+.036*v)*(1-.72*mark);
    return V(s*r,baseY+v*height-.025*Math.cos(u*5*PI)*Math.pow(1-v,5),z0+fold+.035*(1-mark));
  };
  const pp=[],uv=[],ix=[],nu=22,nv=22;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){let p=path(i/nu,j/nv);pp.push(...p.toArray());uv.push(i/nu,j/nv);if(i<nu&&j<nv){let k=j*(nu+1)+i;ix.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)}}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();mesh(g,geo,claret);
  for(let u of [.023,.975])tube(g,thread,Array.from({length:15},(_,i)=>path(u,i/14).add(V(0,0,.005))),.005,18);
  let a=path(0,bind),b=path(1,bind),m=(a.x+b.x)/2;
  tube(g,giltSlip,[a.add(V(0,.023,.027)),V(m,b.y-.015,b.z+.048),b.add(V(0,.02,.028))],.010,9);
  tube(g,thread,[b,V(b.x+s*.046,b.y-.084,b.z+.025),V(b.x+s*.053,b.y-.136,b.z+.018)],.006,8);
  oval(g,giltSlip,b.x+s*.053,b.y-.158,b.z+.022,.022,.047,.019);
  const top=path(.5,1);rod(g,bronze,V(top.x-s*.35,top.y+.035,.137),V(top.x+s*.36,top.y+.035,.137),.023,.023,9);
  for(let d of [-1,1])oval(g,giltSlip,top.x+d*.385,top.y+.035,.137,.040,.030,.031);
 }
 function archBand(q,i){
  const profiles=[[-.136,.015],[-.13,.046],[-.102,.055],[-.088,.032],[-.069,.049],[.069,.049],[.088,.032],[.102,.055],[.13,.046],[.136,.015]];
  function point(t,z,inner){
   const x=Math.cos(t),y=Math.sin(t),mag=Math.hypot(x/R,y/RISE);
   return V(R*x-x/R/mag*inner,H+RISE*y-y/RISE/mag*inner,z)
  }
  for(let f=1;f<profiles.length;f++){let p=[],ix=[],uv=[];for(let k=0;k<=32;k++){const t=PI*k/32;for(let j of [f-1,f]){p.push(...point(t,...profiles[j]).toArray());uv.push(k/32,+Boolean(j===f))}if(k<32){let a=k*2;ix.push(a,a+1,a+3,a,a+3,a+2)}}let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();mesh(q,ge,f===2||f===8?giltSlip:f===4||f===6?stoneShadow:stone)}
  if(i%3===0){
    for(let j of [-1,0,1]){
      let x=j*.115,theta=Math.acos(x/R),P=point(theta,-.01,0);let o=box(q,stoneShadow,P.x,P.y-.064,P.z,.138,.146,.31);o.rotation.z=-j*.07;
      let n=box(q,j?stone:giltSlip,P.x,P.y-.115,P.z,.119,.082,.342);n.rotation.z=-j*.063
    }
  }
 }
 function order(k,i){
  box(k,stoneShadow,0,H-.195,.066,.45,.185,.343);box(k,stone,0,H-.092,.119,.54,.065,.385);
  const g=group(k,0,H-.186,.251);
  for(let d of [-1,1]){
   const path=[];for(let j=0;j<=19;j++){let a=j/19*PI*2.0,r=.054*(1-j/24);path.push(V(d*(.155+r*Math.cos(a)),r*Math.sin(a),.015))}
   tube(g,stone,path,.009,18);rod(g,stone,V(d*.159,.055,.016),V(d*.022,.044,.016),.008,.007,6);
  }
  let z=oval(g,giltSlip,0,-.014,.018,.023,.043,.011);z.rotation.z=.34;
 }
 function mapPanel(g,bay,side){
  const mw=1.38,mh=.875,mid=2.20;
  box(g,walnut,0,mid,.069,mw+.095,mh+.097,.084);
  const tex=paint(900,570,(c,W,H)=>{
   fill(c,0,0,W,H,grad(c,0,0,W,H,['#5b5141','#8a795b','#a18f6c','#766a52']));
   for(let k=0;k<850;k++)fill(c,(k*217.1)%W,(k*133.21)%H,4+k%40,.7,k%2?'#342b1c19':'#f6ddb515');
   c.strokeStyle='#3b3429';c.lineWidth=2;for(let m of [9,16])c.strokeRect(m,m,W-2*m,H-2*m);
   c.textBaseline='middle';c.textAlign='left';c.fillStyle='#26231d';c.font='25px Georgia';c.fillText('THE VESPER GALLERY',47,56);
   c.textAlign='right';c.font='21px Georgia';c.fillText('PLATES   I — X',W-47,56);
   c.beginPath();c.moveTo(47,84);c.lineTo(W-47,84);c.stroke();c.textAlign='left';c.font='bold 42px serif';c.fillText('回廊导览',47,127);
   const route=[];let i=0;for(let j=0;j<=70;j++)route.push(where(end*j/70));
   const maxZ=-pts.at(-1).z,maxX=Math.max(...pts.map(p=>p.x)),sx=(W-138)/maxZ,sy=Math.min(sx,210/(maxX||1.0));
   function co(P){return [77-P.z*sx,416-P.x*sy]}
   c.lineCap='round';c.lineJoin='round';
   function trace(f){c.beginPath();for(let j=0;j<route.length;j++){const a=co(where(j*end/70,f));if(j)c.lineTo(...a);else c.moveTo(...a)}c.stroke()}
   c.strokeStyle='#5a4e3b';c.lineWidth=1.6;trace(-R);trace(R);
   c.lineWidth=1.7;c.setLineDash([5,5]);trace(0);c.setLineDash([]);
   for(let b=0;b<plan.length;b++)for(let s of [-1,1]){let n=plan[b][s<0?0:1];if(typeof n!=='number')continue;let p=co(where((b+.5)*L,s*(R-.15))); c.fillStyle='#35332d';c.beginPath();c.arc(...p,3,0,tau);c.fill();c.textAlign='center';c.font='17px Georgia';c.fillText(num(n),p[0],p[1]+(s<0?14:-14))}
   const [x,y]=co(where((bay+.5)*L,side*(R-.48)));c.fillStyle='#703329';c.beginPath();c.arc(x,y,8,0,tau);c.fill();c.fillStyle='#d9bd86';c.beginPath();c.arc(x,y,3,0,tau);c.fill();
   c.beginPath();c.moveTo(47,471);c.lineTo(W-47,471);c.strokeStyle='#494132';c.stroke();c.textAlign='left';c.fillStyle='#713c2d';c.font='22px serif';c.fillText('●  当前位置',47,512);c.textAlign='right';c.fillStyle='#2e2b22';c.font='22px Georgia';c.fillText('14 BAYS    /    65 M',W-47,512)
  });tex.anisotropy=8;plane(g,base(0xcfbea6,tex),0,mid,.115,mw,mh);
  for(let [x,y] of [[-1,-1],[-1,1],[1,-1],[1,1]]){const px=x*(mw/2-.052),py=mid+y*(mh/2-.05);oval(g,giltSlip,px,py,.119,.011,.011,.006)}
 }
 return {frame,lamp,curtain,archBand,order,mapPanel}
}
