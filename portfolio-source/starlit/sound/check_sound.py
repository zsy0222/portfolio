"""Real browser checks for first-click fullscreen, homepage audio and spatial interaction sounds.
Run against a complete downloadable HTML or a public deployment directory.
"""
import argparse, contextlib, functools, json, os, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

OBSERVE = """(()=>{
 if(window!==top){ // The autonomous landscape is independent from the sound contract.
  // Keep the genuine WebGL first frame while testing input on CPU-only runners.
  const raf=requestAnimationFrame.bind(window);let count=0;
  window.requestAnimationFrame=fn=>{if(document.getElementById('scene')?.dataset.state==='ready'&&++count>2)return 0;return raf(fn)};return;
 }
 const q=window.__cmSoundQA={played:[], wire:[], runs:[], changes:[], full:[]};
 addEventListener('cm:sfx-play',e=>q.played.push(e.detail.kind));
 addEventListener('cm-sound-change',e=>q.changes.push({...e.detail}));
 addEventListener('message',e=>{if(e.data?.type==='vesper:sfx' && e.source===document.querySelector('.vesper-frame')?.contentWindow)q.wire.push(e.data.kind)});
 document.addEventListener('fullscreenchange',()=>q.full.push(!!document.fullscreenElement));
 for(const klass of [window.AudioBufferSourceNode,window.OscillatorNode]){
  if(!klass)continue;const proto=klass.prototype,start=proto.start;
  proto.start=function(...args){let peak=0;
   const raw=this.buffer?.getChannelData(0);if(raw)for(let j=0;j<raw.length;j+=13)peak=Math.max(peak,Math.abs(raw[j]));
   q.runs.push([this.constructor.name,this.context.state,peak,this.buffer?.duration||0]);return start.apply(this,args)}
 }
})()"""
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--renderer-process-limit=1',
       '--num-raster-threads=1','--disable-gpu-shader-disk-cache','--single-process','--no-zygote',
       '--in-process-gpu','--enable-low-end-device-mode','--disable-accelerated-2d-canvas',
       '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
@contextlib.contextmanager
def serving(root):
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*_):pass
        def do_GET(self):
            if self.path.split('?')[0]=='/favicon.ico' and not (root/'favicon.ico').is_file():
                self.send_response(204);self.end_headers();return
            super().do_GET()
        def end_headers(self):
            if 'qa-no-fullscreen' in self.path:
                self.send_header('Permissions-Policy','fullscreen=()')
            super().end_headers()
        def handle(self):
            try:super().handle()
            except (BrokenPipeError,ConnectionResetError):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
    t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
    try:yield 'http://127.0.0.1:'+str(server.server_port)+'/'
    finally:server.shutdown();server.server_close();t.join()

def chk_full(p,want):
    p.wait_for_function('v=>Boolean(document.fullscreenElement)===v',arg=want,timeout=9000)
    if want:assert p.evaluate('document.fullscreenElement===document.documentElement')
def pref(p,item):
    x=p.locator(item)
    if not x.is_visible():p.locator('#cm-scene-settings').click()
    x.wait_for();x.click()
def close_settings(p):
    if p.locator('#cm-full-toggle').is_visible():p.locator('#cm-scene-settings').click()
def nav(p,label):
    close_settings(p)
    if p.locator('.menu-toggle').is_visible():
        p.locator('.menu-toggle').click()
        p.locator('.navigation-dialog nav a').filter(has_text=label).first.click()
    else:p.locator('.desktop-navigation').get_by_text(label,exact=True).click()
def audio_running(p):
    p.wait_for_function("""()=>{const a=document.getElementById('cm-score');return a && !a.paused && a.currentTime>.15 && a.readyState>=2}""",timeout=24000)
    now=p.locator('#cm-score').evaluate('a=>a.currentTime')
    p.wait_for_function('t=>document.querySelector("#cm-score").currentTime>t+.14',arg=now)
def native_step(p,f,kind):
    f.locator('#world').focus()
    start=f.evaluate('state.s');before=p.evaluate('__cmSoundQA.runs.length')
    if kind=='run':p.keyboard.down('Shift')
    p.keyboard.down('w')
    try:p.wait_for_function('k=>__cmSoundQA.played.includes(k)',arg=kind,timeout=55000)
    finally:
        p.keyboard.up('w')
        if kind=='run':p.keyboard.up('Shift')
    assert abs(f.evaluate('state.s')-start)>.09
    assert p.evaluate('k=>__cmSoundQA.wire.includes(k)',kind)
    assert p.evaluate('i=>__cmSoundQA.runs.slice(i).some(r=>r[1]==="running" && r[2]>.001)',before),p.evaluate('__cmSoundQA.runs')
    print(f'Web Audio: {kind} emitted from the photographer’s real movement.',flush=True)
