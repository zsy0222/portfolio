from pathlib import Path
import sys,json
d=Path(__file__).resolve().parent
read=lambda x:(d/x).read_text()
t=read('page.html').replace('@@PORTALCSS@@',read('portal.css')).replace('@@PORTAL@@',read('portal.html'))
src='\n;\n'.join(read(n+'.js') for n in ['tex','window','actor','props','lightstudy','craft','gallery','pointer','portal','lampwall','lantern','play'])
# Split each image into an inert ASCII record. No whole-book archive is copied
# into the JS heap at startup. Photos are read only on opening their destination.
library=json.loads(read('albums.json'))
chunks=[]
for key,book in library.items():
 assert key.isascii() and key.replace('-','').isalnum()
 for role,image_src in [('ticket',book['ticket'])]+[('photo',photo) for photo in book['photos']]:
  assert image_src.startswith('data:image/') and '<' not in image_src
  chunks.append(f'<script type="text/plain" data-archive="{key}" data-asset="{role}">'+image_src+'</script>')
tail='<!-- begin-photo-stock -->'+''.join(chunks)+'<!-- end-photo-stock -->'
t=t.replace('</body>',tail+'</body>')
t=t.replace('@@LIB@@',read('node_modules/three/build/three.min.js')).replace('@@PLATES@@',read('posters.json')).replace('@@CODE@@',src).replace('@@ALBUMS@@','local')
(d/'暮钟回廊.html').write_text(t)
