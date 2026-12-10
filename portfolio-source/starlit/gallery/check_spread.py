"""Validate the shipped two-photo opening in a real browser, from disk or a loopback host."""
from __future__ import annotations

import argparse, base64, datetime, hashlib, json, os, re, threading
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler
from playwright.sync_api import sync_playwright

P=Path(__file__).resolve().parent
KEYS=['wenzhou','hulunbuir','maanshan','qinghai-gansu','xian','nanjing','chongqing','wuxi','harbin','taiwan','malaysia']
nosysproxy=build_opener(ProxyHandler({}))
@contextmanager
def local_site(root):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root.resolve())))
    worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
    try:yield 'http://127.0.0.1:'+str(server.server_port)
    finally:server.shutdown();server.server_close();worker.join()

def imgbytes(src):
    if src.startswith('data:image/'):return base64.b64decode(src.partition(',')[2],validate=True)
    assert urlsplit(src).hostname=='127.0.0.1' and urlsplit(src).path.startswith('/assets/media/'),src[:140]
    with nosysproxy.open(src,timeout=12) as r:
        assert r.status==200 and r.headers.get_content_type().startswith('image/')
        return r.read()
def digest(b):return hashlib.sha256(b).hexdigest()
def shown(f,sel):
    x=f.locator(sel);return x.count()>0 and x.is_visible()
def launch_book(p, f, src, domain):
    # Use the game's same destination action as a poster click. Test the rest via actual accessible controls.
    f.wait_for_function("document.querySelector('#boot')?.hidden && typeof failed!=='undefined' && !failed",timeout=100000)
    assert f.evaluate("!!renderer&&!renderer.getContext().isContextLost()")
    f.evaluate('visit(3)')
    f.locator('#trip[open] #leftPhoto').wait_for()
    assert f.evaluate("embedded")==domain

def check(f, idx, photos, at, online, hashes, viewport=None):
    N=len(photos); assert at%2==0 and 0<=at<N
    sides=['#leftImage','#plateImage'];labels=['#leftCounter','#counter']
    f.wait_for_function("""n=>{let a=document.querySelector('#leftImage'),b=document.querySelector('#plateImage');
      return book?.photos?.length && a?.complete && a.naturalWidth>0 && a.currentSrc===new URL(book.photos[n],document.baseURI).href &&
       (n+1===book.photos.length? !b?.hasAttribute('src') : b?.complete&&b.naturalWidth>0&&b.currentSrc===new URL(book.photos[n+1],document.baseURI).href)}""",arg=at,timeout=15000)
    g=f.locator('.folio').bounding_box();boxes=[f.locator(x).bounding_box() for x in ['.folio > .verso','.folio > .recto']]
    assert g and all(boxes);l,r=boxes
    assert abs(l['width']-r['width'])<=1.5 and abs(l['height']-r['height'])<=1.5 and abs(l['y']-r['y'])<2,(g,l,r)
    assert l['x']+l['width']<=r['x']+2 and l['x']>=-1,(l,r)
    if viewport:assert r['x']+r['width']<=viewport+1,(r,viewport)
    seen=[]
    for side,im,counter in zip(range(2),sides,labels):
        num=at+side;lb=f.locator(counter);s=lb.text_content().strip()
        if num>=N:
            assert shown(f,'#rightEmpty') and (not shown(f,'#rightPhoto') or f.locator('#rightPhoto').is_disabled())
            assert not re.search(r'\d+',s),(s,N)
            assert (f.locator(im).get_attribute('src') or '')==''
            continue
        b=f.locator(im);assert b.is_visible() and lb.is_visible()
        source=b.evaluate('i=>i.currentSrc');assert source.startswith('http://127.0.0.1:')==online,source[:90]
        assert digest(imgbytes(source))==digest(imgbytes(photos[num])),(idx,num,'asset mismatched')
        assert re.findall(r'\d+',s) and int(re.findall(r'\d+',s)[0])==num+1,(s,num)
        font=lb.evaluate('e=>parseFloat(getComputedStyle(e).fontSize)');assert font>=12,(s,font)
        box=lb.bounding_box();assert box and box['width']>8 and box['height']>=12 and box['y']>=0,(font,box)
        assert f.locator(['#leftPhoto','#rightPhoto'][side]).is_enabled()
        seen.append(digest(imgbytes(source)));hashes.add(seen[-1])
    if len(seen)==2:assert seen[0]!=seen[1]
    current=f.locator('#film [data-in-spread="true"]');assert current.count()==len(seen),(N,at,current.count())
    assert f.locator('#film [aria-current="true"]').count()==1
    assert f.locator('#prevFrame').is_disabled()==(at==0)
    assert f.locator('#nextFrame').is_disabled()==(at+2>=N)
    return seen
