function SongyueExhibit({piece:l}){
 const url="https://card.chenmuqingtongyan.bond/",poster=Zm(l.id)?.poster;
 const tab={href:url,target:"_blank",rel:"noopener noreferrer"};
 return (0,M.jsxs)("article",{className:"playroom-exhibit playroom-songyue",lang:"zh-CN",children:[
 (0,M.jsx)("a",{...tab,className:"playroom-plate","aria-label":"打开圣诞松月信笺制作台（新标签页）",id:"playroom-christmas",children:(0,M.jsx)("img",{src:poster,alt:l.alt,width:1360,height:800,loading:"lazy",decoding:"async"})}),
 (0,M.jsxs)("div",{className:"playroom-caption",children:[
 (0,M.jsx)("p",{className:"playroom-medium",lang:"en",children:l.medium}),
 (0,M.jsx)("h2",{children:l.title}),(0,M.jsx)("p",{className:"playroom-description",children:l.description}),
 (0,M.jsxs)("div",{className:"songyue-links",children:[
 (0,M.jsxs)("a",{...tab,className:"playroom-launch",children:[l.action,(0,M.jsx)(Se,{name:"arrow-up-right"})]}),
 (0,M.jsx)("a",{...tab,className:"songyue-offline",children:"前往贺卡站导出离线网页"})]})]})]})
}
