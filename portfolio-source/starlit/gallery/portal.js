const trip=$('#trip'),movie=$('#plateImage'),strip=$('#film'),bookSelect=$('#changeBook');
const destinations=['wenzhou','hulunbuir','maanshan','qinghai-gansu','xian','nanjing','chongqing','wuxi','harbin','taiwan','malaysia'];
const english=['Wenzhou','Hulunbuir',"Ma'anshan",'Qinghai & Gansu','Xi’an','Nanjing','Chongqing','Wuxi','Harbin','Taiwan','Malaysia'];
const nameCN=['温州','呼伦贝尔','马鞍山','甘青环线','西安','南京','重庆','无锡','哈尔滨','台湾','马来西亚'];

const embedded=$('#books').textContent.trim()==='remote',cache=new Map();
const loupe=$('#paperLightbox'),loupeImg=$('#loupeImage'),leaves=$('.folio'),reducePaper=matchMedia('(prefers-reduced-motion: reduce)');
let bookId=-1,book=null,frameNo=0,kind='photos',gesture=null,zoomed=false,xy=[.5,.5],canRelock=false,turningPaper=null;
const padPrint=v=>String(v).padStart(2,'0');
const firstOfPair=n=>Math.trunc(n/2)*2;
const faces=[
 {button:$('#leftPhoto'),image:$('#leftImage'),mark:$('#leftPlateMark'),count:$('#leftCounter'),caption:$('#leftCaption'),empty:$('#leftEmpty')},
 {button:$('#rightPhoto'),image:movie,mark:$('#plateMark'),count:$('#counter'),caption:$('#plateCaption'),empty:$('#rightEmpty')}
];
let zoomReturn=null;
function activeFace(){return faces[kind==='photos'?frameNo%2:1]}
nameCN.forEach((n,i)=>bookSelect.add(new Option(n+(i===5?' · 海报':''),String(i))));
function paperRatio(img,node,variable){if(img.naturalWidth&&img.naturalHeight)node.style.setProperty(variable,String(img.naturalWidth/img.naturalHeight))}
for(const f of faces)f.image.addEventListener('load',()=>paperRatio(f.image,f.button.closest('.picStage'),'--print-ar'));
$('#coverArt').addEventListener('load',()=>paperRatio($('#coverArt'),$('.coverStage'),'--cover-ar'));
// Little folded landscapes are paper structures. They surround the untouched original print.
function drawInlay(i){
 const ridge=[1,3,6,8].includes(i),coast=[0,7,9,10].includes(i);
 const structure=ridge?
 '<path fill="#9aa997" d="m8 116 73-66 63 65z"/><path fill="#bcc5ac" d="m81 50 28 65H45z"/><path fill="#e2dac4" d="m81 50 13 29-14-5-12 9z"/><path fill="#b89375" d="m119 113 33-39 37 38z"/><path fill="#d4b79b" d="m152 74 4 39h-22z"/><path fill="#a8b7ad" d="m280 113 53-68 52 67z"/><path fill="#d8d6c4" d="m333 45 19 69h-42z"/><path fill="#94a899" d="m366 112 33-45 27 46z"/>':
 coast?
 '<path fill="#b7c5b8" d="m7 114 42-7 29-12 31 7 40 14z"/><path fill="#90a89e" d="m279 116 31-11 19-4 51 10 42 3z"/><path fill="#9b7961" d="m50 107 28 1 15-5-10 12-23-1z"/><path fill="#efe0bb" d="m68 105 13-49 1 48z"/><path fill="#c4a67b" d="m81 56 11 45-9 3z"/><path fill="#876f54" d="M80 53h2v56h-2z"/><path fill="#d7bb91" d="m355 106 9-30 9 27z"/><path fill="#8e7960" d="m349 107 29-5-10 10-13 1z"/><path fill="none" stroke="#698d81" stroke-width="1.3" d="m14 120 34-2 24 2 33-3m213 5 28-4 31 1 33-4"/>':
 '<path fill="#a6aea0" d="M12 115V95h14V78h16v24h10V65h15v20h11v12h13V77h12v36zm276-1v-16h19v-25h13v11h19v-24h19v42h14V85h10v19h26v11z"/><path fill="#c8bc9f" d="m49 71 11-15 10 14zM336 63l13-12 12 11z"/><path fill="#809789" d="m28 80 4 2v31h-4zm32-10 5 1v43h-5zm250 6 4 1v36h-4zm36-12 7 1v48h-7z"/><path stroke="#e3d7b7" stroke-width="2" d="M55 80v11m40-4v12m246-19v13m14-24v10"/>';
 const cedar='<path fill="#899b86" d="m4 115 11-29 8 27zm34-2 10-23 9 23zm333 2 11-29 13 24zm28-4 10-22 9 23z"/>';
 $('.paperInlay').innerHTML='<svg preserveAspectRatio="xMidYMax meet" viewBox="0 0 420 151" xmlns="http://www.w3.org/2000/svg"><g stroke-linejoin="round"><path fill="#ad9b7b" opacity=".30" d="m0 128 68-14 121 6 116-5 106 3 8 11-116 8-165-8-96 10z"/><path fill="#d8cbb0" d="m5 116 76-12 101 8 132-12 103 8-25 14-89 3-133-4-131 7z"/>'+structure+(ridge?cedar:'')+'<path fill="#c3b396" d="m4 116 60-4 61 4 50 1 55-5 47 1 77-4 60 4-9 7-55 4-91-1-77 3-92-4-64 6z"/><path fill="#e6dac0" d="m4 116 60-4 61 4 50 1-65 6-65-3zm226-4 47 1 77-4 60 4-80 4-55-1z"/><path fill="#a79170" d="m4 116 20 12-9-1zm106 7 65-6-5 7-46 2zm225-6 79-4-9 7-64 2z"/><path fill="none" stroke="#967f61" stroke-width="1.2" stroke-dasharray="4.2 3" d="m26 124 54-7 50 4 44-3m57-3 51 1 56 2 41-4"/><path fill="none" stroke="#dfb674" opacity=".68" stroke-width="1.1" d="m5 115 61-4 58 4m209 2 80-4"/></g></svg>';
}
function setDetail(on,x=.5,y=.5){
 zoomed=!!on;xy=[cl(x,0,1),cl(y,0,1)];
 loupe.classList.toggle('detail',zoomed);loupeImg.style.transformOrigin=xy.map(t=>t*100+'%').join(' ');
 $('#loupeZoom').setAttribute('aria-pressed',String(zoomed));$('#loupeZoom').textContent=zoomed?'还原全幅':'放大细看';
}
function zoomTo(on,opener=$('#zoom')){
 if(!on){if(loupe.open)loupe.close();return}
 const face=activeFace();if(!trip.open||face.button.hidden||!face.image.hasAttribute('src'))return;
 finishPaper();filmToggle(false);setDetail(false);syncLoupe();
 if(!loupe.open){zoomReturn=opener;loupe.showModal();$('#closeZoom').focus({preventScroll:true})}
}
function syncLoupe(){
 const face=activeFace(),src=face.image.getAttribute('src');
 if(src&&src!==loupeImg.getAttribute('src'))loupeImg.src=src;
 loupeImg.alt=face.image.alt;$('#loupeTitle').textContent=nameCN[bookId]+' · '+$('#leafKind').textContent;
 $('#loupeCounter').textContent=face.count.textContent;
}

