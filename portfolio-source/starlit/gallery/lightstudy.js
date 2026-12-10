// Daylight filters through the actual coloured panes. One baked transmission
// map per window design, a soft penumbra on the walking surface, and one
// local fill light reused at the nearest opening. No per-window shadow maps.
const duskOpenings=[],duskPaneMaterials=new Map();
function vellumWindowLight(p,i,w,h,y){
 const kind=((i%3)+3)%3;
 let material=duskPaneMaterials.get(kind);
 if(!material){
   const cw=192,ch=352,pad=11,src=windows[kind].map.image;
   const buf=document.createElement('canvas');buf.width=cw;buf.height=ch;
   const g=buf.getContext('2d',{willReadFrequently:true});
   g.drawImage(src,pad,pad,cw-pad*2,ch-pad*2);
   const px=g.getImageData(0,0,cw,ch),rgba=px.data;
   for(let j=0;j<ch;j++){
     const t=j/ch;
     for(let k=0;k<cw;k++){
       const n=(j*cw+k)*4,r=rgba[n],gg=rgba[n+1],b=rgba[n+2],a=rgba[n+3]/255;
       if(!a)continue;
       const l=(.25*r+.54*gg+.21*b)/255;
       const tr=Math.min(1,Math.max(0,(l-.09)/.57));
       const amber=Math.max(0,(r-b)/120), side=k/cw;
       const v=(.085+.85*Math.pow(tr,1.08))*(.45+.48*t)*(1-.15*Math.abs(side*2-1));
       rgba[n]=Math.min(254,158+74*amber+26*l);rgba[n+1]=Math.min(242,189+27*l+7*amber);
       rgba[n+2]=Math.min(249,209+24*l-54*amber);rgba[n+3]=Math.round(255*a*v);
     }
   }
   g.putImageData(px,0,0);
   const tex=paint(cw,ch,(ctx)=>{
     // Two different penumbras retain the lead rosette while softening its edges.
     ctx.globalAlpha=.51;ctx.filter='blur(4.2px)';ctx.drawImage(buf,0,0);
     ctx.globalAlpha=.8;ctx.filter='blur(1.3px)';ctx.drawImage(buf,0,0);
   });
   tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=2;
   material=base(0xb9cad9,tex,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.164});
   duskPaneMaterials.set(kind,material);
 }
 const z0=.17+.40*y,z1=z0+h*(.99+.13*(1+Math.cos(i*1.7))),skew=-.21+.22*Math.cos(i*.6),drift=.79+.26*Math.sin(i*.71);
 const width=w*.60;
 const spill=flat(p,material,[-width+skew,.025,z0],[width+skew,.025,z0],[width+drift,.025,z1],[-width+drift,.025,z1]);
 spill.renderOrder=1;
 const sillLight=floorShade(p,.15+skew,.74,w*1.33,1.44,blueMask);sillLight.renderOrder=-1;
 p.updateWorldMatrix(true,false);
 duskOpenings.push(p.localToWorld(V(0,y+h*.56,.39)));
}
// Place cool fill towards the nearest glass rather than above the player's head.
// As the traveller passes between windows, a dim fill conceals the changeover.
function vellumFill(body,dt){
 if(!duskOpenings.length)return;
 let best=null,bestN=1e9,next=1e9;
 for(const v of duskOpenings){const n=((v.x-body.x)**2+(v.z-body.z)**2);if(n<bestN){next=bestN;bestN=n;best=v}else if(n<next)next=n}
 const n=Math.sqrt(bestN),w=cl((7.1-n)/4.0,0,1),separation=cl((Math.sqrt(next)-n)/1.13,0,1);
 rim.position.copy(best);rim.color.setHex(0xa6c2d4);rim.distance=5.05;rim.intensity=(.18+1.94*w*w)*(.14+.86*separation);
}
