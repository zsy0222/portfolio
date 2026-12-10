"""Use the Vercel Wiki download catalogue in the three archived HTML editions."""
from pathlib import Path
import argparse,os

HERE=Path(__file__).resolve().parent
DEFAULT=HERE.parent/'repo/public/wiki-downloads'
# For copying this authoring tool into portfolio-source/starlit/wiki-downloads.
if not (DEFAULT/'catalog.js').is_file():
    DEFAULT=next((p/'public/wiki-downloads' for p in HERE.parents if (p/'public/wiki-downloads/catalog.js').is_file()),DEFAULT)
def once(page,old,new):
    if page.count(old)!=1: raise ValueError('Unrecognized wiki marker: '+old[:70])
    return page.replace(old,new,1)
def apply(html,assets=DEFAULT):
    if 'id="cm-wiki-download-script"' in html:
        return html
    start='function Ey(){'
    stop='var Qw=ze(An());var Ft=ze(et())'
    a=html.index(start);b=html.index(stop,a)
    wiki='''function Ey({initial=""}={}){return le.jsxs("div",{className:"knowledge-page wiki-index-page",children:[le.jsx("cm-wiki-downloads",{initial},initial),le.jsx(si,{})]})}'''
    html=html[:a]+wiki+html[b:]
    old='n==="/wiki"?a=(0,Ie.jsx)(Ey,{}):n==="/wiki/ask"?a=(0,Ie.jsx)(FD,{})'
    new='(n==="/wiki"||n.startsWith("/wiki/"))?a=(0,Ie.jsx)(Ey,{initial:n==="/wiki"||n==="/wiki/ask"?(i.get("q")||""):n.slice(6)},n)'
    html=once(html,old,new)
    # Old preview-only search function contained an offline read-on-website link.
    # It is no longer used, and removing it leaves one canonical Wiki catalogue.
    a=html.index('function FD(){')
    stops=[m for m in ['const cmViews=', 'function storedPage(k){', 'function kD(){'] if m in html[a:]]
    b=min(html.index(m,a) for m in stops)
    html=html[:a]+html[b:]
    css=(assets/'catalog.css').read_text();js=(assets/'catalog.js').read_text()
    if '</script' in js.lower() or '</style' in css.lower():raise ValueError('Unexpected closing element in asset')
    html=once(html,'</head>',f'<style id="cm-wiki-download-style">{css}</style><script id="cm-wiki-download-script">{js}</script></head>')
    return html

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__);cli.add_argument('input',type=Path)
    cli.add_argument('output',type=Path,nargs='?');cli.add_argument('--assets',type=Path,default=DEFAULT)
    args=cli.parse_args();out=args.output or args.input;result=apply(args.input.read_text(),args.assets)
    tmp=out.with_name(out.name+'.wiki-tmp');tmp.write_text(result);os.replace(tmp,out)