function finishPaper(){if(!turningPaper)return;const q=turningPaper;turningPaper=null;if(q.anim)q.anim.cancel();q.nodes.forEach(n=>n.remove())}
function paperClone(side){const c=$(side).cloneNode(true);for(const n of c.querySelectorAll('[id]')){n.classList.add('fac-'+n.id);n.removeAttribute('id')}
 c.inert=true;c.setAttribute('aria-hidden','true');return c;
}
function paperTurn(previous,direction){
 finishPaper();if(reducePaper.matches||loupe.open||!Element.prototype.animate||!previous)return;
 const leaf=document.createElement('div'),front=document.createElement('div'),back=document.createElement('div');
 leaf.className='turnLeaf';leaf.setAttribute('aria-hidden','true');leaf.inert=true;front.className='turnSurface';back.className='turnSurface turnBack';
 const nodes=[leaf];if(direction<0){const under=document.createElement('div');under.className='turnUnder';under.setAttribute('aria-hidden','true');under.inert=true;under.append(previous.right);leaves.append(under);nodes.push(under)}
 front.append(direction>0?previous.right:paperClone('.recto'));back.append(direction>0?paperClone('.verso'):previous.left);leaf.append(front,back);leaves.append(leaf);
 const photoTurn=direction>0?[{transform:'rotateY(0deg)'},{transform:'rotateY(-74deg)',offset:.47},{transform:'rotateY(-179.95deg)'}]:[{transform:'rotateY(-179.95deg)'},{transform:'rotateY(-87deg)',offset:.54},{transform:'rotateY(0deg)'}];
 const anim=leaf.animate(photoTurn,{duration:510,easing:'cubic-bezier(.38,.04,.28,.99)',fill:'both'});turningPaper={anim,nodes};anim.onfinish=()=>{if(turningPaper?.anim===anim)finishPaper()};
}
reducePaper.addEventListener?.('change',()=>{if(reducePaper.matches)finishPaper()});
function moveButtons(total){
 const inPhotos=kind==='photos',first=firstOfPair(frameNo);
 for(const [id,shown,blocked] of [
  ['prevFrame',inPhotos&&total>2,first===0],['nextFrame',inPhotos&&total>2,first+2>=total],
  ['loupePrev',inPhotos&&total>1,frameNo===0],['loupeNext',inPhotos&&total>1,frameNo+1>=total]
 ]){const b=$('#'+id);b.hidden=!shown;b.disabled=!shown||blocked}
}
function showFace(face,{src=null,number=null,total=0,caption='',mark='',count='',active=false,empty=false}={}){
 const {button,image}=face;
 button.hidden=!src;button.disabled=!src;
 button.dataset.empty=String(!src);button.dataset.active=String(active);
 if(number===null)delete button.dataset.page;else button.dataset.page=String(number);
 button.closest('.picStage').dataset.empty=String(!src);face.empty.hidden=!empty;
 if(src){const alt=nameCN[bookId]+' · '+caption+(number!==null?' '+number+' / '+total:'');
  image.alt=alt;button.setAttribute('aria-label','全幅查看'+alt);
  if(image.getAttribute('src')!==src)image.src=src;
 }else{image.removeAttribute('src');image.alt='';button.removeAttribute('aria-label')}
 face.mark.textContent=mark;face.count.textContent=count;face.caption.textContent=caption&&src?nameCN[bookId]+' · '+caption:'';
}
function syncFilm(){
 if(kind!=='photos')return;
 const start=firstOfPair(frameNo);
 Array.from(strip.children).forEach((b,i)=>{
  const inSpread=i===start||i===start+1;
  b.dataset.inSpread=String(inSpread);
  if(i===frameNo)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
 });
 if(trip.classList.contains('showFilm')){const b=strip.children[frameNo];if(b)strip.scrollLeft=b.offsetLeft-(strip.clientWidth-b.offsetWidth)/2}
}
function photo(n,animate=true){
 const total=book?.photos?.length||0,hasPhoto=kind==='photos'&&total>0,was=firstOfPair(frameNo);
 const fresh=hasPhoto?cl(Number.isFinite(n)?Math.trunc(n):0,0,total-1):frameNo,start=firstOfPair(fresh),direction=Math.sign(start-was);
 const turn=hasPhoto&&animate&&direction&&!reducePaper.matches&&!loupe.open&&faces[0].image.hasAttribute('src');
 finishPaper();const oldFaces=turn?{right:paperClone('.recto'),left:direction<0?paperClone('.verso'):null}:null;
 if(hasPhoto){
  frameNo=fresh;
  for(let j=0;j<2;j++){
   const idx=start+j,num=idx+1;
   showFace(faces[j],idx<total?{src:book.photos[idx],number:num,total,caption:'摄影原片',mark:'PLATE '+padPrint(num),count:padPrint(num)+' / '+padPrint(total),active:idx===frameNo}:{empty:true});
  }
  $('#turnStatus').textContent=(start+1<total?padPrint(start+1)+' – '+padPrint(start+2):padPrint(start+1))+' / '+padPrint(total);
  $('#legend').textContent=nameCN[bookId]+' · '+(start+1<total?'第 '+(start+1)+'、'+(start+2)+' 页':'末页，第 '+(start+1)+' 页')+'，共 '+total+' 张实拍';
  syncFilm();
 }else if(kind==='ticket'||kind==='poster'){
  const ticket=kind==='ticket';
  showFace(faces[0]);
  showFace(faces[1],{src:ticket?book?.ticket:plates[bookId]?.src,caption:ticket?'旅行票根':'原版旅行海报',mark:ticket?'EPHEMERA':'AFFICHE',count:ticket?'Ticket':'Poster',active:true});
  $('#turnStatus').textContent='单幅资料';$('#legend').textContent=faces[1].image.alt;
 }
 moveButtons(total);
 if(loupe.open){setDetail(false);syncLoupe()}
 if(oldFaces)paperTurn(oldFaces,direction);
}
function turnSpread(step){
 if(kind!=='photos'||!book?.photos.length)return;
 const idx=firstOfPair(frameNo)+step*2;
 if(idx>=0&&idx<book.photos.length)photo(idx);
}

