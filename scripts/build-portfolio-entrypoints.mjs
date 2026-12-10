// Rebuild the two V3 pages from the already published Starlit pages and readable UI source.
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const self = fileURLToPath(import.meta.url);
const repo = resolve(dirname(self), '..');
const text = path => readFileSync(join(repo, path), 'utf8');
const digest = value => createHash('sha256').update(value).digest('hex');
const metadata = {
  home: {
    old: 'index.html',
    sourceHash: '556fc01b5588f89ceba57002890d61a9218a555d9f58617f1ca9f98dfad49e66',
    path: 'index.html',
    hash: '03887c989c309b647b92a19895a429b94df983c28e8422488b7f9f9c326fc410'
  },
  gallery: {
    old: 'assets/views/project-gallery-885e5f7a687c1d716cc32eba.html',
    sourceHash: '885e5f7a687c1d716cc32eba0e1d2234a197167c9b65372a26c6d8e6755c7fe6',
    path: 'assets/views/project-gallery-3c82d12513512ebffe4d3f31.html',
    hash: '3c82d12513512ebffe4d3f31d8f3897ee86f05fe1bd1eb28d1c1dbb518132898'
  }
};

function position(page, marker) {
  const index = page.indexOf(marker);
  if (index === -1 || page.indexOf(marker, index + marker.length) !== -1)
    throw Error('Unexpected or repeated page marker: ' + marker);
  return index;
}
function replace(page, old, value) {
  const i = position(page, old);
  return page.slice(0, i) + value + page.slice(i + old.length);
}
function section(page, start, end, value) {
  const a = position(page, start);
  const b = page.indexOf(end, a + start.length);
  if (b < 0) throw Error('Missing section end: ' + end);
  return page.slice(0, a) + value + page.slice(b);
}
function jsonSetting(page, start, end, update) {
  const a = position(page, start) + start.length;
  const b = page.indexOf(end, a);
  if (b < 0) throw Error('Missing JSON field end');
  const setting = JSON.parse(page.slice(a,b)); update(setting);
  return page.slice(0,a) + JSON.stringify(setting) + page.slice(b);
}

function home(page) {
  // Keep the public scene and effects, replace the historical player and entrance.
  const sound = replace(text('portfolio-source/starlit/sound/entry.html'),
                        '@@CM_SCORE@@', '/assets/audio/star-river.mp3');
  page = section(page, '<script id="cm-official-source">', '<div id="root">', sound);

  // Replace the old encyclopedia list, online search and router with the download catalogue.
  const wiki = 'function Ey({initial=""}={}){return le.jsxs("div",{className:"knowledge-page wiki-index-page",children:[le.jsx("cm-wiki-downloads",{initial},initial),le.jsx(si,{})]})}';
  page = section(page, 'function Ey(){', 'var Qw=ze(An());var Ft=ze(et())', wiki);
  page = section(page, 'function FD(){', 'const cmViews=', '');
  page = replace(page, 'n==="/wiki"?a=(0,Ie.jsx)(Ey,{}):n==="/wiki/ask"?a=(0,Ie.jsx)(FD,{})',
                 '(n==="/wiki"||n.startsWith("/wiki/"))?a=(0,Ie.jsx)(Ey,{initial:n==="/wiki"||n==="/wiki/ask"?(i.get("q")||""):n.slice(6)},n)');
  const css = text('public/wiki-downloads/catalog.css')+'\n'+text('portfolio-source/versions/card-dialog.css'), js = text('public/wiki-downloads/catalog.js');
  const versions = text('portfolio-source/versions/switcher.html')
                   .replaceAll('@SHORT@','latest').replaceAll('@LABEL@','樱花谷');
  page = replace(page, '</head>', '<style id="cm-wiki-download-style">'+css+'</style><script id="cm-wiki-download-script">'+js+'</script>'+versions+'<style id="cm-viewport-layout">'+text('src/components/viewport-layout.css')+'</style></head>');
  return replace(page, metadata.gallery.old, metadata.gallery.path);
}

function gallery(page) {
  // Reuse the already published images for Winter and Charlotte. The Card cover
  // uses a public image URL. No card-maker HTML or card archive is read here.
  const css = text('portfolio-source/versions/card-exhibit.css');
  page = replace(page, '</head>', '<style>'+css+'</style></head>');
  page = jsonSetting(page, 'window.portfolioPlayroomPosters=', ';</script>', posters => {
    posters.christmas = '/assets/media/6db661e57b6a0a2f3e7406a9.webp';
  });
  page = jsonSetting(page, 'const segments=(', ')[t]', segments => { delete segments.christmas; });
  // Legacy detail links also lead to the local online editor.
  const detail = ` if(t==='christmas'){return new Blob(['<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>圣诞松月信笺</title><p><a href="/studio/index.html" target="_top" rel="noopener noreferrer">前往圣诞松月信笺制作台制作或导出贺卡</a></p></html>'],{type:'text/html;charset=utf-8'})}\n`;
  page = replace(page, 'async function pr(t){\n', 'async function pr(t){\n'+detail);
  const caption = '{id:"christmas",title:"圣诞松月信笺",medium:"Interactive paper card",description:"在六款纸艺插画里选一张，题上收信人的名字。拆开火漆信封，就能翻看祝福和随信相册。",action:"站内打开贺卡制作台",alt:"圣诞松月信笺的原版开场画面，月色下的雪镇与火漆信封"}';
  page = section(page, '{id:"christmas",title:"The Winter Post"', ',{id:"charlotte",title:', caption);
  const signature = 'function $h({piece:l,featured:t}){';
  return replace(page, signature, text('portfolio-source/versions/card-exhibit.js')+signature+'if(l.id==="christmas")return (0,M.jsx)(SongyueExhibit,{piece:l});');
}

export function buildEntrypoint(kind) {
  if (kind !== 'home' && kind !== 'gallery') throw Error('Unknown public entrypoint');
  const m = metadata[kind], src = text('public/editions/starlit/'+m.old);
  if (digest(src)!==m.sourceHash) throw Error('Public Starlit source has changed: '+m.old);
  const result = kind==='home' ? home(src) : gallery(src);
  if (digest(result)!==m.hash) throw Error('Wrong '+kind+' output hash: '+digest(result));
  return Buffer.from(result);
}

if (process.argv[1] && resolve(process.argv[1])===self) {
  const out = process.argv[2];
  if (!out) throw Error('Usage: node scripts/build-portfolio-entrypoints.mjs OUTPUT_DIRECTORY');
  for (const kind of ['home','gallery']) {
    const m = metadata[kind], bytes = buildEntrypoint(kind), path = join(resolve(out), m.path);
    mkdirSync(dirname(path), {recursive:true});
    writeFileSync(path, bytes);
    console.log(kind+' '+m.path+' '+m.hash);
  }
}