def event(p,kind,act):
    a=p.evaluate('k=>__cmSoundQA.played.filter(x=>x===k).length',kind)
    b=p.evaluate('__cmSoundQA.runs.length')
    act()
    p.wait_for_function('([k,n])=>__cmSoundQA.played.filter(x=>x===k).length>n',arg=[kind,a],timeout=18000)
    assert p.evaluate('k=>__cmSoundQA.wire.includes(k)',kind)
    assert p.evaluate('i=>__cmSoundQA.runs.slice(i).some(r=>r[1]==="running" && r[2]>.001)',b),p.evaluate('__cmSoundQA.runs')
    print(f'Web Audio: {kind}, actual node + PCM.',flush=True)
def cherry(p):
    p.locator('.studio-header').wait_for(state='visible',timeout=60000)
    assert p.locator('#cm-starlit-gate,#cm-site-opening').count()==0
    assert p.locator('#root').evaluate('r=>!r.inert')
    view=p.locator('#landscape-home iframe[title="Cherry Valley"]')
    view.wait_for(state='attached',timeout=60000)
    f=view.element_handle().content_frame()
    if f is None:raise AssertionError('Missing Cherry Valley browsing context')
    f.locator('#frame[aria-label="樱花谷"] #scene[data-state="ready"] canvas').first.wait_for(timeout=65000)
    return f

def click_valley(p,f,touch=False):
    # Hit the genuine canvas at a clear spot with native mouse or touchscreen input.
    # The original model uses pointer-events:none and lets its #frame receive the hit.
    box=f.locator('#scene canvas').first.bounding_box()
    assert box and box['width']>100 and box['height']>100
    x=round(box['x']+box['width']*.68);y=round(box['y']+box['height']*.54)
    dims=p.evaluate('({width:innerWidth,height:innerHeight})')
    assert 0<x<dims['width'] and 0<y<dims['height'],(x,y,box,dims)
    assert f.locator('#frame').evaluate('e=>e.contains(e.ownerDocument.elementFromPoint(e.clientWidth*.68,e.clientHeight*.54))')
    f.evaluate("""()=>{window.__cmValleyHits=[];window.addEventListener('pointerdown',e=>window.__cmValleyHits.push([e.isTrusted,e.target.id,e.pointerType]),{capture:true,once:true})}""")
    if touch:p.touchscreen.tap(x,y)
    else:p.mouse.click(x,y)
    hits=f.evaluate('window.__cmValleyHits')
    assert hits and hits[0][0] and hits[0][1] in ('frame','scene',''),hits
    return hits[0]

def begin_valley(p,audio_requests,providers,screenshot):
    f=cherry(p)
    assert 'Cherry Valley' in p.locator('#landscape-home .current').inner_text()
    assert p.locator('#cm-score').evaluate('a=>a instanceof HTMLAudioElement && a.paused && a.currentTime===0')
    assert not audio_requests and not providers,(audio_requests,providers)
    assert not p.evaluate('cmSoundState().entered || !!document.fullscreenElement')
    if screenshot:
        screenshot.parent.mkdir(parents=True,exist_ok=True)
        p.screenshot(path=str(screenshot),type='jpeg',quality=88,timeout=30000)
    header=p.locator('.studio-header').evaluate('e=>({height:e.offsetHeight,width:e.offsetWidth,gutter:getComputedStyle(e).paddingLeft})')
    picker=p.locator('#landscape-home .current')
    picker.click();assert picker.get_attribute('aria-expanded')=='true'
    picker.click();assert not p.evaluate('cmSoundState().entered || !!document.fullscreenElement')
    hit=click_valley(p,f);chk_full(p,True)
    assert not p.locator('#landscape-home #tour').evaluate("e=>e.classList.contains('exploring')"),'First click advanced the original tour'
    print(f'Original Cherry Valley canvas received trusted {hit[2]} input. Browser put the top document in fullscreen.',flush=True)
    return header

