/* Three leaded lights. The evening landscape, enamelled tracery, crown and lead cames are drawn locally. */
function glassCanvas(seed=0){
  const cv=document.createElement('canvas');cv.width=660;cv.height=1200;
  const g=cv.getContext('2d');let state=(654121+seed*734321)>>>0;
  const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const pi=Math.PI,tau=2*pi;
  const fill=(p,v)=>{g.fillStyle=v;g.fill(p)},line=(p,v,w=1)=>{g.strokeStyle=v;g.lineWidth=w;g.stroke(p)};
  const path=d=>new Path2D(d),circle=(x,y,a)=>{const p=new Path2D();p.arc(x,y,a,0,tau);return p};
  const dot=(x,y,a,v)=>fill(circle(x,y,a),v);
  const rect=(x,y,w,h,v)=>{g.fillStyle=v;g.fillRect(x,y,w,h)};
  const grad=(a,list)=>{list.forEach(([n,c])=>a.addColorStop(n,c));return a};
  const vertical=(a,b,list)=>grad(g.createLinearGradient(0,a,0,b),list);
  function halo(x,y,R,v){dot(x,y,R,grad(g.createRadialGradient(x,y,0,x,y,R),[[0,v],[1,'rgba(142,233,255,0)']]))}
  const metal='#091927',copper='#b38c57',edge='#efe0a5',cool='#a4dddf';
  function lead(p,w=8,c=copper){line(p,metal,w+4);line(p,c,w);line(p,'#1f3543',w*.67);line(p,'#081523',w*.32)}
  const arch=d=>path('M'+d+' 1200V458 Q'+d+' '+(180+d*.8)+' 330 '+(d*1.24)+' Q'+(660-d)+' '+(180+d*.8)+' '+(660-d)+' 458V1200 Z');
  g.lineJoin='round';g.lineCap='round';g.save();g.clip(arch(0));
  rect(0,0,660,1200,vertical(0,1200,[[0,'#142945'],[.29,'#19314d'],[.47,'#1f517d'],[.62,'#499ab5'],[.76,'#b7ded7'],[1,'#153450']]));
  const mx=[185,456,149][seed%3],my=[656,603,752][seed%3];
  halo(mx,my,270,'#9aebffba');halo(mx,my,161,'#b2fcffca');
  function star(x,y,size,col){g.save();g.translate(x,y);g.scale(size,size);fill(path('M0 -1 Q.08 -.1 .7 0 Q.08 .1 0 1 Q-.08 .1 -.7 0 Q-.08 -.1 0 -1Z'),col);g.restore()}
  for(let i=0;i<418;i++){
    const x=r()*660,y=r()*790;
    dot(x,y,.3+r()*1.65,r()>.30?'#aef3ffad':'#fff1c6c9');
    if(i%17===0)star(x,y,3+r()*8,'#fff5d9');
  }
  for(let i=1;i<6;i++)line(circle(mx,my,44+i*i*2.35),'#e8fff53d',.9);
  dot(mx,my,43,'#fff7ca');dot(mx,my,40,'#fcffec');halo(mx,my,85,'#faffdf88');
  for(let i=0;i<78;i++){const a=r()*tau,rr=r()*32;dot(mx+Math.cos(a)*rr,my+Math.sin(a)*rr,r()*5,'#8cb6ce16')}
  for(let i=0;i<90;i++){
    let x=r()*755-60,y=675+r()*180;
    g.fillStyle=i%3===0?'rgba(223,255,235,.13)':'rgba(206,236,235,.06)';
    g.beginPath();g.ellipse(x,y,r()*126+18,1+r()*5,-.04,0,tau);g.fill()
  }
  function mountains(points,deep,lit,haze){
    const p=new Path2D();p.moveTo(-5,995);
    const ridge=[];
    for(let i=0;i<points.length-1;i++){
      let [x1,y1]=points[i],[x2,y2]=points[i+1];
      for(let x=x1;x<x2;x+=3){
        const y=y1+(y2-y1)*(x-x1)/(x2-x1)+(r()-.5)*7+Math.sin(x*.17)*1.8;
        p.lineTo(x,y);ridge.push([x,y]);
      }
    }
    p.lineTo(670,996);p.closePath();fill(p,vertical(680,974,[[0,deep],[1,haze]]));
    for(let j=1;j<ridge.length-2;j++){
      let [x,y]=ridge[j],k=ridge[j+1];if((mx<x?1:-1)*(k[1]-y)>0)continue;
      let f=r()*30+3;fill(path('M'+x+' '+y+' L'+k[0]+' '+k[1]+' l'+(mx<x?1:-1)*f*.44+' '+f+'Z'),lit);
    }
  }
  mountains([[-6,801],[76,736],[116,778],[224,817],[302,750],[339,767],[367,747],[432,788],[542,714],[599,756],[676,728]],'#34668e','#cdf5eea4','#b8e7df');
  mountains([[-8,768],[104,835],[247,867],[327,819],[387,787],[456,837],[595,797],[674,833]],'#244874','#b6e1d946','#70a8b5');
  const lake=951;
  rect(0,lake,660,249,vertical(lake,1200,[[0,'#70b9bd'],[.35,'#336d87'],[1,'#163451']]));
  rect(0,lake,660,249,grad(g.createLinearGradient(mx-98,0,mx+98,0),[[0,'#b0ffff00'],[.46,'#b8f4e65c'],[.5,'#fffed077'],[.54,'#b8f4e65c'],[1,'#b0ffff00']]));
  for(let i=0;i<495;i++){let y=lake+r()*222,x=i%2?r()*660:mx+(r()-.5)*(48+(y-lake)*.75);rect(x,y,2+r()*23,.4+r()*1.4,i%2?'#b4effa4d':'#ebffef81')}
  function fir(x,y,h,col){
    let p=new Path2D();p.moveTo(x,y-h);
    for(let k=1;k<=7;k++){p.lineTo(x+h*.022*k,y-h+h*.136*k);p.lineTo(x+h*.009*k,y-h+h*(.136*k-.043))}
    p.lineTo(x+h*.014,y);p.lineTo(x-h*.014,y);
    for(let k=7;k>=1;k--){p.lineTo(x-h*.009*k,y-h+h*(.136*k-.043));p.lineTo(x-h*.022*k,y-h+h*.136*k)}
    p.closePath();fill(p,col)
  }
  for(let i=0;i<4;i++){
    const ink=['#396582','#244d68','#17384e','#102938'][i];
    const point=x=>951+i*62-(1-i*.11)*Math.pow(Math.abs(x-290)/370,2)*183+Math.sin(x*.02+i)*16;
    let p=new Path2D();p.moveTo(-2,i===0?951:1200);
    for(let x=-2;x<671;x+=4){
      const y=point(x);if(y>950&&x>110&&x<350){p.lineTo(x,i===0?951:1200);continue}
      p.lineTo(x,y);fir(x,y+8,10+r()*(i*15+34),ink);
    }
    p.lineTo(675,i===0?951:1200);p.closePath();fill(p,ink)
  }
  g.save();if(seed%2){g.translate(660,0);g.scale(-1,1)}
  function tower(x,y,w,h){
    const z=y-h;rect(x-w/2,z,w,h,'#162f49');rect(x-w/2,z,w*.35,h,'#25475c');
    fill(path('M'+(x-w*.71)+' '+(z+1)+' L'+x+' '+(z-w*1.57)+' L'+(x+w*.71)+' '+(z+1)+'Z'),'#142743');
    line(path('M'+(x-w*.71)+' '+z+'L'+x+' '+(z-w*1.57)),cool,1.45);
    rect(x-1,z-w*1.9,2,w*.44,'#172d48');dot(x,z-w*1.9,1.6,edge);
    for(let j=8;j<h-6;j+=14)for(let q=-1;q<=1;q+=2)if(r()>.37){rect(x+q*w*.21-1.6,z+j,3.2,5,'#ffce83');halo(x+q*w*.21,z+j+2,8,'#ffcc6655')}
  }
  for(let i=0;i<13;i++){let x=412+9*i;fir(x,948-Math.sin(i*.27)*15,16+22*r(),'#234355')} 
  for(let x=360;x<590;x+=6){let y=951+(x-360)*.14;fir(x,y+12,12+r()*34,'#18384c')}
  g.restore();
  for(let x=0;x<660;x+=8){const h=25+r()*170*Math.pow(Math.abs(x-303)/330,1.7);fir(x,1186,h,'#0d273b')}
  // Lead seams cut the sky into pale lozenges. Keep the moon and the lake readable.
  for(let a=-7;a<9;a++)for(let b=0;b<7;b++){
    let x=40+b*98+(a%2)*49,y=my+82+a*82;
    let p=path('M'+x+' '+(y-82)+'l49 82-49 82-49-82Z');
    fill(p,r()>.5?'rgba(135,223,232,.053)':'rgba(9,57,100,.083)');
    line(p,'#0c304d67',1.7);dot(x,y-82,2.1,'#4b757f')
  }
  for(let i=0;i<11800;i++)rect(r()*660,r()*1200,.5+r()*1.4,r()*3,r()>.48?'#a7f2fa15':'#14223e1b');
  // Structural lancets, crown and sapphire edge binding.
  for(const [d,w,col] of [[2,33,metal],[16,5,copper],[23,9,'#315c70'],[28,2,cool],[34,7,metal],[38,2,edge]])line(arch(d),col,w);
  for(let flip=0;flip<2;flip++){
    g.save();if(flip){g.translate(660,0);g.scale(-1,1)}
    const bow=path('M40 1188V592 Q40 467 183 382 Q323 468 323 592V1188');
    lead(bow,12);line(path('M51 1176V596 Q51 475 183 398 Q311 483 311 596V1176'),cool,2);
    lead(path('M40 591Q50 439 155 303 Q93 343 36 478'),7);
    lead(path('M182 384 Q117 417 113 511 Q106 461 41 569'),6);
    lead(path('M182 384 Q244 424 248 511 Q262 461 321 569'),6);
    for(let y=523;y<1195;y+=63){dot(23,y,6,metal);dot(23,y,4,'#98d3d6')}
    for(let j=0;j<4;j++){
      let yy=1148-j*23;lead(path('M39 '+yy+' Q'+(62+j*7)+' 1148 '+(103+j*24)+' 1170'),4)
    }
    g.restore()
  }
  lead(path('M330 1172V412M330 46V172'),12);
  for(const x of [18,330,642])for(let y=565;y<1172;y+=131){
    fill(path('M'+x+' '+(y-15)+'l10 15-10 15-10-15Z'),metal);dot(x,y,5,copper);dot(x-1,y-1,2.4,edge)
  }
  for(let y of [720,962,1168]){line(path('M37 '+y+'H623'),metal,5);line(path('M37 '+(y-2)+'H623'),copper,1.3)}
  function gem(x,y,R,col){
    g.save();g.translate(x,y);g.scale(R,R);const p=path('M0 -1 L.65 0 0 1-.65 0Z');
    fill(p,col);line(p,metal,.29);line(p,edge,.09);fill(path('M0 -.81 L.4 -.04 0 .1Z'),'#fff8d782');g.restore()
  }
  for(let flip of [0,1]){
    g.save();if(flip){g.translate(660,0);g.scale(-1,1)}
    lead(path('M39 444 Q114 286 164 254 Q164 178 285 80 Q213 253 66 249 M84 280 Q120 246 156 282 M226 157 Q185 151 160 195'),6);
    gem(104,289,26,'#3a8daf');gem(171,193,15,'#b86545');gem(183,430,22,'#ab5436');gem(183,1167,17,'#a95035');gem(58,509,13,'#51c1c7');
    g.restore()
  }
  gem(330,89,36,'#c86435');
  function flower(x,y,R,n){
    g.save();g.translate(x,y);g.scale(R/150,R/150);fill(circle(0,0,151),'#15334a');
    for(let i=0;i<n;i++){
      g.rotate(tau/n);
      let p=path('M0 -12 Q-17 -49 -26 -87 Q-38 -137 0 -140 Q38 -137 26 -87 Q17 -49 0 -12Z');
      fill(p,i%2?'#409bb2':'#36628e');line(p,metal,6);line(p,cool,1.3);
      const q=path('M0 -35 C-16 -61-26 -87 0 -118 C26 -87 16 -61 0 -35Z');
      fill(q,i%2?'#80e1dc':'#5eafcc');line(q,'#162944',5);line(q,edge,1.25);
      line(path('M0 -39V-116'),metal,2.1);
      gem(0,-91,17,i%2?'#f3ad58':'#cd5a3e');
      g.save();g.rotate(pi/n);gem(0,-122,16,'#3b93b6');g.restore();
    }
    lead(circle(0,0,148),9);line(circle(0,0,140),cool,1.8);lead(circle(0,0,34),5);
    dot(0,0,30,'#e79559');dot(0,0,23,'#8b4337');
    for(let i=0;i<8;i++){g.rotate(pi/4);fill(path('M0 -2L-5 -11 0 -24 5 -11Z'),'#ffd897')}
    dot(0,0,8,'#fff4be');halo(0,0,54,'#ffe6a86a');g.restore()
  }

  // Narrow hand-painted enamel borders are inlaid alongside the two lights.
  for(let side of [-1,1]){
    g.save();if(side<0){g.translate(660,0);g.scale(-1,1)}
    const border=path('M40 1182V597 Q40 489 77 466 L86 468 Q63 512 63 593 V1182Z');
    fill(border,'#96a99b66');line(border,'#344955',2);
    for(let j=0;j<9;j++){
      let y=590+j*67;const twig=path('M45 '+(y-21)+' Q60 '+(y-10)+' 52 '+(y+6)+' Q42 '+(y+19)+' 58 '+(y+28));
      line(twig,'#55635c',3);line(twig,'#d1bc83',.88);gem(52,y-12,7.5,j%2?'#789ca3':'#ba8e61')
    }
    g.restore()
  }
  function aureole(x,y,rr,draw){
    g.save();g.translate(x,y);g.scale(rr/150,rr/150);
    fill(circle(0,0,151),'#425a68');lead(circle(0,0,150),9);lead(circle(0,0,138),4);
    line(circle(0,0,133),'#d3bea0',1.8);draw();
    for(let i=0;i<32;i++){let a=i*tau/32;dot(144*Math.cos(a),144*Math.sin(a),i%4===0?2.6:1.1,'#ddd5aa')}
    g.restore()
  }
  function shell(){
    // An enamelled scallop shell. Its radiating ribs belong only to the crown.
    for(let t=-5;t<5;t++){
     let a=t*pi/13-pi/2,b=a+pi/13,base=53,ry=154;
     const out=v=>[124*Math.cos(v),base+ry*Math.sin(v)];
     let [x1,y1]=out(a),[x2,y2]=out(b),[xm,ym]=out((a+b)/2);
     let p=new Path2D();p.moveTo(0,53);p.quadraticCurveTo(x1*.35,16,x1,y1);
     p.quadraticCurveTo(xm*1.095,ym-12,x2,y2);p.quadraticCurveTo(x2*.35,16,0,53);
     p.closePath();fill(p,['#83a7aa','#a0bbb4','#7997a2','#c1b69b'][(t+5)%4]);
     line(p,'#283b45',4);line(p,'#bfbb9c',1.05);
    }
    lead(path('M-100 68Q-48 17 0 53 Q45 19 100 68 Q65 87 0 71 Q-57 91 -100 68Z'),4);
    for(let y of [83,98,110])line(path('M-63 '+y+' Q-35 '+(y-10)+' 0 '+y+' Q35 '+(y+10)+' 63 '+y),'#bcbd9f',2.2);
    gem(0,55,16,'#c69c69')
  }
  function compass(){
    fill(circle(0,0,115),vertical(-120,120,[[0,'#627e8b'],[.55,'#59757b'],[1,'#afb5a1']]));
    lead(circle(0,0,119),5);line(circle(0,0,106),'#c0c6aa',2);
    for(let i=0;i<24;i++){
     g.save();g.rotate(i*tau/24);
     line(path(i%3?'M0 -119 V-109':'M0 -120 V-102'),i%3?'#344c57':'#dac89b',i%3?2:4);
     g.restore()
    }
    for(let i=0;i<8;i++){
      g.save();g.rotate(i*pi/4);let l=i%2?70:101;
      const pp=path('M0 -'+l+' L15 -13 L0 -3 L-15 -13Z');
      fill(pp,i%2?'#87a0a1':'#d3ba89');fill(path('M0 -'+l+'V-3L-15 -13Z'),i%2?'#577986':'#917959');
      lead(pp,3);g.restore()
    }
    lead(circle(0,0,15),3);dot(0,0,10,'#dbbd8d');dot(0,0,5,'#69574c')
  }
  if(seed%3===0)flower(330,270,150,10);
  else if(seed%3===1)aureole(330,270,151,shell);
  else aureole(330,270,151,compass);
  for(let x of [104,556]){if(seed%3===0)flower(x,371,36,6);else {lead(circle(x,371,35),5);gem(x,371,25,seed%3===1?'#9bb5ad':'#b99a71')}}

  lead(path('M39 1184H621'),16);
  g.restore();return cv;
}