def zoom(p,f,side,i,photos):
    button=f.locator(['#leftPhoto','#rightPhoto'][side]);button.focus();button.press('Enter')
    f.locator('#paperLightbox[open]').wait_for();f.wait_for_function("document.querySelector('#loupeImage')?.complete && document.querySelector('#loupeImage').naturalWidth>0")
    img=f.locator('#loupeImage');expected=photos[i]
    assert digest(imgbytes(img.evaluate('im=>im.currentSrc')))==digest(imgbytes(expected))
    count=f.locator('#loupeCounter').text_content();assert int(re.search(r'\d+',count).group())==i+1,(count,i)
    f.locator('#loupeZoom').click();assert f.locator('#loupeZoom').get_attribute('aria-pressed')=='true'
    f.locator('#loupeZoom').click()
    p.keyboard.press('ArrowRight')
    f.wait_for_function("n=>document.querySelector('#loupeImage')?.currentSrc===new URL(book.photos[n],document.baseURI).href",arg=i+1)
    assert digest(imgbytes(img.evaluate('im=>im.currentSrc')))==digest(imgbytes(photos[i+1]))
    p.keyboard.press('Escape');f.wait_for_function("!document.querySelector('#paperLightbox').open && document.querySelector('#trip').open")
def film(f,i):
    if f.locator('#thumbnails').get_attribute('aria-expanded')!='true':f.locator('#thumbnails').click()
    b=f.locator('#film button').nth(i);b.click()
def check_doc(p,f,albums,domain=False,raw=None):
    f.wait_for_function("book?.photos?.length===40")
    src=albums['qinghai-gansu']['photos'];h=set()
    assert f.locator('#film button').count()==40
    check(f,3,src,0,domain,h)
    # Capture creation of a real flipping leaf inside its click handler, so slow/rAF-limited software GPUs
    # can still sample it before its natural decay. Normal-motion turns are not simulated.
    p.emulate_media(reduced_motion='no-preference')
    f.evaluate('''()=>{window.spreadAnimWitness=[];const leaf=document.querySelector('.folio');
       const monitor=new MutationObserver(m=>{for(const row of m)for(const n of row.addedNodes)
        if(n.classList?.contains('turnLeaf'))window.spreadAnimWitness.push(n.getAnimations().map(a=>a.effect.getTiming().duration))});
       monitor.observe(leaf,{childList:true});window.spreadAnimMonitor=monitor}''')
    f.locator('#nextFrame').click()
    f.wait_for_function("spreadAnimWitness.some(a=>a.some(ms=>ms>100))")
    f.wait_for_function("!document.querySelector('.turnLeaf')");f.evaluate("spreadAnimMonitor.disconnect()")
    check(f,3,src,2,domain,h)
    p.emulate_media(reduced_motion='reduce');f.locator('#prevFrame').click()
    check(f,3,src,0,domain,h)
    # Independent page targets and per-image loupe arrows, including crossing from 02 into the next opening.
    zoom(p,f,0,0,src);check(f,3,src,0,domain,h)
    zoom(p,f,1,1,src);check(f,3,src,2,domain,h)
    f.locator('#leftPhoto').focus();p.keyboard.press('ArrowRight');check(f,3,src,4,domain,h)
    p.keyboard.press('ArrowLeft');check(f,3,src,2,domain,h)
    film(f,37);check(f,3,src,36,domain,h)
    assert f.locator('#film button').nth(37).get_attribute('aria-current')=='true'
    if f.locator('#thumbnails').get_attribute('aria-expanded')=='true':f.locator('#thumbnails').click()
    if raw:
        p.set_viewport_size({'width':1360,'height':812});p.wait_for_timeout(250);check(f,3,src,36,domain,h,1360)
        # This is the actual book rendering, without compositing, captions or a replacement image.
        (f.frame_element() if domain else p).screenshot(path=str(raw),type='jpeg',quality=94,animations='disabled');print('Live screenshot:',raw,flush=True)
    p.set_viewport_size({'width':390,'height':800});p.wait_for_timeout(140);check(f,3,src,36,domain,h,390)
    if domain:
        # Closing the book first is unnecessary for a theme change in the accessible outer header.
        for theme in ('night','day'):
            if p.evaluate("document.documentElement.classList.contains('dark')")!=(theme=='night'):
                p.locator('.studio-header .theme-toggle').click()
            f.wait_for_function('t=>document.documentElement.dataset.galleryTheme===t',arg=theme)
            check(f,3,src,36,domain,h,390)
    else:
        for pref in ('dark','light'):
            p.emulate_media(color_scheme=pref);p.wait_for_timeout(100)
            assert f.evaluate("matchMedia('(prefers-color-scheme: dark)').matches")==(pref=='dark')
            check(f,3,src,36,domain,h,390)
    film(f,39);check(f,3,src,38,domain,h,390)
    film(f,0);check(f,3,src,0,domain,h,390)
    if f.locator('#thumbnails').get_attribute('aria-expanded')=='true':f.locator('#thumbnails').click()
    for typ in ('ticket','poster','photos'):
        f.locator('button[data-kind="'+typ+'"]').click();assert f.locator('#trip').get_attribute('data-kind')==typ
    check(f,3,src,0,domain,h,390)
    f.locator('#changeBook').select_option('0');f.wait_for_function('bookId===0&&book?.photos.length===5')
    s=albums['wenzhou']['photos'];check(f,0,s,0,domain,h,390);film(f,4);check(f,0,s,4,domain,h,390)
    if f.locator('#thumbnails').get_attribute('aria-expanded')=='true':f.locator('#thumbnails').click()
    f.locator('#changeBook').select_option('5')
    f.wait_for_function("bookId===5&&trip.dataset.kind==='poster'")
    for sel in ('button[data-kind="photos"]','button[data-kind="ticket"]'):
        assert not shown(f,sel) or f.locator(sel).is_disabled(),sel
    assert not shown(f,'#leftPhoto') and not f.locator('#film button').count()
    assert shown(f,'#plateImage') and f.locator('#plateImage').evaluate("im=>im.complete&&im.naturalWidth>0")
    f.locator('#changeBook').select_option('3');f.wait_for_function('book?.photos.length===40')
    check(f,3,src,0,domain,h,390)
    f.locator('#closeTrip').click();assert not f.locator('#trip').is_visible()
    print('PASS',('HTTP' if domain else 'standalone'),len(h),'verified image digests. Real two-page spread, keyboard, lightbox, mobile, theme, contact sheets, odd ending and poster-only volume.',flush=True)