function changeKind(next){
 if(next==='poster'&&!plates[bookId]||next==='ticket'&&!book?.ticket||next==='photos'&&!book?.photos?.length)return;
 if(!['photos','ticket','poster'].includes(next))return;
 kind=next;trip.dataset.kind=next;finishPaper();filmToggle(false);$('#thumbnails').hidden=next!=='photos';strip.hidden=next!=='photos';
 for(const b of all('.tabs button[data-kind]')){b.hidden=b.dataset.kind==='poster'?!plates[bookId]:b.dataset.kind==='ticket'?!book?.ticket:!book?.photos?.length;b.setAttribute('aria-pressed',String(b.dataset.kind===kind))}
 $('#leafKind').textContent=next==='photos'?'实拍图版':next==='ticket'?'票根收藏':'海报收藏';photo(frameNo,false);
}
function mountBook(b){
 book=b;strip.replaceChildren();const cover=bookId===10?b?.ticket:plates[bookId]?.src;
 if(cover)$('#coverArt').src=cover;else $('#coverArt').removeAttribute('src');
 $('#coverArt').alt=nameCN[bookId]+(bookId===10?' · 票根':' · 原版旅行海报');
 $('#mini').setAttribute('aria-label','查看'+$('#coverArt').alt);$('#zoom').disabled=false;
 $('.coverStage').style.setProperty('--cover-ar',bookId===10?'1.7':'.75');frameNo=0;
 if(book)book.photos.forEach((src,n)=>{const b=document.createElement('button'),i=document.createElement('img');b.setAttribute('aria-label','查看第 '+(n+1)+' 张');i.loading='lazy';i.decoding='async';i.alt='';i.src=src;b.append(i);b.onclick=()=>{photo(n);filmToggle(false);$('#thumbnails').focus({preventScroll:true})};strip.append(b)});
 changeKind(book?.photos?.length?'photos':book?.ticket?'ticket':'poster')
}
function visit(i){
 if(!Number.isInteger(i)||i<0||i>=destinations.length)return;
 if(!trip.open){canRelock=document.pointerLockElement===view;if(canRelock)document.exitPointerLock();stopAll();resetMouse();state.goal=state.yaw;trip.showModal();$('#closeTrip').focus({preventScroll:true})}
 if(loupe.open){zoomReturn=null;loupe.close()}finishPaper();filmToggle(false);bookId=i;bookSelect.value=i;$('#place').textContent=nameCN[i];$('#enName').textContent=english[i];$('#volMark').textContent=$('#folioID').textContent=padPrint(i+1);drawInlay(i);
 if(i<10){seen.add(i);old=-1;approach(state.near)}
 if(i===5){mountBook(null);return}const key=destinations[i];
 if(!embedded){const row=all('script[data-archive="'+key+'"]'),local={name:nameCN[i],photos:row.filter(el=>el.dataset.asset==='photo').map(el=>el.textContent),ticket:row.find(el=>el.dataset.asset==='ticket')?.textContent};mountBook(local);return}
 if(cache.has(key)){mountBook(cache.get(key));return}
 book=null;frameNo=0;kind='loading';trip.dataset.kind=kind;$('#leafKind').textContent='正在载入';for(const f of faces)showFace(f,{empty:false});if(plates[i])$('#coverArt').src=plates[i].src;else $('#coverArt').removeAttribute('src');
 strip.replaceChildren();$('#counter').textContent='…';$('#legend').textContent=$('#plateCaption').textContent='正在翻开相册…';$('#turnStatus').textContent='';$('#plateMark').textContent='';$('#thumbnails').hidden=true;$('#zoom').disabled=true;for(const b of all('.tabs button[data-kind],.pagination .turn'))b.hidden=true;
 parent.postMessage({type:'vesper:album',key},'*')
}
addEventListener('message',e=>{const d=e.data;if(!embedded||e.source!==parent||d?.type!=='vesper:reply'||!destinations.includes(d.key)||!Array.isArray(d.book?.photos)||!d.book.photos.length)return;
 if(!cache.has(d.key)&&cache.size>1)cache.delete(cache.keys().next().value);cache.set(d.key,d.book);if(trip.open&&kind==='loading'&&book===null&&d.key===destinations[bookId])mountBook(d.book)});
