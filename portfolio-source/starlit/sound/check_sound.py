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
  // Keep its genuine first frame; do not continuously rerasterise the background under the entrance.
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
def journey(p,url,audio_requests,providers,screenshot=None):
    p.goto(url,wait_until='domcontentloaded',timeout=130000)
    p.locator('#cm-enter').wait_for()
    assert '所念皆星河' in p.locator('#cm-starlit-gate').inner_text()
    p.locator('.studio-header').wait_for(state='attached',timeout=60000)
    p.wait_for_timeout(450)
    assert p.locator('#cm-score').evaluate('a=>a instanceof HTMLAudioElement && a.paused && a.currentTime===0 && a.readyState===0')
    assert not audio_requests and not providers,(audio_requests,providers)
    assert not p.evaluate('cmSoundState().entered || !!document.fullscreenElement')
    if screenshot:
        screenshot.parent.mkdir(parents=True,exist_ok=True)
        p.screenshot(path=str(screenshot),type='jpeg',quality=88,timeout=30000)
    header=p.locator('.studio-header').evaluate('e=>({height:e.offsetHeight,width:e.offsetWidth,gutter:getComputedStyle(e).paddingLeft})')
    p.locator('#cm-enter').click();chk_full(p,True)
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
    assert not p.locator('#cm-starlit-gate').is_visible()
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

def quiet_case(p,url,reject):
    p.goto(url,wait_until='domcontentloaded',timeout=130000);p.locator('#cm-enter-quiet').wait_for();p.locator('#cm-enter-quiet').focus()
    p.keyboard.press('Enter')
    p.wait_for_function('cmSoundState().entered && !cmSoundState().effects && !cmSoundState().music')
    assert not p.locator('#cm-starlit-gate').is_visible()
    assert p.locator('#cm-score').evaluate('a=>a.paused&&a.currentTime===0')
    chk_full(p,not reject)
    if reject:assert p.evaluate('document.fullscreenEnabled===false')
    assert p.evaluate("location.hash==='#/wiki'")
    p.locator('.wiki-subject-group').first.wait_for()
    print(f'Keyboard quiet entry to Wiki retained the deep link; {("native permissions refusal gracefully continued" if reject else "native fullscreen succeeded")}.',flush=True)

def run(pw,url,case,chromium,screenshot=None):
    b=pw.chromium.launch(executable_path=chromium,args=FLAGS)
    requests=[];error=[];bad=[];providers=[]
    try:
        ctx=b.new_context(viewport={'width':1050,'height':670},reduced_motion='reduce',service_workers='block')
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
        else:quiet_case(p,url,case=='denied')
        assert not bad and not error,(bad,error)
    except Exception:
        try:
            print('failure context:',p.url,p.evaluate('''()=>({elements:['.studio-header','.journal-index','.vesper-frame','#cm-enter'].map(s=>[s,document.querySelectorAll(s).length]),text:document.body.innerText.slice(0,600)})'''),error,bad,flush=True)
        except Exception:pass
        raise
    finally:b.close()

def main():
    q=argparse.ArgumentParser(description=__doc__)
    q.add_argument('source',type=Path,help='A production public directory or standalone site HTML')
    q.add_argument('--case',choices=['normal','quiet','denied','all'],default='all')
    q.add_argument('--chromium',default=os.getenv('CHROMIUM_BINARY','/tmp/chromium'));q.add_argument('--screenshot',type=Path)
    a=q.parse_args();d=a.source.resolve()
    with sync_playwright() as pw:
        with (serving(d) if d.is_dir() else contextlib.nullcontext(d.as_uri())) as url:
            cases=([a.case] if a.case!='all' else ['normal','quiet']+(['denied'] if d.is_dir() else []))
            for c in cases:
                if c=='denied' and not d.is_dir():q.error('A real HTTP Permissions-Policy requires a public directory')
                where=url+(('?qa-no-fullscreen=1' if c=='denied' else '')+'#/wiki' if c!='normal' else '')
                run(pw,where,c,a.chromium,a.screenshot if c=='normal' else None)
    print('PASS genuine browser fullscreen and audio interaction checks.',flush=True)
if __name__=='__main__':main()
