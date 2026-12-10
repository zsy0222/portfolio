"""Attach local cue notifications to the original gallery's real physical and paper state."""
from pathlib import Path
D=Path(__file__).resolve().parent
def apply(page:bytes)->bytes:
    if b'id="cm-hall-cues"' in page: return page
    def swap(old,new):
        nonlocal page
        a,b=old.encode(),new.encode()
        if page.count(a)!=1: raise ValueError('Unrecognized gallery cue: '+old[:70])
        page=page.replace(a,b,1)
    mark=b'<script type="application/json" id="books">'
    if page.count(mark)!=1:raise ValueError('Missing gallery book marker')
    page=page.replace(mark,b'<script id="cm-hall-cues">'+(D/'hall_sfx.js').read_bytes()+b'</script>'+mark,1)
    # This event coincides with the original animated ankle arriving at its planted
    # coordinates. Velocities are real displacements, after the corridor's wall clamp.
    swap('if(u>=1){f.y=0;f.air=false;f.settle=false}', "if(u>=1){if(!f.settle&&speed>.23&&planSpeed>.19)window.cmHallCue(fast>.48?'run':'step');f.y=0;f.air=false;f.settle=false}")
    swap('state.lantern=!state.lantern;lantern.set(state.lantern);', "state.lantern=!state.lantern;lantern.set(state.lantern);window.cmHallCue(state.lantern?'lamp-on':'lamp-off');")
    swap("trip.showModal();$('#closeTrip').focus", "trip.showModal();window.cmHallCue('album-open');$('#closeTrip').focus")
    swap('if(oldFaces)paperTurn(oldFaces,direction);',"if(hasPhoto&&animate&&direction&&!loupe.open&&trip.open)window.cmHallCue('page');if(oldFaces)paperTurn(oldFaces,direction);")
    return page