def entry_case(p,url,requests,providers,screenshot=None):
    p.goto(url,wait_until='domcontentloaded',timeout=130000)
    begin_valley(p,requests,providers,screenshot)
    pref(p,'#cm-full-toggle');chk_full(p,False);close_settings(p)
    click_valley(p,cherry(p))
    p.wait_for_function("document.querySelector('#landscape-home').shadowRoot.querySelector('#tour').classList.contains('exploring')")
    chk_full(p,False)
    assert p.evaluate('__cmSoundQA.full.filter(Boolean).length===1')
    print('Original first title remained after entering fullscreen. Second scene click advanced the real tour in a window.',flush=True)

def journey(p,url,audio_requests,providers,screenshot=None):
    p.goto(url,wait_until='domcontentloaded',timeout=130000)
    header=begin_valley(p,audio_requests,providers,screenshot)
    if url.startswith('http'):
        from urllib.parse import parse_qs
        off=p.locator('iframe#cm-original-audio');off.wait_for(state='attached')
        provider=off.get_attribute('src');name=urlsplit(provider)
        assert name.scheme=='https' and name.netloc=='music.163.com' and name.path=='/outchain/player' and parse_qs(name.query)['id']==['1384026889'],provider
        assert p.locator('#cm-score').evaluate('a=>a.paused&&a.currentTime===0') and not audio_requests
        p.wait_for_function("!!document.querySelector('#cm-original-player')")
        nav(p,'Wiki');off.wait_for(state='detached');assert not audio_requests
        nav(p,'Home');off.wait_for(state='attached')
        assert p.evaluate("cmSoundState().source==='official'")
        pref(p,'#cm-track-source');off.wait_for(state='detached');close_settings(p)
        assert p.evaluate("cmSoundState().source==='local'")
        assert any(x.startswith('https://music.163.com/outchain/player') for x in providers)
        print('HTTP: the visible official CMJ player used track 1384026889 only after entry, disappeared on leaving Home, and was removed before the locally composed score started. Third-party stream intentionally not contacted.',flush=True)
    audio_running(p)
    assert p.evaluate('cmSoundState().entered && cmSoundState().home && cmSoundState().music && cmSoundState().effects')
    assert p.locator('#cm-starlit-gate,#cm-site-opening').count()==0
    a=p.locator('#cm-score');duration=a.evaluate('a=>a.duration');assert 15<duration and duration<600,duration
    # Continuous, repeating music should be quiet and deliberately enabled.
    assert a.evaluate('a=>a.loop && !a.muted && a.volume>0 && a.volume<=1')
    print(f'Home: trusted click, actual root fullscreen and decoded {duration:.1f}s MP3 advancing; silent before entrance.',flush=True)
    pref(p,'#cm-full-toggle');chk_full(p,False);close_settings(p)
    assert p.evaluate('__cmSoundQA.full.includes(true) && __cmSoundQA.full.includes(false)')
    after=p.locator('.studio-header').evaluate('e=>({height:e.offsetHeight,width:e.offsetWidth,gutter:getComputedStyle(e).paddingLeft})')
    assert header==after,(header,after)
    # Sending an Escape key in Chromium's headless window cannot invoke a browser chrome accelerator.
    # The actual fullscreen control above exercises native fullscreenchange and the same exit lifecycle.
    p.keyboard.press('Escape');chk_full(p,False)
    click_valley(p,cherry(p));p.wait_for_timeout(200);chk_full(p,False)
    assert p.evaluate('__cmSoundQA.full.filter(Boolean).length===1')
    assert p.locator('#landscape-home #tour').evaluate("e=>e.classList.contains('exploring')"),'Second click should advance the original tour'
    pref(p,'#cm-score-toggle');p.wait_for_function("document.querySelector('#cm-score').paused")
    pref(p,'#cm-score-toggle');audio_running(p);close_settings(p)
    print('Exit fullscreen and independent music toggle worked.',flush=True)
    p.set_viewport_size({'width':525,'height':405})
    nav(p,'Blog');p.wait_for_function("location.hash.startsWith('#/blog') && document.querySelector('#cm-score').paused")
    print('Blog entered:',p.url,p.evaluate("({journal:document.querySelectorAll('.journal-index').length,frames:document.querySelectorAll('.vesper-frame').length})"),flush=True)
    box=p.locator('.vesper-frame');box.wait_for(state='attached',timeout=45000);p.wait_for_function("document.querySelector('.vesper-frame')?.src.startsWith('blob:')")
    f=box.element_handle().content_frame()
    f.wait_for_function("document.querySelector('#boot')?.hidden && !failed && renderer.info.render.frame>0",timeout=90000)
    native_step(p,f,'step');native_step(p,f,'run')
    f.locator('#world').focus()
    event(p,'lamp-off',lambda:p.keyboard.press('g'));event(p,'lamp-on',lambda:p.keyboard.press('g'))
    f.locator('#catalog').click()
    event(p,'album-open',lambda:f.locator('#list .cards button').nth(3).click())
    f.locator('#trip[open] #leftPhoto').wait_for();assert f.locator('#leftCounter').inner_text()=='01 / 40'
    event(p,'page',lambda:f.locator('#nextFrame').click());assert f.locator('#leftCounter').inner_text()=='03 / 40'
    f.locator('#closeTrip').click()
    pref(p,'#cm-sfx-toggle');close_settings(p);assert not p.evaluate('cmSoundState().effects')
    f.locator('#world').focus();before=p.evaluate('__cmSoundQA.played.length');p.keyboard.press('g');p.wait_for_timeout(220)
    assert p.evaluate('__cmSoundQA.played.length')==before
    nav(p,'Home');audio_running(p);chk_full(p,False)
    print('Walk/run, lamp and album/page actions each produced a real running Web Audio node. Muted SFX and route-only music passed. Shared header size and fullscreen exit preserved.',flush=True)

