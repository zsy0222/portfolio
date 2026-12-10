/* Reusable Victorian furnishings. Local origin is the floor at the centre of
   the back edge. The small carved parts are baked into a few indexed meshes. */
function makeFurnishings() {
  const T = THREE, TAU = Math.PI * 2, V = (x,y,z) => new T.Vector3(x,y,z);
  const walnut=0x513124, umber=0x2d1919, edge=0x87543b, trim=0x643a2b,
    velvet=0x8f2938, wine=0x5f1929, stitch=0xbd5b45,
    metal=0xb08446, bright=0xe5be78, brass=0x906039, ivory=0xeed8a5;
  const mats = [
    new T.MeshStandardMaterial({vertexColors:true, roughness:.73,metalness:.024}),
    new T.MeshStandardMaterial({vertexColors:true, roughness:.35,metalness:.49}),
    new T.MeshStandardMaterial({vertexColors:true, roughness:.73,side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  ];
  const cache = new Map(), flat = new T.BoxGeometry(1,1,1), orb = new T.SphereGeometry(1,10,7);
  const circles = new Map(), vec=V(0,0,0), white=new T.Color(), norm = new T.Matrix3();
  let bags;
  function put(g,c,x,y,z,w=1,h=1,d=1,r=null,k=0) {
    const b=bags[k], start=b.p.length/3, mat=new T.Matrix4().compose(V(x,y,z), r || new T.Quaternion(), V(w,h,d));
    norm.getNormalMatrix(mat); white.setHex(c);
    const p=g.attributes.position, n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      vec.fromBufferAttribute(p,i).applyMatrix4(mat); b.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,i).applyMatrix3(norm).normalize();b.n.push(vec.x,vec.y,vec.z);
      b.c.push(white.r,white.g,white.b);
    }
    if(g.index){for(let i=0;i<g.index.count;i++)b.i.push(start+g.index.getX(i));}
    else for(let i=0;i<p.count;i++)b.i.push(start+i);
  }
  function bake(name, build) {
    if(!cache.has(name)){
      bags=mats.map(()=>({p:[],n:[],c:[],i:[]}));build();
      const group=new T.Group();group.name=name;
      bags.forEach((b,i)=>{
        if(!b.p.length)return;
        const g=new T.BufferGeometry();
        for(const [key,values] of [['position',b.p],['normal',b.n],['color',b.c]]) g.setAttribute(key,new T.Float32BufferAttribute(values,3));
        g.setIndex(b.i);g.computeBoundingSphere();
        const m=new T.Mesh(g,mats[i]);m.castShadow=i!==3;m.receiveShadow=i!==3;group.add(m);
      });
      cache.set(name,group);bags=null;
    }
    return cache.get(name).clone();
  }
  function rot(x=0,y=0,z=0){return new T.Quaternion().setFromEuler(new T.Euler(x,y,z));}
  function box(c,x,y,z,w,h,d,k=0,r=null){put(flat,c,x,y,z,w,h,d,r,k);}
  function ball(c,x,y,z,w,h=w,d=w,k=0,r=null){put(orb,c,x,y,z,w,h,d,r,k);}
  function cyl(n) {if(!circles.has(n))circles.set(n,new T.CylinderGeometry(1,1,1,n));return circles.get(n);}
  function drum(c,x,y,z,w,h,d=w,k=0,n=16,r=null){put(cyl(n),c,x,y,z,w,h,d,r,k);}
  function line(c,a,b,rad,k=0,n=6){
    const u=V(...a),v=V(...b),dif=v.clone().sub(u),mid=v.add(u).multiplyScalar(.5);
    drum(c,mid.x,mid.y,mid.z,rad,dif.length(),rad,k,n,new T.Quaternion().setFromUnitVectors(V(0,1,0),dif.normalize()));
  }
  function curve(c,arr,r,k=0,n=16){
    const path=new T.CatmullRomCurve3(arr.map(p=>V(...p)));
    put(new T.TubeGeometry(path,n,r,5,false),c,0,0,0,1,1,1,null,k);
  }
  function turned(c,x,y,z,profile,k=0,n=12){
    put(new T.LatheGeometry(profile.map(([r,dy])=>new T.Vector2(r,dy)),n),c,x,y,z,1,1,1,null,k);
  }
  function ring(c,x,y,z,r,thick,k=1,n=28,hor=false){
    put(new T.TorusGeometry(r,thick,6,n),c,x,y,z,1,1,1,hor?rot(Math.PI/2):null,k);
  }
  function disk(c,x,y,z,r,t,k=0,n=36){drum(c,x,y,z,r,t,r,k,n,rot(Math.PI/2));}
  function leg(x,z,h){
    turned(walnut,x,0,z,[[.024,0],[.041,.009],[.041,.027],[.025,.04],[.02,.063],[.033,h*.60],[.046,h*.7],[.026,h*.79],[.042,h*.84],[.043,h]],0,10);
    drum(metal,x,.028,z,.041,.012,.041,1,10);drum(brass,x,h*.83,z,.047,.016,.047,1,10);
  }
  function makeBench(){
    for(const s of [-1,1]){
      for(const z of [.114,.585])leg(s*.708,z,.32);
      box(walnut,s*.708,.324,.35,.091,.078,.53);
      // Scrolls rise out of the wooden apron.
      const x=s*.778;
      curve(walnut,[[s*.71,.308,.58],[x,.42,.608],[s*.82,.59,.59],[x,.65,.578],[s*.73,.605,.578]],.034,0,15);
      curve(metal,[[s*.71,.31,.62],[x,.42,.644],[s*.82,.59,.628],[x,.65,.616],[s*.73,.605,.616]],.006,1,14);
      line(trim,[x,.598,.13],[x,.598,.58],.07,0,14);
      line(wine,[x,.631,.135],[x,.631,.56],.068,0,16);
      disk(brass,x,.613,.628,.053,.011,1,18);disk(edge,x,.613,.635,.039,.011,0,18);
      ball(bright,x,.613,.644,.018,.018,.007,1);
      line(trim,[s*.709,.323,.113],[s*.764,.643,.135],.045,0,10);
    }
    box(umber,0,.296,.35,1.54,.073,.558);
    box(edge,0,.336,.35,1.579,.027,.593);
    box(walnut,0,.356,.35,1.545,.024,.56);
    box(metal,0,.298,.632,1.405,.008,.005,1);
    box(wine,0,.421,.349,1.479,.124,.531);
    box(velvet,0,.44,.352,1.46,.092,.54);
    for(let j=-3;j<=3;j++){
      for(let i=0;i<3;i++)ball(velvet,j*.203,.476,.173+i*.177,.132,.038,.117);
      for(let i=0;i<2;i++)if(j<3)ball(wine,(j+.5)*.203,.490,.263+i*.177,.015,.009,.015);
    }
    curve(stitch,[[-.728,.436,.595],[-.712,.436,.624],[0,.436,.626],[.712,.436,.624],[.728,.436,.595]],.004,0,28);
    for(let i=-8;i<=8;i++)ball(bright,i*.083,.388,.619,.006,.006,.005,1);
    for(const s of [-1,1])for(let j=0;j<3;j++)ball(metal,s*(.02+.033*j),.30,.643,.031,.013,.008,1,rot(0,0,s*(.8-j*.28)));
    ball(bright,0,.30,.651,.014,.021,.008,1);
  }
  function makeClock(){
    const z=.248;
    for(const s of [-1,1])for(const q of [.08,.41])ball(umber,s*.278,.051,q,.056,.051,.053);
    for(const [y,w,h,d,c] of [[.104,.75,.054,.482,umber],[.152,.71,.042,.451,edge],[.182,.676,.018,.438,brass],[.307,.638,.24,.392,walnut],[.443,.687,.055,.438,edge],[.484,.639,.027,.411,umber],[1.075,.576,1.16,.345,walnut],[1.602,.651,.042,.395,edge],[1.653,.709,.064,.437,umber],[1.698,.732,.023,.449,metal],[1.995,.687,.574,.406,walnut],[2.277,.741,.061,.442,edge],[2.316,.774,.022,.466,umber]])box(c,0,y,z,w,h,d,c===metal||c===brass?1:0);
    box(umber,0,.31,.451,.527,.176,.018);box(trim,0,.31,.465,.479,.15,.016);
    box(0x151f22,0,1.05,.420,.409,1.011,.009);
    for(const s of [-1,1]){
      const x=s*.248;
      turned(edge,x,.511,.442,[[.047,0],[.052,.06],[.037,.072],[.041,.112],[.028,.15],[.032,.94],[.045,.975],[.032,1],[.05,1.035],[.05,1.07]],0,10);
      for(const y of [.576,1.484,1.535])drum(metal,x,y,.442,.049,.014,.049,1,12);
      line(brass,[s*.2,.547,.433],[s*.2,1.551,.433],.007,1);
      line(brass,[s*.119,1.534,.435],[s*.119,1.161,.435],.0038,1);
      drum(metal,s*.119,1.102,.445,.032,.176,.032,1,12);
      ball(bright,s*.119,1.187,.445,.029,.016,.028,1);
      ball(brass,s*.119,1.013,.445,.029,.016,.028,1);
      line(edge,[s*.31,1.712,.454],[s*.31,2.255,.454],.026,0,8);
      ball(metal,s*.306,2.366,z,.044,.049,.044,1);
      turned(brass,s*.306,2.4,z,[[.028,0],[.025,.023],[.008,.068],[0,.083]],1,10);
    }
    line(metal,[0,1.572,.453],[0,.838,.453],.012,1);
    disk(brass,0,.809,.45,.141,.02,1);disk(metal,0,.809,.467,.126,.014,1);
    ring(bright,0,.809,.479,.109,.004);ball(bright,0,.809,.474,.058,.058,.016,1);
    for(const y of [.542,1.551])box(brass,0,y,.433,.417,.012,.013,1);
    for(const s of [-1,1])curve(edge,[[s*.354,2.31,.404],[s*.279,2.335,.404],[s*.164,2.459,.404],[0,2.491,.404]],.033,0,13);
    disk(walnut,0,2.31,.301,.18,.191);
    disk(brass,0,2.39,.412,.075,.024,1,20);
    for(let j=0;j<8;j++){const t=TAU*j/8;ball(bright,.049*Math.sin(t),2.39+.049*Math.cos(t),.429,.008,.018,.007,1,rot(0,0,-t));}
    const yy=1.994;
    disk(umber,0,yy,.455,.311,.02);disk(ivory,0,yy,.473,.263,.013);
    ring(metal,0,yy,.48,.279,.018,1,48);ring(brass,0,yy,.481,.179,.0028,1,44);
    for(let j=0;j<60;j++){
      const t=j*TAU/60;box(umber,.247*Math.sin(t),yy+.247*Math.cos(t),.481,j%5?.003:.007,j%5?.011:.02,.002,0,rot(0,0,-t));
    }
    // Hand-set Roman numerals along the chapter ring.
    const glyphs={I:[[0,-1,0,1]],X:[[-.48,-1,.48,1],[.48,-1,-.48,1]],V:[[-.48,1,0,-1],[.48,1,0,-1]]};
    ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((num,i)=>{
      const a=i*TAU/12,pt=(x,y)=>[x*Math.cos(a)+(.209+y)*Math.sin(a),yy-x*Math.sin(a)+(.209+y)*Math.cos(a),.483];
      [...num].forEach((l,j)=>glyphs[l].forEach(([x,y,u,v])=>{const off=(j-(num.length-1)/2)*.016;line(umber,pt(off+x*.016,y*.018),pt(off+u*.016,v*.018),.0024,0,4);}));
    });
    for(const [a,r] of [[-Math.PI/3,.144],[Math.PI/3,.186]]){
      line(umber,[-.03*Math.sin(a),yy-.03*Math.cos(a),.496],[r*Math.sin(a),yy+r*Math.cos(a),.496],.006,0,6);
      ball(umber,.78*r*Math.sin(a),yy+.78*r*Math.cos(a),.496,.012,.022,.005,0,rot(0,0,-a));
    }
    ball(metal,0,yy,.505,.018,.018,.01,1);
  }
  function makeConsole(){
    const z=.298;
    for(const s of [-1,1])for(const q of [.09,.495])leg(s*.698,q,.724);
    for(const q of [.09,.495])box(walnut,0,.219,q,1.39,.03,.031);
    for(const s of [-1,1])box(edge,s*.698,.219,z,.033,.03,.408);
    box(umber,0,.763,z,1.498,.149,.486);
    box(trim,0,.842,z,1.589,.029,.536);box(metal,0,.863,z,1.598,.014,.544,1);
    box(walnut,0,.885,z,1.649,.036,.58);
    for(let j=-1;j<=1;j++){
      box(edge,j*.483,.764,.551,.459,.116,.021);
      box(walnut,j*.483,.764,.568,.415,.086,.013);
      disk(brass,j*.483,.764,.582,.024,.02,1,12);ring(bright,j*.483,.751,.597,.021,.0045,1,12);
    }
    [0x43554a,0x7f3433,0x3c3740,0x774732].forEach((c,i)=>{
      const a=[.12,-.11,.03,-.18][i], x=-.4+i*.023,y=.941+.078*i,w=.405-i*.024,d=.294-i*.008;
      const book=(co,dx,dy,dz,bw,bh,bd,k=0)=>box(co,x+Math.cos(a)*dx+Math.sin(a)*dz,y+dy,z-Math.sin(a)*dx+Math.cos(a)*dz,bw,bh,bd,k,rot(0,a));
      book(ivory,0,0,0,w-.016,.059,d-.017);
      for(const s of [-1,1])book(c,0,s*.034,0,w,.01,d);
      book(c,0,0,d/2-.006,w,.062,.016);
      for(const s of [-1,1])for(let j=0;j<2;j++)book(metal,s*(w*.39-j*.017),0,d/2+.003,.005,.066,.004,1);
      book(brass,0,0,d/2+.003,.081,.018,.004,1);
    });
    // Branching brass candelabrum with separate ivory wax and luminous cores.
    const x=.365;
    turned(metal,x,.903,z,[[.123,0],[.123,.011],[.105,.017],[.104,.027],[.061,.043],[.037,.058],[.021,.094],[.018,.194],[.045,.219],[.021,.249],[.018,.373],[.048,.401],[.029,.427],[.019,.481]],1,18);
    for(const s of [-1,1])curve(brass,[[x,1.16,z],[x+.07*s,1.18,z],[x+.165*s,1.147,z],[x+.202*s,1.196,z],[x+.204*s,1.284,z]],.012,1,14);
    for(const s of [-1,0,1]){
      const bx=x+.204*s,y=s?1.282:1.375,h=s===1?.167:.212;
      turned(bright,bx,y,z,[[.018,0],[.055,.018],[.056,.025],[.03,.025],[.028,.071],[.033,.074]],1,16);
      drum(ivory,bx,y+h/2+.065,z,.022,h,.022,0,12);
      ball(ivory,bx+.012,y+h+.045,z+.017,.008,.033,.007);
      line(umber,[bx,y+h+.06,z],[bx,y+h+.084,z],.003,0,5);
      ball(0xffad48,bx,y+h+.115,z,.015,.036,.015,3,rot(0,0,.11));
      ball(0xffecc4,bx,y+h+.107,z+.007,.011,.023,.011,3);
    }
  }
  function makePlant(){
    const z=.36;
    turned(0x42504a,0,0,z,[[.16,0],[.178,.037],[.178,.083],[.144,.103],[.144,.157],[.195,.228],[.224,.371],[.202,.464],[.18,.479],[.182,.518],[.221,.528],[.221,.552],[.177,.552],[.17,.503]],0,24);
    for(const [r,y] of [[.173,.045],[.151,.139],[.209,.451],[.218,.542]])ring(metal,0,y,z,r,.011,1,28,true);
    for(let j=0;j<16;j++){
      const t=TAU*j/16;curve(brass,[[.146*Math.sin(t),.161,z+.146*Math.cos(t)],[.198*Math.sin(t),.243,z+.198*Math.cos(t)],[.221*Math.sin(t),.36,z+.221*Math.cos(t)],[.214*Math.sin(t),.423,z+.214*Math.cos(t)]],.004,1,7);
    }
    drum(umber,0,.526,z,.177,.02,.177);
    for(let j=0;j<23;j++){
      const t=j*2.39996,dx=Math.cos(t),dz=Math.sin(t),h=.44+1.02*(j/22),reach=.717-.431*j/22,
        width=.048+.032*(.5+.5*Math.cos(j*11.5)),col=[0x435f4c,0x345041,0x5a724e,0x35534b,0x6d7d4f][j%5];
      const pos=[],idx=[],rib=[];
      for(let i=0;i<=12;i++){
        const u=i/12,w=width*Math.pow(Math.sin(Math.PI*u),.67),r=.045+reach*Math.pow(u,1.54);
        const x=dx*r,y=.521+h*(1.36*u-.47*u*u)-.45*(1-j/23)*Math.pow(u,4),q=z+dz*r*.36;
        for(let l=-1;l<=1;l++)pos.push(x+dz*l*w,y-(l===0?0:w*.34)+l*w*.17*Math.sin(u*7+j),q-dx*l*w);
        if(i%2===0)rib.push([x,y+.002,q]);
        if(i<12){const a=3*i;idx.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
      put(g,col,0,0,0,1,1,1,null,2);
      curve(0x788457,rib,.0029,0,10);
    }
  }
  return {bench:()=>bake('Velvet settee',makeBench),clock:()=>bake('Grandfather clock',makeClock),consoleTable:()=>bake('Reading console',makeConsole),plant:()=>bake('Brass jardinière',makePlant)};
}
