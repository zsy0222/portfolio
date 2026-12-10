// Procedural pigment, joinery, carpet and brasswork. No external textures.
function paint(w,h,draw,r=1,s=1){
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(r,s);t.anisotropy=4;return t
}
let seed=809;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function grain(c,w,h,amount=11){let p=c.getImageData(0,0,w,h),d=p.data;for(let i=0;i<d.length;i+=4){let k=(rand()-.5)*amount;d[i]+=k;d[i+1]+=k;d[i+2]+=k}c.putImageData(p,0,0)}
function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function ink(c,color,n=1){c.strokeStyle=color;c.lineWidth=n;c.stroke()}
function grad(c,x,y,x1,y1,colors){let g=c.createLinearGradient(x,y,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function stroke(c,path,color,n=1){c.strokeStyle=color;c.lineWidth=n;c.stroke(new Path2D(path))}
function leaf(c,x,y,r,color,rot=0){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(r/10,r/10);c.fillStyle=color;c.fill(new Path2D('M0 0 Q-10-8 0-21 Q10-8 0 0Z'));c.restore()
}
// A small two-colour damask with a shot-silk ground. The pigments sit close
// together in value so the sheet reads as a wall behind the photographs.
function weave(c,w,h,dark,light){
 for(let y=0;y<h;y+=3)fill(c,0,y,w,.65,dark);
 for(let x=0;x<w;x+=4)fill(c,x,0,.65,h,light)
}
// Silk with an ogee lattice and a damasked pomegranate. Motifs align across bays.
const paper=paint(512,512,(c,w,h)=>{
 fill(c,0,0,w,h,'#38514f');
 const ground=grad(c,0,0,w,0,['#263a381a','#7591830b','#243f3f16','#6789800c','#263a381a']);fill(c,0,0,w,h,ground);
 c.lineCap='round';c.lineJoin='round';
 for(let row=-1;row<6;row++)for(let col=-1;col<6;col++){
  let x=128*col+(row%2)*64,y=128*row;c.save();c.translate(x,y);
  for(let m of [-1,1]){
   c.save();c.scale(m,1);
   stroke(c,'M0 -62 C5 -39 20 -43 35 -25 S44 6 63 0 M0 62 C5 39 20 43 35 25 S44 -6 63 0','#607069',1.45);
   stroke(c,'M0 29 Q-3 13 14 -2 C25 -16 29 -28 24 -30 C17 -37 13 -22 19 -23 Q24 -26 23 -29 M2 21 Q17 13 27 16 Q39 20 39 11 Q39 7 34 9','#748476',1.75);
   for(let j=0;j<3;j++){leaf(c,8+4*j,11-j*6,3.9,'#758677',.60+j*.22);leaf(c,10+4*j,8-j*6,3.6,'#62796c',-.9)}
   c.restore()
  }
  let p=new Path2D('M0 10 Q-16 0 -12 -16 Q-10 -22 -5 -21 L-8 -28 L-2 -25 L0 -32 L3 -25 L8 -28 L6 -21 Q13 -25 14 -13 Q15 -1 0 10Z');
  c.fillStyle='#667a6b';c.fill(p);c.strokeStyle='#839080';c.lineWidth=.8;c.stroke(p);
  for(let a=-1;a<=1;a++)for(let b=0;b<3;b++)fill(c,a*4-1,-13+b*4,1.4,1.4,'#a49b7b');
  c.restore()
 }
 weave(c,w,h,'#14242428','#d1d3bc0b');grain(c,w,h,11)
},1.45,1);
const roofTex=paint(512,512,(c,w,h)=>{
 fill(c,0,0,w,h,'#354447');
 // Each bay has fine paired pinstripes and a scattering of four-point stars.
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){let x=(i+.5)*128,y=(j+.5)*128;
  c.save();c.translate(x,y);
  stroke(c,'M0 -59 Q12 -32 39 -20 Q42 -7 53 0 Q39 8 38 19 Q12 33 0 59 Q-12 32 -39 20 Q-40 8 -53 0 Q-40 -8 -38 -19 Q-12 -32 0 -59Z','#55605a',1.1);
  for(let d=0;d<4;d++){c.rotate(Math.PI*.5);stroke(c,'M0 -14 Q1 -3 4 0 Q1 1 0 8','#9c8e6e',.95)}
  c.restore()
 }
 for(let i=0;i<1000;i++){let x=rand()*w,y=rand()*h;fill(c,x,y,.6+rand(),.7,'#ddd0ab4a')}
 grain(c,w,h,12)
},2,1);
const oak=paint(512,512,(c,w,h)=>{
 fill(c,0,0,w,h,'#654b38');
 for(let i=0;i<1150;i++){let y=rand()*h,a=(rand()-.5)*18;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(145,y+a,315,y-a*.7,512,y);ink(c,rand()>.62?'#cda17127':'#38272034',.3+rand()*2)}
 grain(c,w,h,9)
});
// A square repeat of interlocking 8:1 walnut slats. In the unrotated lattice,
// each cell belongs to exactly one horizontal or one vertical board.
const floorTex=paint(1024,1024,(c,w,h)=>{
 const a=16,mod=(v,n)=>(v%n+n)%n, tint=(v,q)=>'rgb('+[106+v,75+v*.83,52+v*.71].map(n=>Math.round(n+q))+')';
 function board(i,j,vert){
  let u=mod(i-j,64),v=mod(i+j,64),h0=(Math.imul(u+81,0x27d4eb2d)^Math.imul(v+19,0x7feb352d))>>>0;h0=Math.imul(h0^(h0>>>16),0x45d9f3b)>>>0;
  const rnd=()=>{h0=(Math.imul(h0,1664525)+1013904223)>>>0;return h0/4294967296};
  let value=-8+rnd()*31;c.save();c.transform(a,a,-a,a,a*(i-j),a*(i+j));if(vert){c.translate(1,0);c.rotate(Math.PI/2)}
  const g=c.createLinearGradient(0,0,1,1);g.addColorStop(0,tint(value,-4));g.addColorStop(.38,tint(value,2));g.addColorStop(1,tint(value,-1));fill(c,0,0,8.008,1.008,g);
  c.beginPath();c.rect(.021,.019,7.969,.958);c.clip();
  const widths=[.009,.012,.009,.018],grainInk=['#2119173f','#dbac6b22','#2d211f27','#e6bc911f'];
  for(let m=0;m<29;m++){
   const y=rnd(),dx=rnd()*5-.6,l=1+rnd()*4.6,curl=(rnd()-.5)*.13;
   c.beginPath();c.moveTo(dx,y);c.bezierCurveTo(dx+l*.32,y+curl,dx+l*.64,y-curl*.8,dx+l,y);ink(c,grainInk[m%4],widths[m%4]);
  }
  if(rnd()<.39){
   let at=rnd()*5+.4,foot=rnd()*.92+.04,k=1.6+rnd()*1.1;
   for(let j=0;j<5;j++){
    let g=j*.044+.015;c.beginPath();c.moveTo(at-.6,foot+g);c.bezierCurveTo(at-.20,foot+.022,at+.07,foot-g,at+.29,foot-g*.69);
    c.bezierCurveTo(at+.86,foot-g*.45,at+k*.81,foot+.037,at+k,foot-g*.1);ink(c,j%2?'#b99b743b':'#22192249',.011)
   }
  }
  fill(c,.022,.021,7.94,.016,'#d2ad7e67');fill(c,.020,.04,.026,.92,'#e9bf8c36');
  fill(c,0,.953,8,.037,'#32251e89');fill(c,7.923,.03,.052,.94,'#392b2679');c.restore()
 }
 fill(c,0,0,w,h,'#423227');
 for(let i=-6;i<70;i++)for(let j=-40;j<40;j++){let u=mod(i+j,16);if(u===0||u===8)board(i,j,u===8)}
 let g=c.createLinearGradient(0,0,w,0);for(const [pos,alpha] of [[0,.44],[.07,.18],[.25,0],[.76,0],[.94,.18],[1,.44]])g.addColorStop(pos,'rgba(27,20,20,'+alpha+')');fill(c,0,0,w,h,g);grain(c,w,h,10)
});
const runner=paint(640,1024,(c,w,h)=>{
 const claret='#702f39',ox='#452c31',madder='#92504e',russet='#b0765c',flax='#c29b70',leafG='#7a8068';
 fill(c,0,0,w,h,grad(c,0,0,w,0,['#552d34',claret,'#7c3541',claret,'#552d34']));c.lineCap='round';c.lineJoin='round';
 // The continuous twin borders carry alternately furled acanthus scrolls.
 for(const dir of [-1,1]){c.save();c.translate(dir===1?0:w,0);c.scale(dir,1);
  for(const [x,z,k] of [[0,6,ox],[7,3,flax],[15,50,'#353d3b'],[17,1.4,russet],[62,1.2,flax],[67,3,flax],[74,2,ox],[79,2.4,russet]])fill(c,x,0,z,h,k);
  for(let y=-64;y<h+64;y+=64){
   c.save();c.translate(40,y);if((y/64)%2)c.scale(-1,1);
   const vine='M-2 -33 C-19 -22 -17 -7 -1 -4 C16 -1 17 11 5 17 Q-2 20 -4 15 Q-5 11 -1 10 M-1 -4 Q-9 8 -3 18 Q2 28 2 33';
   stroke(c,vine,'#715c49',3.5);stroke(c,vine,flax,1.35);
   leaf(c,-5,-7,5,leafG,-.85);leaf(c,3,-2,4.6,russet,.70);leaf(c,-2,23,4.7,leafG,-.95);
   for(let j=0;j<5;j++){c.save();c.translate(1,9);c.rotate(j*Math.PI*.4);leaf(c,0,-.3,2.2,madder);c.restore()}fill(c,.2,8,1.8,1.8,flax);
   c.restore()
  }
  c.restore()
 }
 function medallion(y,sc=1){
  c.save();c.translate(320,y);c.scale(sc,sc);
  const rim='M0 -202 Q16 -168 51 -157 Q59 -132 89 -118 Q115 -107 143 -110 Q142 -88 174 -68 Q162 -38 195 0 Q162 38 174 68 Q142 88 143 110 Q115 107 89 118 Q59 132 51 157 Q16 168 0 202 Q-16 168 -51 157 Q-59 132 -89 118 Q-115 107 -143 110 Q-142 88 -174 68 Q-162 38 -195 0 Q-162 -38 -174 -68 Q-142 -88 -143 -110 Q-115 -107 -89 -118 Q-59 -132 -51 -157 Q-16 -168 0 -202Z';
  const r=new Path2D(rim);c.fillStyle='#733844';c.fill(r);stroke(c,rim,russet,3.1);
  c.save();c.scale(.95,.95);stroke(c,rim,'#af7558',1.9);c.restore();
  for(let i=0;i<8;i++){
   c.save();c.rotate(i*Math.PI/4);
   let q='M0 -30 Q-13 -51 -11 -80 C-10 -98 -19 -113 -37 -113 Q-56 -113 -50 -95 Q-47 -85 -38 -93 M-11 -68 C-31 -78 -47 -75 -53 -62 Q-56 -55 -48 -54 M0 -36 C11 -64 15 -87 3 -123 Q-3 -141 0 -157';
   stroke(c,q,madder,3);stroke(c,'M1 -57 Q11 -81 4 -105',russet,1.65);
   for(const [x,y,ang,n] of [[5,-104,.8,9],[4,-113,-.62,7],[-10,-81,-.8,6.5],[-22,-110,-.95,7],[-36,-72,-1.05,5]]){
    leaf(c,x,y,n,'#9f6256',ang)
   }
   c.restore()
  }
  for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);const p='M0 -8 Q-12 -17 -8 -28 Q-5 -36 0 -42 Q7 -34 8 -25 Q11 -17 0 -8Z';c.fillStyle=russet;c.fill(new Path2D(p));stroke(c,p,madder,1.4);c.restore()}
  c.beginPath();c.arc(0,0,7.6,0,Math.PI*2);c.fillStyle=flax;c.fill();c.restore()
 }
 medallion(512,1);for(const y of [0,1024])medallion(y,.44);
 for(let k=0;k<2;k++){c.save();c.translate(320,256+512*k);c.scale(1,k?1:-1);
  for(const dir of [-1,1]){c.save();c.scale(dir,1);stroke(c,'M0 -78 Q0 -37 56 -35 C98 -35 142 -54 160 -68 C177 -84 176 -99 168 -94 M55 -35 Q76 -20 100 -18 Q125 -16 126 -26',madder,2.4);
   for(let j=0;j<4;j++){let x=71+j*19;leaf(c,x,-38-j*3,6.5,russet,.95);leaf(c,x+6,-37-j*3,6,madder,2.11)}c.restore()}c.restore()
 }
 for(let i=0;i<3500;i++)fill(c,rand()*w,rand()*h,.75+rand()*3,.6,rand()>.52?'#f0c48c17':'#32151e24');
 weave(c,w,h,'#2a1c2125','#c89f7e14');grain(c,w,h,13)
});
const halo=paint(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,63);for(let [a,b] of [[0,1],[.18,.64],[.53,.19],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')');fill(c,0,0,w,h,g)});
const paneled=paint(1024,320,(c,w,h)=>{
 c.drawImage(oak.image,0,0,w,h);for(let i=0;i<6;i++){let x=6+i*169;fill(c,x,9,158,302,'#2a191b');fill(c,x+6,15,146,290,'#8b6d49');fill(c,x+8,17,142,286,'#402722');fill(c,x+13,22,132,276,grad(c,0,22,0,298,['#28171b','#523c32','#442821']));
 stroke(c,'M'+(x+20)+' 282 v-198 q0-27 59-48 q59 21 59 48 v198Z','#876e50',2);for(let j of [-1,1])leaf(c,x+79,99,9,'#946f4c',j*.63);leaf(c,x+79,95,10,'#a7845e');
 c.save();c.globalAlpha=.18;c.translate(x+15,273);c.rotate(-Math.PI/2);c.drawImage(oak.image,0,0,249,128);c.restore();
 }grain(c,w,h,18)
});
const frameTex=paint(512,640,(c,w,h)=>{
 fill(c,0,0,w,h,'#513322');
 for(let [d,l,k] of [[1,4,'#bc9254'],[7,2,'#e0b776'],[12,13,'#88582c'],[21,2,'#deb16e'],[26,4,'#402824'],[33,4,'#ce9f57'],[39,1,'#f4dba2']]){c.lineWidth=l;c.strokeStyle=k;c.strokeRect(d,d,w-2*d,h-2*d)}
 for(let i=0;i<54;i++){c.fillStyle='#b79b67';for(let v of [16,496]){c.beginPath();c.arc(v,29+i*11,2.5,0,7);c.fill()}if(i<42)for(let v of [16,624]){c.beginPath();c.arc(30+i*11,v,2.5,0,7);c.fill()}}
 for(let u of [1,-1])for(let v of [1,-1]){c.save();c.translate(u===1?0:w,v===1?0:h);c.scale(u,v);stroke(c,'M9 89 C65 10 19 23 92 10 M14 64 Q47 58 32 29 Q40 38 65 13','#f0cd86',3);leaf(c,35,35,12,'#d19b4e',-.8);c.restore()}for(let i=0;i<1000;i++){let x=rand()*w,y=rand()*h;if(Math.min(x,w-x,y,h-y)<40)fill(c,x,y,rand()*5+1,.6,rand()>.55?'#ecd6a156':'#49352c62')}grain(c,w,h,12)
});