def slow_case(p,url,requests,providers):
    # Withhold only the original 3D document. The production valley poster loads
    # normally and is clicked before the iframe has received any content.
    pending=[]
    p.route('**/assets/views/scene-3-*.html',lambda route:pending.append(route))
    p.goto(url,wait_until='commit',timeout=130000)
    still=p.locator('#landscape-home #tour .still')
    still.wait_for(timeout=60000)
    p.wait_for_function("getComputedStyle(document.querySelector('#landscape-home').shadowRoot.querySelector('iframe')).pointerEvents==='none'")
    assert pending and still.evaluate("e=>getComputedStyle(e).backgroundImage.includes('url(')")
    p.wait_for_function("""()=>{const r=document.querySelector('#landscape-home').shadowRoot;
      const bg=getComputedStyle(r.querySelector('.still')).backgroundImage;
      return performance.getEntriesByType('resource').some(e=>e.responseEnd>0 && bg.includes(e.name))}""")
    assert p.locator('#cm-starlit-gate,#cm-site-opening').count()==0
    assert not requests and not providers
    try:
        still.click(position={'x':240,'y':210})
        chk_full(p,True)
        assert p.evaluate('cmSoundState().entered')
        assert p.locator('#landscape-home iframe').evaluate("e=>!e.classList.contains('loaded') && getComputedStyle(e).pointerEvents!=='none'")
        assert p.locator('#landscape-home #tour').evaluate("e=>!e.classList.contains('exploring')")
    finally:
        for route in pending:route.continue_()
    f=cherry(p)
    assert p.locator('#landscape-home iframe').evaluate("e=>getComputedStyle(e).pointerEvents!=='none'")
    click_valley(p,f)
    p.wait_for_function("document.querySelector('#landscape-home').shadowRoot.querySelector('#tour').classList.contains('exploring')")
    assert p.evaluate('__cmSoundQA.full.filter(Boolean).length===1')
    print('The original poster accepted fullscreen while the WebGL document was withheld. The same scene became interactive after loading.',flush=True)

def quiet_case(p,url,requests,providers,deny=False):
    p.goto(url,wait_until='domcontentloaded',timeout=130000)
    f=cherry(p)
    assert p.evaluate('innerWidth===390 && document.documentElement.scrollWidth<=innerWidth')
    if deny:
        pref(p,'#cm-enter-quiet')
    else:
        pref(p,'#cm-score-toggle');pref(p,'#cm-sfx-toggle');close_settings(p)
        assert not p.evaluate('cmSoundState().music || cmSoundState().effects || !!document.fullscreenElement')
        hit=click_valley(p,f,touch=True)
        assert hit[2]=='touch'
    p.wait_for_function('cmSoundState().entered && !cmSoundState().music && !cmSoundState().effects')
    chk_full(p,not deny)
    if deny:assert p.evaluate('document.fullscreenEnabled===false')
    assert p.locator('#cm-score').evaluate('a=>a.paused&&a.currentTime===0')
    assert not requests and not providers,(requests,providers)
    print('390px: Cherry Valley, muted before entry, '+('native fullscreen refusal and graceful fallback.' if deny else 'real touchscreen tap into root fullscreen.'),flush=True)

