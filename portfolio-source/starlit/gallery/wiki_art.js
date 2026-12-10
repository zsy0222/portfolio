/* The original app owns the links, locked rows, headings and expandable guides. */
window.cmWikiArt=function(root,api){
  if(!root || !root.matches('.wiki-index-page') || root.querySelector('.cm-wiki-register'))return ()=>{};
  const groups=Array.from(root.querySelectorAll('.wiki-subject-group'));
  const section=groups[0]?.closest('.knowledge-section'),intro=root.querySelector('.knowledge-intro');
  if(!section || !intro)return ()=>{};
  const created=[],undo=[],records=[],doc=root.ownerDocument,win=doc.defaultView;
  const el=(tag,cl,txt)=>{const node=doc.createElement(tag);if(cl)node.className=cl;if(txt)node.textContent=txt;return node};
  const addClass=(node,cl)=>{if(!node.classList.contains(cl)){node.classList.add(cl);undo.push(()=>node.classList.remove(cl))}};
  const attach=(parent,node,before=null)=>{parent.insertBefore(node,before);created.push(node)};
  const reduced=()=>api?.reduced?.() ?? win.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const plate=el('figure','cm-wiki-plate');
  plate.setAttribute('aria-hidden','true');
  plate.innerHTML=`<svg width="260" height="222" viewBox="0 0 260 222" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <g stroke="currentColor" stroke-width=".8" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g opacity=".56">
        <path d="M20 28h8m-4-4v8 M223 28h8m-4-4v8 M20 177h8m-4-4v8 M223 177h8m-4-4v8"/>
        <path stroke-dasharray="3 4" d="M15 150h226M139 13v168"/>
        <path d="M29 177h195"/>
        <path d="M46 174v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6m12-6v6"/>
        <path d="M80 162v-22m118 22v-22 M131 111h16m-8-8v16"/>
      </g>
      <g opacity=".72">
        <circle class="cm-wi-drawing" pathLength="1" cx="139" cy="105" r="72.8"/>
        <path class="cm-wi-drawing" pathLength="1" d="M64.7 156.5A91 91 0 0 1 100 30"/>
        <path class="cm-wi-drawing" pathLength="1" d="M62 143A90 90 0 0 0 212 158"/>
      </g>
      <path class="cm-wi-lead" opacity=".75" d="M80 150l59-98 59 98zM80 150l59-45 59 45" stroke-width=".65"/>
      <g class="cm-wi-etched">
        <path d="M135 51l4-3 5 3-48 82-6 7-9 10 6-14 2-8z M144 51l-4-4-6 4 48 81 6 8 10 10-6-14-2-8z"/>
        <path d="M135.5 56l-44 75m51-75 44 75m-99 4 7 3m89 0 7-3" stroke-width=".75"/>
        <path d="M137 46l.2-17q2.8-3 5 .2l-.3 16z"/>
        <path d="M137 31h5m-5 3h5m-5 3h5m-5 3h5" stroke-width=".6"/>
        <circle cx="139.5" cy="50" r="7"/><circle cx="139.5" cy="50" r="4"/>
        <path d="M137 52l5-4" stroke-width="1.3"/>
        <path d="M114 91q26 7 50-1l1 2q-26 9-52 1z"/>
        <path d="M138 90l3-.5.6 7-3 .5z"/>
      </g>
      <g class="cm-wi-lead" stroke-width="1.4"><path d="M77.1 150h6m-3-3v6M195.1 150h6m-3-3v6"/></g>
    </g>
    <g><text x="30" y="22">PL. I</text><text x="68" y="161" class="cm-wi-cap">a</text>
    <text x="203" y="161" class="cm-wi-cap">b</text><text x="145" y="109" class="cm-wi-cap">o</text>
    <text x="129" y="197" text-anchor="middle" class="cm-wi-cap">Fig. 1. — A pair of dividers.</text></g>
  </svg>`;
  attach(intro,plate);
  const nav=el('nav','cm-wiki-register'),caption=el('span','cm-wiki-register-title','学科索引'),tabs=el('div','cm-wiki-tabs');
  nav.setAttribute('aria-label','跳到学科');nav.append(caption,tabs);
  attach(section,nav,section.firstChild);addClass(section,'cm-wiki-section');
  const folios=['I','II','III','IV','V'];
  // This folded slip stays in the folio's outside margin. The original title,
  // focus target, chapter contents and their geometry all remain unchanged.
  let destination=null,waiting=null,stampTimer=0,flourish=[];
  const stopStamp=()=>{
    if(stampTimer)win.clearTimeout(stampTimer);
    stampTimer=0;for(const anim of flourish)anim.cancel();flourish=[];
  };
  const showStamp=()=>{
    if(!waiting)return;
    stopStamp();
    const r=waiting;waiting=null;r.slip.hidden=false;
    r.folio.setAttribute('data-cm-mark','filed');
    if(reduced()||!r.slip.animate)return;
    flourish.push(r.slip.animate([
      {opacity:0,transform:'perspective(110px) translate(-4px,-8px) rotateX(-66deg) rotateZ(-7deg)'},
      {opacity:1,transform:'perspective(110px) translate(0px,1px) rotateX(7deg) rotateZ(1deg)',offset:.72},
      {opacity:1,transform:'none'}
    ],{duration:500,easing:'cubic-bezier(.18,.66,.31,1)'}));
    const stitches=r.slip.querySelector('.cm-wiki-slip-ink');
    if(stitches?.animate)flourish.push(stitches.animate([
      {strokeDashoffset:1,opacity:.2},{strokeDashoffset:0,opacity:1}
    ],{duration:310,delay:140,fill:'backwards',easing:'ease-out'}));
  };
  function mark(r){
    stopStamp();
    if(destination){destination.slip.hidden=true;destination.folio.removeAttribute('data-cm-mark')}
    destination=waiting=r;r.folio.setAttribute('data-cm-mark','waiting');
    if(reduced()){showStamp();return}
    // Start after the heading enters the reading area, so a long native
    // scroll doesn't spend the animation on a chapter still offscreen.
    stampTimer=win.setTimeout(showStamp,950);schedule();
  }
  for(const group of groups){
    const subject=group.parentElement,heading=subject.children[0],language=subject.children[1];
    if(!heading || !language || heading===group || language===group)continue;
    const ordinal=folios[records.length]||String(records.length+1);
    const original=heading.getAttribute('tabindex');
    heading.tabIndex=-1;
    undo.push(()=>{if(original===null)heading.removeAttribute('tabindex');else heading.setAttribute('tabindex',original)});
    addClass(subject,'cm-wiki-subject');addClass(heading,'cm-wiki-heading');addClass(language,'cm-wiki-language');
    const folio=el('span','cm-wiki-folio',ordinal);folio.setAttribute('aria-hidden','true');attach(subject,folio);
    const zh=language.textContent.split('·')[0].trim();
    const tab=el('button'),tabNumber=el('small','',ordinal),tabName=el('span','',zh);
    tab.type='button';tabNumber.setAttribute('aria-hidden','true');tab.append(tabNumber,tabName);tabs.append(tab);
    tab.setAttribute('aria-label','跳到 '+zh+' · '+heading.textContent.trim());
    const slip=el('span','cm-wiki-page-slip');
    slip.hidden=true;slip.setAttribute('aria-hidden','true');
    slip.innerHTML=`<svg width="23" height="33" viewBox="0 0 23 33" focusable="false" aria-hidden="true">
      <path class="cm-wiki-slip-shadow" d="M3.8 3.7l16-1.1.4 26.6-6.9-4.7-7.2 5.9z"/>
      <path class="cm-wiki-slip-face" d="M3 2.5L19 1.3l-.6 26.4-6.7-5L4.6 28z"/>
      <path class="cm-wiki-slip-back" d="M3 2.5L19 1.3l-2.1 4.5L2.3 6.9z"/>
      <path class="cm-wiki-slip-edge" d="M2.7 6.8l14.1-1m1.6.2-.6 19.5"/>
      <path class="cm-wiki-slip-ink" pathLength="1" d="M7 10.2l7.4-.6m-7.1 3.4 5.8-.4m-5.5 3.1 3.4-.2"/>
    </svg>`;folio.append(slip);
    const record={group,heading,folio,tab,slip,value:null};
    const jump=()=>{
      heading.focus({preventScroll:true});
      heading.scrollIntoView({behavior:reduced()?'instant':'smooth',block:'start'});
      mark(record);
    };
    tab.addEventListener('click',jump);undo.push(()=>tab.removeEventListener('click',jump));
    records.push(record);
  }
  api?.reveal?.(records.map(r=>r.folio));
  let pending=0,disposed=false;
  const update=()=>{
    pending=0;if(disposed||!root.isConnected)return;
    const top=Math.max(76,Math.min(195,win.innerHeight*.29)),sight=win.innerHeight*.75,staticLine=reduced();
    let current=-1;
    for(let i=0;i<records.length;i++){
      const r=records[i],box=r.group.getBoundingClientRect(),h=r.heading.getBoundingClientRect();
      if(h.top<=top && box.bottom>=top)current=i;
      if(waiting===r&&h.bottom>=0&&h.top<=win.innerHeight*.46)showStamp();
      // Progress is tied to the current discipline rather than the scroll height of the whole page.
      const amount=staticLine?1:Math.max(0,Math.min(1,(sight-box.top)/Math.max(box.height,1)));
      const quant=Math.round(amount*500)/500;
      if(quant!==r.value){r.group.style.setProperty('--cm-wi-read',String(quant));r.value=quant}
    }
    for(let i=0;i<records.length;i++){
      const tab=records[i].tab;
      if(i===current){if(!tab.hasAttribute('aria-current'))tab.setAttribute('aria-current','location')}
      else if(tab.hasAttribute('aria-current'))tab.removeAttribute('aria-current');
    }
  };
  const schedule=()=>{if(!pending && !disposed)pending=win.requestAnimationFrame(update)};
  win.addEventListener('scroll',schedule,{passive:true});win.addEventListener('resize',schedule,{passive:true});
  const observer=win.ResizeObserver?new win.ResizeObserver(schedule):null;observer?.observe(section);
  const motion=win.matchMedia('(prefers-reduced-motion:reduce)');
  const motionChange=()=>{if(reduced()){stopStamp();if(waiting)showStamp()}schedule()};
  motion.addEventListener?.('change',motionChange);
  update();
  return ()=>{
    disposed=true;win.removeEventListener('scroll',schedule);win.removeEventListener('resize',schedule);
    stopStamp();waiting=destination=null;motion.removeEventListener?.('change',motionChange);if(pending)win.cancelAnimationFrame(pending);observer?.disconnect();
    records.forEach(r=>r.group.style.removeProperty('--cm-wi-read'));
    created.forEach(n=>n.remove());undo.reverse().forEach(fn=>fn());
  };
};
