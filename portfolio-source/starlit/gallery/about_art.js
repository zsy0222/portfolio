/* Embellishments belong to the profile only. The React archive remains its source of truth. */
window.cmAboutArt=function(root,api){
 if(!root||root.classList.contains('cm-bio'))return function(){};
 const intro=root.previousElementSibling?.matches('.about-intro')?root.previousElementSibling:root.parentElement?.querySelector('.about-intro');
 if(!intro)return function(){};
 const sections=Array.from(root.querySelectorAll(':scope > .about-archive-section')),
       headings=sections.map(s=>s.querySelector('.about-section-heading h2')),
       markup=String(intro.querySelector('.about-intro-mark')?.textContent||'S / Z').trim(),
       reduce=()=>api?.reduced?api.reduced():window.matchMedia('(prefers-reduced-motion: reduce)').matches,
       elem=(tag,cl,text)=>{const el=document.createElement(tag);if(cl)el.className=cl;if(text)el.textContent=text;return el};
 const originals=headings.map(h=>h?.getAttribute('tabindex'));headings.forEach(h=>h?.setAttribute('tabindex','-1'));
 root.classList.add('cm-bio');intro.classList.add('cm-bio-intro');
 // The bookplate is a new intaglio design derived from the site's existing S / Z.
 // All the lines are vectors; no external fonts or personal photographs are needed.
 let svg='';const ink=tag=>svg+=tag;
 ink('<svg class="bio-plate-ink" viewBox="0 0 286 202" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">');
 ink('<rect x="7" y="8" width="272" height="186" rx="1" stroke-width="1.4"/><rect x="11" y="12" width="264" height="178" stroke-width=".65"/><path d="M20 36V20h16m214 0h16v16m0 130v16h-16m-214 0H20v-16" stroke-width="1"/>');
 for(const [x,y,rot] of [[21,21,0],[265,21,90],[265,181,180],[21,181,270]]){
  ink('<g transform="translate('+x+' '+y+') rotate('+rot+')"><path d="M1 1q23 2 27 12-15 1-20-5 3 12 0 21Q1 19 1 1Z" stroke-width=".85"/><path d="m3 3 19 8m-19-8 5 19" stroke-width=".6"/><circle cx="15" cy="15" r="1.15" fill="currentColor" stroke="none"/></g>');
 }
 // The central medallion uses three different rose-engine curves.
 const T=Math.PI*2,pt=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
 for(const [rx,ry,amp,phase] of [[78,60,2.2,0],[76,58,2.3,.49],[73,56,1.85,.94]]){
  let d='';for(let i=0;i<=495;i++){
   const t=T*i/495,b=Math.sin(t*31+phase)*amp;
   d+=(i?'L':'M')+pt(143+(rx+b)*Math.cos(t),98+(ry+b)*Math.sin(t));
  }ink('<path d="'+d+'Z" stroke-width=".53"/>');
 }
 ink('<ellipse cx="143" cy="98" rx="69.2" ry="53.4" stroke-width="1.05"/><ellipse cx="143" cy="98" rx="65.7" ry="50.2" stroke-width=".47"/>');
 for(let j=0;j<100;j++){
  const t=j*T/100,v=j%5?1.2:2.7,rx=83,ry=64;ink('<path d="M'+pt(143+rx*Math.cos(t),98+ry*Math.sin(t))+'l'+pt(v*Math.cos(t),v*Math.sin(t))+'" stroke-width=".65"/>')
 }
 // An engraved sprig and its mirrored mate frame the shield. The fine lines
 // deliberately follow the leaf edges, as in a small end-grain bookplate.
 for(let s of [-1,1]){
  ink('<g transform="translate(143 99) scale('+s+' 1)"><path d="M62 47Q109 22 102-34" stroke-width="1.15"/><path d="M65 46Q110 16 103-32" opacity=".63" stroke-width=".55"/>');
  for(let j=0;j<7;j++){
   const x=[68,78,87,94,99,101,102][j],y=[43,36,26,13,-1,-14,-27][j],r=-38+j*6;
   ink('<g transform="translate('+x+' '+y+') rotate('+r+')"><path d="M0 0C-1-10 4-15 9-19c1 11-2 16-9 19ZM1-1q2-8 7-15M2-5l4-2m-2-2 3-2m-2-1 2-2M0 0c8-2 13-1 19 2-7 4-13 3-19-2Zm3 0 11 2" stroke-width=".72"/></g>')
  }
  ink('</g>')
 }
 ink('<g stroke-width=".86"><path d="M57 97H32m198 0h24m-117-78h12m-14 161h16"/><path d="m139 27 4-5 4 5-4 5Z m-1 141 4-5 4 5-4 5Z"/><circle cx="27" cy="97" r="1.3" fill="currentColor"/><circle cx="259" cy="97" r="1.3" fill="currentColor"/></g>');
 ink('<g fill="currentColor" stroke="none" font-family="Georgia,Times New Roman,serif" font-style="italic" font-weight="400"><text x="102" y="106" font-size="49">S</text><text x="145" y="124" font-size="46">Z</text></g><path d="M132 123 153 72" stroke-width="1.12"/><path d="M109 136q29 6 64-2" stroke-width=".63"/>');
 ink('<text x="143" y="75" text-anchor="middle" font-family="Georgia,serif" font-size="6" letter-spacing="2.3" fill="currentColor" stroke="none">EX LIBRIS</text></svg>');
 const plate=elem('button','bio-print');plate.type='button';plate.setAttribute('aria-label','拓印 '+markup+' 藏书章 · Press the bookplate');
 const plateface=elem('span','bio-print-face');plateface.innerHTML=svg;
 const support=elem('span','bio-print-caption');support.setAttribute('aria-hidden','true');support.append(elem('i','bio-plate-num','FIG. 01'),elem('span','bio-press-copy','Press to print'),elem('span','bio-press-zh','拓印'));
 plate.append(plateface,support);intro.append(plate);
 const pressStatus=elem('span','bio-sr-status');pressStatus.setAttribute('role','status');pressStatus.setAttribute('aria-live','polite');intro.append(pressStatus);
 let pull=null,captionTimer=0;
 function impress(){
   clearTimeout(captionTimer);pull?.cancel();pressStatus.textContent='Bookplate impression taken.';
   support.querySelector('.bio-press-copy').textContent='Impression taken';support.querySelector('.bio-press-zh').textContent='已拓印';
   if(!reduce()&&typeof plateface.animate==='function'){
    pull=plateface.animate([
     {transform:'translateY(1px) scale(.984) rotate(-1.2deg)',filter:'contrast(1.08)'},
     {transform:'translateY(-3px) scale(1.012) rotate(-1.65deg)',filter:'contrast(1.28)',offset:.36},
     {transform:'translateY(0) scale(1) rotate(-1.2deg)',filter:'contrast(1)'}
    ],{duration:610,easing:'cubic-bezier(.22,.65,.22,1)'});
   }
   captionTimer=setTimeout(()=>{support.querySelector('.bio-press-copy').textContent='Press to print';support.querySelector('.bio-press-zh').textContent='拓印';pressStatus.textContent=''},1450)
 }
 plate.addEventListener('click',impress);
 const contents=elem('nav','bio-contents');contents.setAttribute('aria-label','About chapters');
 const label=elem('div','bio-contents-label');label.append(elem('i','', '§'),elem('span','', 'Contents'));contents.append(label);
 const buttons=[];
 headings.forEach((h,i)=>{
  if(!h)return;const n=sections[i].querySelector('.about-section-heading>span')?.textContent?.trim()||String(i+1).padStart(2,'0');
  const b=elem('button','bio-chapter');b.type='button';const seq=elem('i','',n);seq.setAttribute('aria-hidden','true');
  b.append(seq,elem('span','',h.textContent.trim()));b.addEventListener('click',ev=>{
    // Keep focus and the same route, including when the chapter is opened by keyboard.
    if(ev.detail===0)h.focus({preventScroll:true});
    sections[i].scrollIntoView({behavior:reduce()?'auto':'smooth',block:'start'});
  });contents.append(b);buttons[i]=b;
 });root.prepend(contents);
 const rows=[...root.querySelectorAll('.archive-timeline-entry')], ledger=root.querySelector('.archive-timeline-phases');
 // Add light only to the actual incised curves, never to the text or the paper.
 const ns='http://www.w3.org/2000/svg',plateSvg=plateface.querySelector('svg'),makeSvg=(tag,attrs)=>{
   const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e
 };
 const steel=makeSvg('g',{id:'bio-copper-intaglio'});
 while(plateSvg.firstChild)steel.append(plateSvg.firstChild);
 const defs=makeSvg('defs',{}),thin=makeSvg('linearGradient',{id:'bio-copper-light',gradientUnits:'userSpaceOnUse',x1:'-46',x2:'46',y1:'0',y2:'0',gradientTransform:'translate(143 98) rotate(-23)'});
 [[0,0],[.31,0],[.49,.9],[.62,.74],[.80,.13],[1,0]].forEach(([off,strength])=>thin.append(makeSvg('stop',{offset:String(off),'stop-color':'white','stop-opacity':String(strength)})));
 const mask=makeSvg('mask',{id:'bio-copper-mask',x:0,y:0,width:286,height:202,maskUnits:'userSpaceOnUse'});mask.append(makeSvg('rect',{x:0,y:0,width:286,height:202,fill:'url(#bio-copper-light)'}));
 const glint=makeSvg('use',{href:'#bio-copper-intaglio',mask:'url(#bio-copper-mask)',class:'bio-burin-light','aria-hidden':'true'});
 defs.append(thin,mask);plateSvg.append(defs,steel,glint);
 let gleamFrame=0,pX=143,pY=98,lit=false;
 function updateGleam(){gleamFrame=0;thin.setAttribute('gradientTransform','translate('+pX.toFixed(1)+' '+pY.toFixed(1)+') rotate(-23)');plate.classList.toggle('bio-light-on',lit&&!reduce())}
 function setGleam(x,y,on){pX=x;pY=y;lit=on;if(!gleamFrame)gleamFrame=requestAnimationFrame(updateGleam)}
 function penMove(e){if(reduce()||e.pointerType==='touch')return;const r=plateSvg.getBoundingClientRect();if(r.width&&r.height)setGleam((e.clientX-r.left)*286/r.width,(e.clientY-r.top)*202/r.height,true)}
 const penLeave=()=>setGleam(143,98,false),keyLight=()=>{if(!reduce()&&plate.matches(':focus-visible'))setGleam(143,98,true)};
 plate.addEventListener('pointermove',penMove);plate.addEventListener('pointerleave',penLeave);plate.addEventListener('focus',keyLight);plate.addEventListener('blur',penLeave);
 // An actual register for the periods in the archive. Selecting a slot moves to its heading.
 const phaseData=ledger?[...ledger.querySelectorAll(':scope > .archive-timeline-phase')].map(p=>{
  const hh=p.querySelector('.archive-timeline-phase-heading h3'),date=p.querySelector('.archive-timeline-phase-heading time'),n=p.querySelector('.archive-timeline-phase-index');
  return {node:p,head:hh,name:hh?.textContent.trim(),period:date?.textContent.trim()||'',num:n?.textContent.trim()||''}
 }).filter(p=>p.name&&p.period):[];
 const phaseKeys=[],savedPhase=phaseData.map(p=>p.head.getAttribute('tabindex')),phaseGrid=elem('nav','bio-phase-grid'),caster=elem('div','bio-date-caster'),caseLabel=elem('div','bio-case-label'),caseDate=elem('span','bio-case-date'),dateA11y=elem('span','bio-index-sr');
 phaseGrid.setAttribute('aria-label','Timeline stages');caseDate.setAttribute('aria-hidden','true');caseLabel.append(elem('i','','§'),elem('span','','Date index'));caster.append(caseLabel,caseDate,dateA11y);
 const controls=elem('div','bio-phase-slots');phaseGrid.append(caster,controls);
 const heading=ledger?.closest('.about-timeline-section')?.querySelector('.about-section-heading');
 if(phaseData.length&&heading){heading.after(phaseGrid)}
 phaseData.forEach((p,i)=>{
  p.head.setAttribute('tabindex','-1');
  const a=elem('button','bio-phase-slot'),ord=elem('i','bio-slot-num',p.num);a.type='button';ord.setAttribute('aria-hidden','true');
  a.setAttribute('aria-label',p.name+', '+p.period);a.append(ord,elem('span','bio-slot-name',p.name));
  a.addEventListener('click',ev=>{
   selectStage(i,true);
   if(ev.detail===0)p.head.focus({preventScroll:true});
   p.node.scrollIntoView({block:'start',behavior:reduce()?'auto':'smooth'});
  });
  a.addEventListener('keydown',e=>{
    const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    const j=e.key==='Home'?0:e.key==='End'?phaseData.length-1:dx?Math.max(0,Math.min(phaseData.length-1,i+dx)):-1;
    if(j>=0){e.preventDefault();phaseKeys[j].focus()}
  });controls.append(a);phaseKeys.push(a)
 });
 let phaseCurrent=-1,currentDate='',rowCurrent=-1,rolling=[],hold=0;
 const typeCells=[];
 function cleanRoll(){rolling.forEach(a=>a.cancel());rolling=[]}
 function strikeDate(text,animate){
   if(text===currentDate)return;cleanRoll();const old=currentDate;currentDate=text;dateA11y.textContent=text;
   const size=Math.max(text.length,typeCells.length);
   for(let j=0;j<size;j++){
    let cell=typeCells[j];if(!cell){const slot=elem('span','bio-type-slot'),strip=elem('span','bio-type-shuttle'),before=elem('i','bio-prior-face'),next=elem('i','bio-next-face');
     strip.append(before,next);slot.append(strip);caseDate.append(slot);cell=typeCells[j]={slot,strip,before,next}}
    const to=text[j]||'',from=old[j]||'';cell.slot.hidden=!to;cell.slot.classList.toggle('bio-type-stop',/[.·–—\-]/.test(to));
    cell.before.textContent=from||'\u00a0';cell.next.textContent=to||'\u00a0';
    if(animate&&from!==to&&to&&!reduce()&&cell.strip.animate)rolling.push(cell.strip.animate([
      {transform:'translateY(0)',opacity:.66},{transform:'translateY(-49%)',offset:.83,opacity:1},{transform:'translateY(-50%)',opacity:1}
    ],{duration:300,delay:Math.min(j,13)*7,easing:'cubic-bezier(.22,.7,.34,1)',fill:'backwards'}));
   }
 }
 function selectStage(i,explicit=false){
   if(!phaseData[i])return;if(explicit)hold=performance.now()+500;
   if(i===phaseCurrent)return;const before=phaseCurrent;phaseCurrent=i;
   phaseKeys.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')});
   strikeDate(phaseData[i].period,before!==-1);
 }
 function registerRows(probe){
   if(!ledger||!phaseData.length)return;
   let pi=0;phaseData.forEach((p,i)=>{if(p.node.getBoundingClientRect().top<=probe)pi=i});
   if(performance.now()>=hold)selectStage(pi);
   if(!rows.length)return;
   // The active entry is marked in its date margin. Article copy keeps its own colour and place.
   const bound=ledger.getBoundingClientRect();let next=-1;
   if(bound.top<=probe+110&&bound.bottom>=probe-100){
    for(let i=0;i<rows.length;i++){if(rows[i].getBoundingClientRect().top<=probe+25)next=i;else break}
    if(next<0)next=0;
   }
   if(next===rowCurrent)return;if(rows[rowCurrent])rows[rowCurrent].classList.remove('bio-reading-date');rowCurrent=next;
   if(rows[next])rows[next].classList.add('bio-reading-date');
 }
 // A four-notch signature in the existing contents strip, sized to the actual headings.
 const notches=elem('span','bio-signature');notches.setAttribute('aria-hidden','true');notches.style.setProperty('--bio-notches',String(buttons.length||1));
 buttons.forEach(()=>notches.append(elem('i','bio-notch')));
 const clip=elem('b','bio-index-clasp');notches.append(clip);label.prepend(notches);
 const slotTo=i=>notches.style.setProperty('--bio-at',String(Math.max(0,i)));
 const handles=[];
 buttons.forEach((button,i)=>{const show=()=>slotTo(i),leave=()=>slotTo(last);button.addEventListener('pointerenter',show);button.addEventListener('pointerleave',leave);button.addEventListener('focus',show);button.addEventListener('blur',leave);handles.push([button,show,leave])});
 function clearRegister(){
  cleanRoll();cancelAnimationFrame(gleamFrame);plate.removeEventListener('pointermove',penMove);plate.removeEventListener('pointerleave',penLeave);plate.removeEventListener('focus',keyLight);plate.removeEventListener('blur',penLeave);
  handles.forEach(([b,show,leave])=>{b.removeEventListener('pointerenter',show);b.removeEventListener('pointerleave',leave);b.removeEventListener('focus',show);b.removeEventListener('blur',leave)});
  phaseData.forEach((p,i)=>{if(savedPhase[i]===null)p.head.removeAttribute('tabindex');else p.head.setAttribute('tabindex',savedPhase[i])});
  if(rows[rowCurrent])rows[rowCurrent].classList.remove('bio-reading-date');phaseGrid.remove();notches.remove()
 }

 let raf=0,last=-1,pct=-1;
 function work(){
  raf=0;let index=-1,probe=Math.min(innerHeight*.43,340);
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=probe)index=i});
  if(index!==last){last=index;slotTo(index);buttons.forEach((b,j)=>{if(j===index)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')})}
  registerRows(probe);if(reduce()){cleanRoll();if(lit)penLeave()}
  if(ledger){const r=ledger.getBoundingClientRect(),v=reduce()?100:Math.round(Math.max(0,Math.min(1,(innerHeight*.72-r.top)/Math.max(1,r.height)))*1000)/10;
   if(v!==pct){pct=v;ledger.style.setProperty('--bio-line-progress',String(v/100));ledger.style.setProperty('--bio-line-percent',v+'%')}}
 }
 const event=()=>{if(!raf)raf=requestAnimationFrame(work)};
 const obs=window.IntersectionObserver?new IntersectionObserver(es=>{
    es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('bio-inked');obs.unobserve(e.target)}})
 },{rootMargin:'0px 0px -8% 0px',threshold:.08}):null;
 for(const r of [...sections,...rows]){if(obs)obs.observe(r);else r.classList.add('bio-inked')}
 const mq=window.matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener?.('change',event);
 window.addEventListener('scroll',event,{passive:true});window.addEventListener('resize',event,{passive:true});work();
 return ()=>{
  clearRegister();cancelAnimationFrame(raf);clearTimeout(captionTimer);pull?.cancel();obs?.disconnect();window.removeEventListener('scroll',event);window.removeEventListener('resize',event);mq.removeEventListener?.('change',event);
  ledger?.style.removeProperty('--bio-line-percent');ledger?.style.removeProperty('--bio-line-progress');
  for(const r of [...sections,...rows])r.classList.remove('bio-inked');headings.forEach((h,i)=>{if(!h)return;if(originals[i]===null)h.removeAttribute('tabindex');else if(originals[i]!=null)h.setAttribute('tabindex',originals[i])});
  plate.removeEventListener('click',impress);plate.remove();pressStatus.remove();contents.remove();intro.classList.remove('cm-bio-intro');root.classList.remove('cm-bio')
 };
};
