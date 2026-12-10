function SongyueExhibit({piece:l}){
 const studio="/studio/index.html", poster=Zm(l.id)?.poster;
 function openCard(e){
  if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const host=window.parent, doc=host.document;
  if(!host.HTMLDialogElement || doc.querySelector('#cm-letter'))return;
  e.preventDefault();
  const trigger=e.currentTarget, dialog=doc.createElement("dialog");
  dialog.id="cm-letter";
  dialog.setAttribute("aria-label","圣诞松月信笺制作台");
  dialog.innerHTML='<header><button type="button" autofocus><span aria-hidden="true">←</span> 返回作品</button><strong>圣诞松月信笺</strong><a target="_blank" rel="noopener noreferrer">独立打开 ↗</a></header><div class="cm-letter-film"><span role="status">正在打开信笺…</span></div>';
  dialog.querySelector('a').href=studio;
  const frame=doc.createElement('iframe'), box=dialog.querySelector('.cm-letter-film');
  frame.title='圣诞松月信笺 · 贺卡制作台';
  frame.allow='autoplay; fullscreen; clipboard-write; web-share';
  frame.onload=()=>{box.querySelector('span')?.remove();frame.style.visibility='visible'};
  frame.style.visibility='hidden';
  frame.src=studio;
  const leave=()=>dialog.close();
  dialog.querySelector('button').onclick=leave;
  dialog.addEventListener('close',()=>{
   host.removeEventListener('hashchange',leave);
   doc.documentElement.classList.remove('cm-letter-open');
   dialog.remove();
   if(trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  host.addEventListener('hashchange',leave);
  doc.body.append(dialog);
  doc.documentElement.classList.add('cm-letter-open');
  dialog.showModal();
  box.append(frame);
 }
 const action={href:studio,target:"_top",onClick:openCard,"aria-haspopup":"dialog"};
 return (0,M.jsxs)("article",{className:"playroom-exhibit playroom-songyue",lang:"zh-CN",children:[
 (0,M.jsx)("a",{...action,className:"playroom-plate","aria-label":"在站内打开圣诞松月信笺制作台",id:"playroom-christmas",children:(0,M.jsx)("img",{src:poster,alt:l.alt,width:1360,height:800,loading:"lazy",decoding:"async"})}),
 (0,M.jsxs)("div",{className:"playroom-caption",children:[
 (0,M.jsx)("p",{className:"playroom-medium",lang:"en",children:l.medium}),
 (0,M.jsx)("h2",{children:l.title}),(0,M.jsx)("p",{className:"playroom-description",children:l.description}),
 (0,M.jsxs)("div",{className:"songyue-links",children:[
 (0,M.jsx)("a",{...action,className:"playroom-launch",children:l.action}),
 (0,M.jsx)("a",{href:"https://card.chenmuqingtongyan.bond/",target:"_blank",rel:"noopener noreferrer",className:"songyue-offline",children:"前往贺卡子站 ↗"})]})]})]})
}