bookSelect.onchange=()=>visit(Number(bookSelect.value));
all('.tabs button[data-kind]').forEach(b=>b.onclick=()=>{if(book||bookId===5)changeKind(b.dataset.kind)});
$('#closeTrip').onclick=()=>{trip.close();if(canRelock)lockMouse()};
trip.addEventListener('close',()=>{finishPaper();filmToggle(false);if(loupe.open)loupe.close();gesture=null;stopAll();resetMouse();if(state.focus<0)view.focus({preventScroll:true});else $('#exitLook').focus({preventScroll:true})});
loupe.addEventListener('close',()=>{
 setDetail(false);gesture=null;loupeImg.removeAttribute('src');const previous=zoomReturn;zoomReturn=null;
 if(trip.open&&previous){const target=faces.some(f=>f.button===previous)?activeFace().button:previous;
  (target?.isConnected&&!target.disabled&&!target.hidden?target:$('#zoom')).focus({preventScroll:true})}
});
$('#prevFrame').onclick=()=>turnSpread(-1);$('#nextFrame').onclick=()=>turnSpread(1);
$('#loupePrev').onclick=()=>photo(frameNo-1);$('#loupeNext').onclick=()=>photo(frameNo+1);
$('#zoom').onclick=()=>zoomTo(true,$('#zoom'));$('#closeZoom').onclick=()=>zoomTo(false);$('#loupeZoom').onclick=()=>setDetail(!zoomed);
function paperKeys(e){
 if(e.defaultPrevented||e.target===bookSelect||e.altKey||e.ctrlKey||e.metaKey||!book||kind!=='photos')return;
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();
 if(e.key==='Home'||e.key==='End'){photo(e.key==='Home'?0:book.photos.length-1);return}
 const step=e.key==='ArrowLeft'?-1:1;
 if(loupe.open)photo(frameNo+step);else turnSpread(step);
}
trip.addEventListener('keydown',paperKeys);loupe.addEventListener('keydown',paperKeys);
function bindFace(face){
 const button=face.button;let pending=null,skip=false;
 button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||button.disabled)return;filmToggle(false);skip=false;
  pending={id:e.pointerId,x:e.clientX,y:e.clientY};button.setPointerCapture(e.pointerId);
 });
 button.addEventListener('pointercancel',()=>{pending=null;skip=true});
 button.addEventListener('pointerup',e=>{
  if(!pending||pending.id!==e.pointerId)return;
  const dx=e.clientX-pending.x,dy=e.clientY-pending.y;pending=null;
  if(kind==='photos'&&Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.25){skip=true;turnSpread(-Math.sign(dx));return}
  skip=Math.hypot(dx,dy)>=8;
 });
 button.addEventListener('click',e=>{
  if(skip&&e.detail!==0){skip=false;return}
  if(button.disabled||!trip.open)return;
  if(kind==='photos'){const idx=Number(button.dataset.page)-1;if(!Number.isInteger(idx)||idx<0)return;photo(idx,false)}
  zoomTo(true,button);
 });
}
faces.forEach(bindFace);
loupeImg.onpointerdown=e=>{if(e.button!==0||!e.isPrimary||!loupeImg.hasAttribute('src'))return;
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,ox:xy[0],oy:xy[1]};loupeImg.setPointerCapture(e.pointerId)};
loupeImg.onpointermove=e=>{if(!gesture||e.pointerId!==gesture.id||!zoomed)return;const r=loupeImg.parentNode.getBoundingClientRect();
 setDetail(true,gesture.ox-(e.clientX-gesture.x)/Math.max(1,r.width),gesture.oy-(e.clientY-gesture.y)/Math.max(1,r.height))};
loupeImg.onpointercancel=()=>gesture=null;loupeImg.onpointerup=e=>{if(!gesture||gesture.id!==e.pointerId)return;
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
 if(!zoomed&&kind==='photos'&&Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.25){photo(frameNo-Math.sign(dx));return}
 if(Math.hypot(dx,dy)<8){const r=loupeImg.parentNode.getBoundingClientRect();setDetail(!zoomed,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
};

function filmToggle(on){trip.classList.toggle('showFilm',on);$('#thumbnails').setAttribute('aria-expanded',String(on));$('#thumbnails').textContent=on?'收起底片':'底片';
 if(on){const b=strip.children[frameNo];if(b)strip.scrollLeft=b.offsetLeft-strip.clientWidth/2+b.offsetWidth/2}}
$('#thumbnails').onclick=()=>filmToggle(!trip.classList.contains('showFilm'));
$('#mini').onclick=()=>{const dest=bookId===10?'ticket':'poster';if(kind===dest)zoomTo(true);else if(book||bookId===5)changeKind(dest)};

