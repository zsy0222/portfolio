// Analytic visibility for the moving oil wick in the actual mitred corridor.
// Keep the original textures and direct diffuse/specular BRDF. No second lamp,
// wall overlays, six-face shadow passes, or per-frame traversal of the gallery.
function makeWickWallLighting(scene,light) {
 const shared={cmWick:{value:light.position},cmRange:{value:light.distance},
   cmN:{value:0},cmWalls:{value:Array.from({length:8},()=>new T.Vector4())}};
 const edge=(a,b)=>{const x=b.x-a.x,z=b.z-a.z;return {ax:a.x,az:a.z,x,z,len2:x*x+z*z,rank:0}};
 const walls=[];
 for(let i=0;i<angles.length;i++) for(const side of [-1,1])
   walls.push(edge(where(i*L,side*R),where((i+1)*L,side*R)));
 for(const s of [0,end])walls.push(edge(where(s,-R),where(s,+R)));
 const near=[],cache=V(Infinity,0,Infinity),pad=.4;
 function select(p) {
   if((cache.x-p.x)**2+(cache.z-p.z)**2<.28*.28) return;
   cache.copy(p);near.length=0;
   for(const w of walls) {
     const dx=p.x-w.ax,dz=p.z-w.az,u=cl((dx*w.x+dz*w.z)/w.len2,0,1);
     const distance2=(dx-u*w.x)**2+(dz-u*w.z)**2;
     if(distance2<(light.distance+pad)**2){w.rank=distance2;near.push(w);}
   }
   // With the current corridor width and 5.48 m throw there are at most
   // eight candidates, including the end walls. A stock point still lights
   // in third-party scenes that do not expose this shader hook.
   if(near.length>shared.cmWalls.value.length) near.sort((a,b)=>a.rank-b.rank);
   shared.cmN.value=Math.min(near.length,shared.cmWalls.value.length);
   for(let j=0;j<shared.cmN.value;j++){
     const w=near[j];shared.cmWalls.value[j].set(w.ax,w.az,w.x,w.z);
   }
 }
 const header=`varying vec3 cmReceiver; uniform vec3 cmWick; uniform float cmRange;
 uniform int cmN; uniform vec4 cmWalls[8]; uniform vec2 cmResponse;
 float cmCross(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
 float cmVisibility(vec2 ray,float dist){
   float v=1.;
   for(int j=0;j<8;j++){
     if(j>=cmN) break;
     vec4 w=cmWalls[j];vec2 oa=w.xy-cmWick.xz;
     float den=cmCross(ray,w.zw);
     if(abs(den)>.0002){
       float along=cmCross(oa,w.zw)/den,across=cmCross(oa,ray)/den;
       // The endpoint may be the receiving wall itself. Only an intervening
       // wall occludes. Its penumbra grows as the receiver recedes behind it.
       if(along>.002&&along<1.&&across>-.025&&across<1.025){
         float beyond=(1.-along)*dist;
         float narrow=mix(.0012,.013,smoothstep(.08,1.8,beyond));
         float edgeShade=smoothstep(-narrow,narrow,min(across,1.-across));
         v=min(v,1.-smoothstep(.022,.087,beyond)*edgeShade);
       }
     }
   }return v;
 }`;
 const branch=`getPointLightInfo( pointLight, geometryPosition, directLight );
   if(directLight.visible && abs(pointLight.distance-cmRange)<.001){
     vec3 ray=cmReceiver-cmWick;
     float d=max(length(ray),.003),h=ray.y/d;
     float wallFacing=1.-abs(dot(geometryNormal,viewMatrix[1].xyz));
     // The lit rail returns a warm wash onto the fabric immediately above it.
     // Horizontal distance keeps this rebound on the same side of the aisle.
     // Height opens the diagonal beam, then the hood cuts it before the vault.
     float planar=length(ray.xz);
     float lateral=(1.-smoothstep(1.72,3.27,planar))*(1.-smoothstep(2.18,3.66,ray.y));
     float gain=cmResponse.x*wallFacing*lateral;
     float oldAperture=1.-.29*smoothstep(.42,.93,h);
     float aperture=mix(oldAperture,1.-.19*smoothstep(.89,.995,h),clamp(gain,0.,1.));
     float nearWick=mix(.40,1.,smoothstep(.13,.63,d));
     vec3 returnTint=mix(vec3(1.),vec3(1.11,1.025,.71),clamp(gain,0.,1.));
     directLight.color*=returnTint*cmVisibility(ray.xz,d)*aperture*(1.+gain)*nearWick;
     if(cmResponse.y<1.) {
       // Only diminish the wick at the print, never the fixed picture light.
       float peak=max(directLight.color.r,max(directLight.color.g,directLight.color.b));
       directLight.color*=cmResponse.y/(1.+.42*peak);
     }
   }`;
 const chunk=T.ShaderChunk.lights_fragment_begin,anchor='getPointLightInfo( pointLight, geometryPosition, directLight );';
 const project='#include <project_vertex>';
 if(!chunk?.includes(anchor))return {update:()=>{},nearCount:()=>0};
 const lights=chunk.replace(anchor,branch),paper=new Set(arts.filter(Boolean).map(a=>a.face.material)),
         rig=new Set(),applied=new Set();
 doll.root.traverse(o=>{if(o.isMesh)rig.add(o.material)});
 light.userData.wickOcclusion='corridor-segments';
 function apply(material) {
   if(!material||applied.has(material)||!(material.isMeshLambertMaterial||material.isMeshPhongMaterial||material.isMeshStandardMaterial))return;
   applied.add(material);
   const original=material.onBeforeCompile,oldKey=material.customProgramCacheKey();
   // Deep-green wallpaper needs more local returning light than brass, while
   // the lamp's own metal, the traveller and the original prints retain their exposure.
   const surface=material===wallM?2.75:material===panelM?1.82:
     material===walnut?1.46:[trim,dark,bronze,gold,fieldBronze,panelBead,gilt].includes(material)?1.08:.46;
   const response={value:new T.Vector2(paper.has(material)||rig.has(material)?0:surface,paper.has(material)?.63:1.)};
   material.onBeforeCompile=function(s,r){
     original.call(this,s,r);
     if(!s.fragmentShader.includes('#include <lights_fragment_begin>')||!s.vertexShader.includes(project))return;
     Object.assign(s.uniforms,shared,{cmResponse:response});
     s.vertexShader='varying vec3 cmReceiver;\n'+s.vertexShader.replace(project,`
       vec4 cmP=vec4(transformed,1.);
       #ifdef USE_BATCHING
       cmP=batchingMatrix*cmP;
       #endif
       #ifdef USE_INSTANCING
       cmP=instanceMatrix*cmP;
       #endif
       cmReceiver=(modelMatrix*cmP).xyz;
       ${project}`);
     s.fragmentShader=header+'\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',lights);
   };
   material.customProgramCacheKey=()=>oldKey+'|oil-wick-walls-2';
   material.needsUpdate=true;
 }
 scene.traverse(o=>{if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(apply)});
 return {update:select,nearCount:()=>shared.cmN.value};
}