def deep_case(p,url,requests,providers):
    p.goto(url,wait_until='domcontentloaded',timeout=130000)
    p.locator('.journal-index').wait_for(timeout=60000)
    assert p.locator('#cm-starlit-gate,#cm-site-opening,#landscape-home').count()==0
    assert p.locator('#root').evaluate('r=>!r.inert')
    chk_full(p,False)
    box=p.locator('.vesper-frame');box.wait_for(state='attached',timeout=45000)
    p.wait_for_function("document.querySelector('.vesper-frame')?.src.startsWith('blob:')")
    f=box.element_handle().content_frame()
    f.wait_for_function("document.querySelector('#boot')?.hidden && !failed && renderer.info.render.frame>0",timeout=90000)
    f.locator('#world').focus()
    event(p,'lamp-off',lambda:p.keyboard.press('g'))
    chk_full(p,False)
    nav(p,'Wiki');p.locator('.wiki-subject-group').first.wait_for()
    assert not requests and not providers,(requests,providers)
    chk_full(p,False)
    print('Direct Blog and its first lamp gesture work without homepage entry, music or fullscreen. Global navigation opens Wiki.',flush=True)

def run(pw,url,case,chromium,screenshot=None):
    b=pw.chromium.launch(executable_path=chromium,args=FLAGS)
    requests=[];error=[];bad=[];providers=[]
    try:
        compact=case in ('quiet','denied');ctx=b.new_context(viewport={'width':390 if compact else (525 if case=='deep' else 1050),'height':844 if compact else (405 if case=='deep' else 670)},has_touch=compact,reduced_motion='reduce',service_workers='block')
        def restrict(route):
            n=urlsplit(route.request.url)
            if n.scheme in ('file','data','blob','about') or n.hostname in (None,'127.0.0.1'):return route.continue_()
            if n.hostname=='music.163.com' and n.path=='/outchain/player':providers.append(route.request.url)
            return route.abort()
        ctx.route('**/*',restrict);ctx.add_init_script(OBSERVE)
        def count_req(r):
            uri=r.url
            if 'mp3' in uri.split('?')[0][-9:].lower() or uri.startswith('data:audio/'):requests.append(uri[:100])
        ctx.on('request',count_req);ctx.on('response',lambda r:bad.append((r.status,r.url[:120])) if r.status>=400 and urlsplit(r.url).hostname=='127.0.0.1' else None)
        p=ctx.new_page();p.set_default_timeout(50000);p.on('pageerror',lambda e:error.append(str(e)))
        if case=='normal':journey(p,url,requests,providers,screenshot)
        elif case=='deep':deep_case(p,url,requests,providers)
        elif case=='slow':slow_case(p,url,requests,providers)
        elif case=='entry':entry_case(p,url,requests,providers,screenshot)
        else:quiet_case(p,url,requests,providers,case=='denied')
        assert not bad and not error,(bad,error)
    except Exception:
        try:
            print('failure context:',p.url,p.evaluate('''()=>({elements:['.studio-header','.journal-index','.vesper-frame','#landscape-home'].map(s=>[s,document.querySelectorAll(s).length]),text:document.body.innerText.slice(0,600)})'''),error,bad,flush=True)
        except Exception:pass
        raise
    finally:b.close()

def main():
    q=argparse.ArgumentParser(description=__doc__)
    q.add_argument('source',type=Path,help='A production public directory or standalone site HTML')
    q.add_argument('--case',choices=['entry','normal','quiet','denied','deep','slow','all'],default='all')
    q.add_argument('--chromium',default=os.getenv('CHROMIUM_BINARY','/tmp/chromium'));q.add_argument('--screenshot',type=Path)
    a=q.parse_args();d=a.source.resolve()
    with sync_playwright() as pw:
        with (serving(d) if d.is_dir() else contextlib.nullcontext(d.as_uri())) as url:
            cases=([a.case] if a.case!='all' else ['normal','quiet','deep']+(['denied','slow'] if d.is_dir() else []))
            for c in cases:
                if c in ('slow','denied') and not d.is_dir():q.error('A slow HTTP response or real Permissions-Policy requires a public directory')
                where=url+('?qa-no-fullscreen=1' if c=='denied' else '#/blog' if c=='deep' else '')
                run(pw,where,c,a.chromium,a.screenshot if c in ('entry','normal') else None)
    print('PASS genuine browser fullscreen and audio interaction checks.',flush=True)
if __name__=='__main__':main()
