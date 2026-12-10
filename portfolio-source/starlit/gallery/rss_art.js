// A local press-wire engraving. The portfolio's own React controls keep ownership
// of the feed URL, clipboard write, failure message and all outbound links.
window.cmRSSArt = function (root, api) {
  const intro = root.querySelector(':scope > .knowledge-intro');
  const feed = root.querySelector('.rss-feed-surface');
  if (!intro || !feed) return () => {};
  root.classList.add('cm-rss-art');
  const figure = document.createElement('figure');
  figure.className = 'cm-rss-plate';
  figure.setAttribute('aria-hidden', 'true');
  window.cmRSSArt.serial = (window.cmRSSArt.serial || 0) + 1;
  const prefix = 'cm-register-' + window.cmRSSArt.serial + '-';
  const line = (x1,y1,x2,y2) => '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'"/>';
  const loops = (count,cb) => Array.from({length:count}, (_,i)=>cb(i)).join('');
  function wheel(cx,cy,r,main) {
    // Paired rims, pierced spokes and a turned brass axle.
    return '<g transform="translate('+cx+' '+cy+')"><g class="'+(main?'cm-rss-wheel':'')+'">'+
      '<circle r="'+r+'" class="rs-blank"/><circle r="'+(r-3)+'"/><circle r="'+(r-6)+'" class="rs-fine"/>'+
      '<circle r="'+(r-9)+'" class="rs-fine" stroke-dasharray="1.2 2.2"/>'+
      '<circle r="'+(r-12)+'" class="rs-dark"/>'+
      loops(8, i=>'<g transform="rotate('+i*45+')"><path d="M-3 -8 L-5 -'+(r-13)+' Q-2 -'+(r-16)+' 3 -'+(r-13)+' L3 -8Z" class="rs-blank"/>'+
             '<path d="M0 -10L-1 -'+(r-14)+'" class="rs-fine"/></g>')+
      '<circle r="10" class="rs-blank"/><circle r="7" class="rs-metal"/><circle r="3" class="rs-dark"/>'+
      '<path d="M-1 3L1 -3" class="rs-blank"/></g></g>';
  }
  const etch = 'url(#'+prefix+'etch)', mesh='url(#'+prefix+'mesh)';
  const hatch = '<defs><pattern id="'+prefix+'etch" patternUnits="userSpaceOnUse" width="4" height="4">'+
    '<path d="M-1 1l2 -2M0 4l4 -4M3 5l2 -2" class="rs-pattern"/></pattern>'+
    '<pattern id="'+prefix+'mesh" patternUnits="userSpaceOnUse" width="6" height="6">'+
    '<path d="M0 6l6 -6M-1 1l2 -2M5 7l2 -2M3 1l2 2" class="rs-pattern"/></pattern></defs>';
  figure.innerHTML = '<div class="cm-rss-plate-cap"><span>FIG. 01</span><span>TELEGRAPHY</span></div>'+
   '<svg viewBox="0 0 430 264" preserveAspectRatio="xMidYMid meet" focusable="false">'+hatch+
   '<g class="rs-guide" fill="none"><path d="M21 212H408M21 228H181m61 0h146M73 35v134M277 28v37" stroke-dasharray="2 5"/>'+
   '<path d="M50 135A75 75 0 0 1 173 48M285 40H351l14 14M119 34V23h38M324 95h35l11 -15h24"/>'+
   '<circle cx="285" cy="40" r="2"/><circle cx="324" cy="95" r="2"/></g>'+
   '<g class="rs-numbers" fill="currentColor"><text x="369" y="58">II</text><text x="159" y="25">I</text><text x="398" y="82">III</text></g>'+
   '<g class="rs-lines" stroke-linejoin="round" stroke-linecap="round">'+
   // Soft cast shadow in ink, engraved in horizontal strokes.
   '<g class="rs-shadow">'+loops(9,i=>line(31+Math.abs(i-4)*11,218+i,385-Math.abs(i-5)*16,218+i))+'</g>'+
   // Plinth with inset timber moulding, dovetailed ends and visible feet.
   '<path d="M34 199l28 -13h280l30 8v16l-27 11H62l-28 -7Z" class="rs-blank"/>'+
   '<path d="M34 199l28 7h283l27 -12M62 206v15M345 206v15"/>'+
   '<path d="M38 204l23 6v7l-23 -6Zm28 6h275v6H66Zm283 -1 18 -7v5l-18 8Z" fill="'+etch+'"/>'+
   '<path d="M49 216v5l10 3h11v-3m263 0v3h13l8-4v-4" class="rs-dark"/>'+
   // Iron bed and two A-frame bearings.
   '<path d="M65 190l16 -7h228l25 7v6l-13 6H79l-14 -5Z" class="rs-blank"/>'+
   '<path d="M65 190l15 5h239l15 -5m-254 5v6m239 -6v7"/>'+
   '<path d="M85 186l28 -85h28l28 85Zm15 0h52l-17 -57h-13Z" fill="'+mesh+'"/>'+
   '<path d="M94 185l27 -82m17 1 24 82"/>'+
   // Slightly-offset backing rim gives the actual reel some depth.
   '<g class="rs-lines"><circle cx="133" cy="99" r="51" fill="'+mesh+'"/>'+
   wheel(125,103,50,true)+'</g>'+
   // Clockwork register housing, round window and winding crank.
   '<path d="M169 183v-49l12-16h73l16 12v53l-13 8h-77Z" class="rs-blank"/>'+
   '<path d="M169 134l12 6h71l18 -10M252 140v48M181 140v47M172 151v27m4 -34v36"/>'+
   '<path d="M185 144h62v38h-62Z" fill="'+etch+'"/>'+
   '<circle cx="216" cy="162" r="17" class="rs-blank"/><circle cx="216" cy="162" r="13"/>'+
   loops(10,i=>'<path transform="rotate('+i*36+' 216 162)" d="M216 151v2.5" class="rs-fine"/>')+
   '<path d="M216 162l7 -6" class="rs-copper"/><circle cx="216" cy="162" r="2" class="rs-dark"/>'+
   // Pinch rollers, brass bracket, paper route, winding handle.
   '<path d="M252 184l18 -83h19l13 82-9 3-10 -67h-7l-14 68Z" fill="'+mesh+'"/>'+
   '<path d="M276 109h25l8 6-6 8h-26Zm-9 45h29l7 8-6 8h-34Z" class="rs-blank"/>'+
   wheel(285,101,17,false)+wheel(282,148,15,false)+
   '<path d="M125 54C165 52 209 64 241 74l48 13c11 4 16 12 9 22l-13 18-3-3 13-18c4-6 2-12-6-15l-49-13c-32-9-75-21-116-20Z" class="rs-ribbon"/>'+
   '<path d="M124 58C165 57 210 69 240 78l48 13c8 3 10 9 6 15l-11 17" class="rs-fine"/>'+
   '<path d="M288 129c17 5 28 -14 47 -12 20 1 17 19 43 18l21 -3v14l-20 3c-28 2 -28 -17 -45 -18 -17-1 -30 18 -47 12Z" class="rs-blank"/>'+
   '<path d="M291 136c17 4 29 -15 44 -12 21 0 18 18 44 18l19 -3" class="cm-rss-strip rs-copper" stroke-dasharray="6 3 1 3 2 4"/>'+
   '<path d="M255 155l15 -5 12 8 15 -6" class="rs-heavy"/><path d="M291 153l12 -5" class="rs-copper" stroke-width="5"/>'+
   // Twinned electromagnet coils, armature and contact posts.
   '<path d="M195 119V99h7v20m23 0V96h8v23M193 100l6 -6h34l4 4" class="rs-blank"/>'+
   '<path d="M185 110v-19l5 -4h17l5 4v19l-4 6h-18ZM215 109V90l5 -4h17l5 4v19l-4 6h-18Z" class="rs-blank"/>'+
   '<g class="rs-fine">'+loops(7,i=>'<path d="M187 '+(91+i*2.7)+'q10 5 23 0m7 -1q11 6 23 0"/>')+'</g>'+
   '<path d="M185 86h23m10 -1h20M188 83h15m20 -1h13M200 82v-8l38 1 15 14m-55 -15 1 -4 42 1 16 15" class="rs-fine"/>'+
   '<path d="M306 182v-20h8v20m-11 4h14m-9-26h4" class="rs-blank"/>'+
   '<g class="rs-fine">'+loops(7,i=>line(195+i*7,121,190+i*7,132))+'</g>'+
   '<path d="M21 245h388" class="rs-guide"/><g class="rs-guide">'+loops(40,i=>line(21+i*9.7,245,21+i*9.7, i%5===0?239:242))+'</g>'+
   '</g></svg><figcaption><span>Morse register</span><span>RECEIVING MECHANISM</span></figcaption>';
  figure.dataset.signal='idle'; intro.appendChild(figure);

  const markers = [];
  const sections = Array.from(root.querySelectorAll(':scope > .knowledge-section'));
  sections.forEach((s,i) => {
    const label = s.firstElementChild;
    if (!label) return;
    const num = document.createElement('span'); num.className='cm-rss-index';
    num.setAttribute('aria-hidden','true'); num.textContent='0'+(i+1);
    label.prepend(num); markers.push(num);
  });
  const readerRows = Array.from(root.querySelectorAll('.rss-readers > a'));
  // A second, working paper strip beside the link list. Each specimen spells
  // the first three letters of an actual reader. It does not initiate a subscription.
  const readerList = readerRows[0]?.parentElement;
  let detachStrip = () => {};
  if (readerList) {
    const morse = {
      A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.', H:'....', I:'..',
      J:'.---', K:'-.-', L:'.-..', M:'--', N:'-.', O:'---', P:'.--.', Q:'--.-',
      R:'.-.', S:'...', T:'-', U:'..-', V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..'
    };
    const names = readerRows.map(a=>(a.querySelector('span')?.textContent || a.textContent || '').trim());
    const ns='http://www.w3.org/2000/svg', pan=document.createElement('div');
    pan.className='cm-rss-proof';pan.setAttribute('role','group');pan.setAttribute('aria-label','Reader names in Morse code');
    const clip=prefix+'proof-window';
    pan.innerHTML='<div class="cm-proof-cap"><span>Morse specimen</span><b class="cm-proof-name"></b></div>'+
      '<div class="cm-proof-window" aria-hidden="true"><svg viewBox="0 0 183 40" preserveAspectRatio="xMidYMid meet" focusable="false">'+
      '<defs><clipPath id="'+clip+'"><rect x="6" y="5" width="171" height="30" rx="2"/></clipPath></defs>'+
      '<rect class="cm-proof-bed" x=".5" y=".5" width="182" height="39" rx="3"/>'+
      '<rect class="cm-proof-paper" x="5.5" y="4.5" width="172" height="31" rx="1.5"/>'+
      '<g class="cm-proof-aperture" clip-path="url(#'+clip+')"></g>'+
      '<path class="cm-proof-guide" d="M3 9v22m177-22v22M8 3.5h166M8 36.5h166"/>'+
      '<path class="cm-proof-pin" d="M168 2.6h6.2L170.9 8Z"/></svg></div>'+
      '<button type="button" class="cm-proof-next" aria-label="Preview the next reader in Morse code">'+
      '<span>Next strip</span><svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M2 9h12m-4-4 4 4-4 4m6-9v10"/></svg></button>'+
      '<span class="cm-proof-sr" role="status" aria-live="polite" aria-atomic="true"></span>';
    readerList.prepend(pan);
    const art=pan.querySelector('.cm-proof-aperture'),nameplate=pan.querySelector('.cm-proof-name'),next=pan.querySelector('.cm-proof-next'),note=pan.querySelector('.cm-proof-sr');
    const svg=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
    let current=-1,impressed=false;
    function imprint(index,animate=false,announce=false) {
      if(index<0||index>=names.length||(current===index&&(!animate||impressed)))return;
      current=index;impressed=animate;const name=names[index],letters=Array.from(name.toUpperCase()).filter(ch=>Object.hasOwn(morse,ch)).slice(0,3);
      nameplate.textContent=name;pan.dataset.reader=name;pan.dataset.sample=String(index+1);
      readerRows.forEach((el,i)=>{if(i===index)el.dataset.rssProof='current';else delete el.dataset.rssProof});
      const paper=svg('g',{class:'cm-proof-paper-run'+(animate&&!api.reduced()?' cm-proof-impression':'')});
      const edge=svg('path',{class:'cm-proof-perforations',d:'M-22 8h222m-222 24h222'});paper.appendChild(edge);
      letters.forEach((ch,j)=>{
        const cell=svg('g',{transform:'translate('+(16+55*j)+' 0)'}), glyph=svg('g',{class:'cm-proof-glyph','style':'--rs-delay:'+(j*72)+'ms'});
        const legend=svg('text',{class:'cm-proof-letter',x:0,y:16.7});legend.textContent=ch;glyph.appendChild(legend);
        let x=0;for(const unit of morse[ch]){
          const w=unit==='.'?3.8:10.6;glyph.appendChild(svg('rect',{class:'cm-proof-mark',x,y:21.3,width:w,height:3.8,rx:1.9}));x+=w+3.25;
        }
        cell.appendChild(glyph);paper.appendChild(cell);
      });
      art.replaceChildren(paper);
      if(announce){const spelled=letters.map(ch=>ch+' '+Array.from(morse[ch],c=>c==='.'?'dot':'dash').join(' '));note.textContent=name+'. '+spelled.join('. ')+'.';}
    }
    // Native link activation, modifiers and focus order stay intact. Touch users
    // can inspect every strip locally with the single sample button.
    const listeners=[];
    function on(el,type,cb){el.addEventListener(type,cb,{passive:true});listeners.push(()=>el.removeEventListener(type,cb))}
    readerRows.forEach((el,i)=>{
      on(el,'pointerenter',e=>{if(e.pointerType!=='touch')imprint(i,true)});
      on(el,'focus',()=>imprint(i,true));on(el,'pointerdown',()=>imprint(i,true));
    });
    on(next,'click',()=>imprint((current+1)%readerRows.length,true,true));imprint(0);
    detachStrip=()=>{listeners.forEach(unbind=>unbind());readerRows.forEach(el=>delete el.dataset.rssProof);pan.remove()};
  }
  // The stamped section numbers register once as their column comes into view.
  api.reveal([figure, ...markers, ...readerRows]);
  const live = feed.querySelector('button [aria-live]');
  let timer = 0;
  const copied = () => {
    if (!live) return;
    const msg = live.textContent.trim();
    const state = msg === 'Copied' ? 'copied' : msg === 'Copy Failed' ? 'failed' : 'idle';
    if (feed.dataset.rssCopy === state) return;
    feed.dataset.rssCopy = state;
    clearTimeout(timer);
    figure.dataset.signal=state === 'copied' ? 'sent' : 'idle';
    if (state === 'copied') {
      figure.dataset.transmitted = 'true';
      timer = setTimeout(()=>{figure.dataset.signal='idle';},1150);
    }
  };
  const observer = live ? new MutationObserver(copied) : null;
  if (live) {observer.observe(live,{childList:true,characterData:true,subtree:true});copied();}
  return () => {
    clearTimeout(timer); if(observer) observer.disconnect();detachStrip();
    markers.forEach(node=>node.remove()); figure.remove();
    delete feed.dataset.rssCopy; root.classList.remove('cm-rss-art');
  };
};
