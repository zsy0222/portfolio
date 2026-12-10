"""Apply the sound edition to a complete, domain-configured double-page portfolio."""
from pathlib import Path
import json,base64,argparse
from runpy import run_path
from hall_audio import apply as cue_hall
P=Path(__file__).resolve().parent
SCORE_URL='/assets/audio/home-nocturne.mp3'
PRODUCTION='Chenmu-Portfolio-Starlit.html'
def audio_src():return b'data:audio/mpeg;base64,'+base64.b64encode((P/'assets'/'home-nocturne.mp3').read_bytes())
def jsx_script(path,ident):
    code=(P/path).read_bytes()
    if b'</script' in code.lower():raise ValueError(path)
    return b'<script id="'+ident+b'">'+code+b'</script>'
def enable_audio(page):
    marker = b'id="cm-night-controls"'
    if marker in page:
        if b'id="cm-starlit-gate"' in page:
            raise ValueError("Use the pre-sound photo-spread edition to rebuild the Cherry Valley entrance.")
        return page
    # Remove only the historical site-wide title card. The native gallery loader remains.
    opening = run_path(str(P.parent / 'gallery' / 'site_opening.py'))
    for component in ('STYLE','LEAF'):
        block = opening[component].encode()
        if page.count(block) != 1:
            raise ValueError(f"Unexpected site opening {component} in the input edition")
        page = page.replace(block, b'', 1)
    a=page.index(b'const vesperHTML="')+len('const vesperHTML=')
    b=page.index(b';\nfunction scrollToBlogWriting',a)
    original=json.loads(page[a:b]).encode()
    patched=cue_hall(original)
    page=page[:a]+json.dumps(patched.decode(),ensure_ascii=False).replace('<',r'\u003c').encode()+page[b:]
    entry=(P/'entry.html').read_bytes()
    assert entry.count(b'@@CM_SCORE@@')==1 and marker in entry
    components=jsx_script('sfx_engine.js',b'cm-star-effects')+jsx_script('official.js',b'cm-official-source')+entry.replace(b'@@CM_SCORE@@',audio_src())
    i=page.index(b'<body>')+len(b'<body>')
    return page[:i]+components+page[i:]
def external_score(page,root):
    """Keep the launch document light. The media is loaded after opting in."""
    source=audio_src()
    assert page.count(source)==1
    dest=Path(root)/SCORE_URL.lstrip('/')
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_bytes((P/'assets'/'home-nocturne.mp3').read_bytes())
    return page.replace(source,SCORE_URL.encode(),1)
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('input',type=Path);ap.add_argument('-o',type=Path,default=P/PRODUCTION)
    a=ap.parse_args();a.o.write_bytes(enable_audio(a.input.read_bytes()));print(a.o,a.o.stat().st_size)
if __name__=='__main__':main()