def run(source,domain,albums,out,chromium):
    with sync_playwright() as w:
        flags=['--no-sandbox','--disable-dev-shm-usage','--renderer-process-limit=1','--num-raster-threads=1','--disable-gpu-shader-disk-cache','--disable-background-networking','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--no-zygote','--in-process-gpu','--disable-accelerated-2d-canvas','--enable-low-end-device-mode']
        b=w.chromium.launch(executable_path=chromium,args=flags)
        try:
            ctx=b.new_context(offline=not domain,viewport={'width':530,'height':680},reduced_motion='reduce',color_scheme='light')
            p=ctx.new_page();p.set_default_timeout(12000);err=[];bad=[]
            p.on('pageerror',lambda e:err.append(str(e)));p.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
            if domain:ctx.route('**/*',lambda r:r.continue_() if (urlsplit(r.request.url).hostname=='127.0.0.1' or urlsplit(r.request.url).scheme in ['data','blob','about']) else r.abort())
            # Hold only recurring animation after a genuine first frame.
            p.add_init_script("const keepRAF=requestAnimationFrame.bind(window);let frames=0;window.requestAnimationFrame=f=>f.name==='tick'&&frames++>0?0:keepRAF(f)")
            p.goto(source,wait_until='domcontentloaded',timeout=100000)
            if domain:
                box=p.locator('.vesper-frame');box.wait_for()
                p.wait_for_function("document.querySelector('.vesper-frame').src.startsWith('blob:')")
                f=box.element_handle().content_frame()
            else:f=p
            launch_book(p,f,source,domain);check_doc(p,f,albums,domain,out)
            assert not err and not bad,(err,bad)
        finally:b.close()
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('mode',choices=['standalone','site'])
    ap.add_argument('source',type=Path);ap.add_argument('--albums',type=Path,default=P/'albums.json')
    ap.add_argument('--screenshot',type=Path);ap.add_argument('--chromium',default=os.environ.get('CHROMIUM_BINARY','/tmp/chromium'));a=ap.parse_args()
    orig=json.loads(a.albums.read_text())
    if a.mode=='site':
        with local_site(a.source) as url:run(url+'/#/blog',True,orig,a.screenshot,a.chromium)
    else:run(a.source.resolve().as_uri(),False,orig,a.screenshot,a.chromium)
if __name__=='__main__':main()
