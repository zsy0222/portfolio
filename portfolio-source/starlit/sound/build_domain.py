"""Prepare an upload folder for the artist's apex domain. No hosting SDK or network."""
from pathlib import Path
from xml.etree import ElementTree as ET
from html import escape
import os
from zipfile import ZipFile, ZIP_DEFLATED
import json, sys, shutil, hashlib
from rss_build import build_feed_and_rebase
from site_assets import extract_assets
from starlit_build import external_score

BASE = Path(__file__).resolve().parent
DOMAIN = "chenmuqingtongyan.bond"
ORIGIN = "https://" + DOMAIN
SOURCE = Path(os.getenv("CHENMU_SITE_HTML") or (BASE/"Chenmu-Portfolio-Starlit.html" if (BASE/"Chenmu-Portfolio-Starlit.html").exists() else BASE.parent/"foliospread"/"Chenmu-Portfolio-Starlit.html"))
SOCIAL = BASE/"river.jpg" if (BASE/"river.jpg").exists() else BASE.parent/"revision"/"Chenmu-Portfolio"/"1.jpg"
FILENAME = "Chenmu-chenmuqingtongyan.bond-星河声景部署包.zip"
def keep_reference_pdfs(page):
    # These two real Wiki PDFs were never bundled with the offline site.
    marker=b'href:"/files/eng-listening/'
    assert page.count(marker)==2
    return page.replace(marker,b'href:"https://chenmuqingtongyan.vercel.app/files/eng-listening/')
def metadata(page):
    title = "Chenmu · Siyuan Zheng"
    summary = "陈沐的个人作品集，收录互动作品、暮钟摄影回廊、旅行相册、文章与学科笔记。"
    cover = ORIGIN + "/social/river.jpg"
    content = f'''
<link rel="canonical" href="{ORIGIN}/">
<link rel="alternate" type="application/rss+xml" title="Chenmu · 文章订阅" href="{ORIGIN}/feed.xml">
<meta name="description" content="{escape(summary,quote=True)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Chenmu">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{summary}">
<meta property="og:url" content="{ORIGIN}/">
<meta property="og:image" content="{cover}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="760">
<meta property="og:image:alt" content="作品集首页的河湾场景">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{summary}">
<meta name="twitter:image" content="{cover}">
'''
    end=page.find(b'</title>');assert 0<end<1500 and b'rel="canonical"' not in page[:end+10]
    pos=end+len('</title>')
    return page[:pos]+content.encode()+page[pos:]
def make(out):
    if out.exists() and any(out.iterdir()):raise ValueError("Please build into an empty output directory.")
    out.mkdir(exist_ok=True,parents=True)
    page,post_count=build_feed_and_rebase(SOURCE.read_bytes(),out,ORIGIN)
    page = external_score(page,out)
    page,assets=extract_assets(page,out)
    (out/"index.html").write_bytes(metadata(keep_reference_pdfs(page)))
    (out/"social").mkdir(exist_ok=True);shutil.copyfile(SOCIAL,out/"social"/"river.jpg")
    (out/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n",encoding="ascii")
    # The current portfolio uses hash routes. Only the genuinely independent HTML URL goes into the sitemap.
    ns="http://www.sitemaps.org/schemas/sitemap/0.9"
    ET.register_namespace("",ns);u=ET.Element(f"{{{ns}}}urlset");v=ET.SubElement(u,f"{{{ns}}}url")
    ET.SubElement(v,f"{{{ns}}}loc").text=ORIGIN+"/"
    ET.ElementTree(u).write(out/"sitemap.xml",encoding="utf-8",xml_declaration=True)
    print('PUBLIC ARTICLES:',post_count,'ASSETS:',assets,'ENTRY:',(out/'index.html').stat().st_size,flush=True)
def pack(out):
    entries=sorted(p for p in out.rglob('*') if p.is_file());target=BASE/FILENAME
    with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=5) as z:
        for file in entries:z.write(file,file.relative_to(out))
    with ZipFile(target) as z:
        assert z.testzip() is None and 'index.html' in z.namelist() and len(z.namelist())==len(entries)
    print('ZIP verification passed.',len(entries),'files,',target.stat().st_size,'bytes.')
if __name__=='__main__':
    out=Path(sys.argv[2]) if len(sys.argv)>2 else BASE/'public'
    if len(sys.argv)>1 and sys.argv[1]=='pack':pack(out)
    else:make(out)
