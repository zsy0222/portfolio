"""Assemble the latest portfolio and two independently preserved historical sites."""
from pathlib import Path
import argparse,shutil,os
P=Path(__file__).resolve().parent
def build(latest,classic,sculpture,dest):
    if dest.exists() and any(dest.iterdir()):raise ValueError('Use an empty output directory')
    dest.mkdir(parents=True,exist_ok=True)
    for src,slug,name in [(latest,'latest','樱花谷'),(classic,'classic','初版主页'),(sculpture,'sculpture','雕塑主页')]:
        where=Path('') if slug=='latest' else Path('versions')/slug
        for f in sorted(src.rglob('*')):
            if not f.is_file():continue
            rel=f.relative_to(src);target=dest/where/rel;target.parent.mkdir(parents=True,exist_ok=True)
            if target.exists():raise ValueError('Conflicting asset '+str(target))
            if rel.as_posix()=='assets/audio/home-nocturne.mp3' and slug=='latest':continue
            if rel.as_posix()=='index.html' and slug!='classic':
                page=f.read_text();sw=(P/'switcher.html').read_text().replace('@SHORT@',slug).replace('@LABEL@',name)
                assert 'id="cm-version-navigation"' not in page and page.count('</head>')==1
                target.write_text(page.replace('</head>',sw+'</head>',1))
            else:
                try:os.link(f,target)
                except OSError:shutil.copyfile(f,target)
        assert (dest/where/'index.html').is_file()
    # The classic Next layout requests these same public assets outside its basePath.
    shared=P.parents[1]/'public/wiki-downloads'
    (dest/'wiki-downloads').mkdir(exist_ok=True)
    for name in ['catalog.css','catalog.js']:
        (dest/'wiki-downloads'/name).write_bytes((shared/name).read_bytes())
    (dest/'versions/index.html').write_bytes((P/'catalogue.html').read_bytes())
    p=dest/'sitemap.xml';s=p.read_text();assert s.count('</urlset>')==1
    s=s.replace('</urlset>',''.join('<url><loc>https://chenmuqingtongyan.bond'+k+'</loc></url>' for k in ['/versions/','/versions/classic/','/versions/sculpture/'])+'</urlset>')
    p.unlink();p.write_text(s)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);[p.add_argument(k,type=Path) for k in ('latest','classic','sculpture','out')]
    a=p.parse_args();build(a.latest,a.classic,a.sculpture,a.out)
