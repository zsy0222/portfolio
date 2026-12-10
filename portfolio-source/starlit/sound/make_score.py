"""星河夜航 · an original, repeatable instrumental for the Chenmu portfolio home page.

Compose and render 24 measures in D-flat major. Only synthesized instruments are
used. No soundfont, recording, sampled melody, or external service is required.
Requires Python with NumPy and SciPy, and FFmpeg on PATH.
Usage: python make_score.py [output.mp3] [--wav reference.wav]
"""
from pathlib import Path
import argparse, math, subprocess
import numpy as np
from scipy import signal

SR=44100
BPM=64
# Distinct cadence timings at the ends of each line; the return breath is part of the score.
TEMPI=[1.02,1.00,.985,1.01,.984,1,1.028,1.07, 1,.98,.985,1.017,.968,.984,1.023,1.055, 1.005,.991,.978,1.019,.984,1.012,1.055,1.095]
BAR=np.r_[0,np.cumsum(np.array(TEMPI)*4*60/BPM)]
DURATION=float(BAR[-1]);N=int(round(DURATION*SR))
# Harmonic voicings, bottom to top. A few inversions keep the bass line singing.
V={'D':[37,44,53,56,60,63], 'Bm':[34,41,49,53,56,60], 'G':[42,49,53,58,61,68],
   'As':[44,51,54,58,61,63], 'F':[41,44,49,56,60,63], 'Em':[39,46,54,58,61,65],
   'Am':[44,51,55,60,63,70], 'Gb':[34,42,49,53,58,61], 'Ab':[36,44,51,54,60,63]}
CH=['D','Bm','G','As','F','Em','G','Am', 'Bm','F','Gb','Em','G','D','As','Am', 'D','Bm','Em','G','F','As','Am','D']
# Melody entries are (beat, MIDI note, held beats, emphasis). Rests are intentional.
TUNE=[
[(.38,68,.94,.90),(1.56,65,.52,.72),(2.28,63,1.40,.80)],
[(.78,61,.82,.75),(1.89,65,.88,.92),(3.13,68,.50,.76)],
[(.20,70,1.62,1.0),(2.36,68,.48,.75),(3.06,65,.90,.80)],
[(.58,63,1.26,.88),(2.25,61,.47,.65),(3,63,.82,.72)],
[(.28,65,.90,.93),(1.50,68,.48,.83),(2.15,72,1.26,.96)],
[(.56,70,.96,.90),(1.9,66,.56,.70),(2.72,65,.95,.84)],
[(.34,63,1.25,.87),(2.20,61,.82,.68),(3.30,58,.37,.58)],
[(.59,60,.82,.80),(1.82,63,1.17,.77)],
[(.31,65,.78,.85),(1.44,68,.61,.81),(2.46,73,1.28,1)],
[(.34,72,.75,.88),(1.44,68,.64,.71),(2.43,65,1.20,.79)],
[(.42,66,.99,.91),(1.83,70,.49,.78),(2.49,73,1.06,.92)],
[(.51,75,1.35,1),(2.21,73,.53,.79),(3.16,70,.70,.74)],
[(.18,73,.90,.93),(1.51,70,.47,.79),(2.29,68,.85,.79),(3.43,65,.38,.62)],
[(.26,63,.94,.81),(1.62,65,.68,.68),(2.56,68,1.07,.84)],
[(.63,70,1.02,.90),(2.06,68,.59,.75),(2.94,66,.65,.78)],
[(.26,63,1.23,.82),(2.25,60,.73,.65)],
[(.40,68,.92,.85),(1.54,65,.46,.69),(2.30,63,1.58,.76)],
[(.79,61,.85,.71),(1.97,65,.74,.80),(3.12,68,.57,.67)],
[(.56,70,1.45,.92),(2.44,66,1.06,.76)],
[(.23,65,.60,.70),(1.28,63,.75,.70),(2.43,61,1.22,.78)],
[(.36,65,1.09,.84),(1.88,68,.72,.78),(2.95,72,.76,.80)],
[(.55,70,1.12,.80),(2.18,68,.52,.65),(3.06,63,.67,.63)],
[(.35,66,.75,.73),(1.56,63,.65,.62),(2.58,60,.85,.67)],
[(.48,61,2.55,.79)]
]
# Bass and middle voice are a quiet broken accompaniment (offset, voicing index).
FIG=[[(.07,0),(.82,1),(1.48,2),(2.84,3),(3.55,4)],[(.04,0),(.94,1),(1.76,3),(2.46,2),(3.32,4)],
     [(.04,0),(1.09,2),(1.84,3),(2.58,1),(3.38,4)],[(.06,0),(1.07,1),(1.78,3),(2.56,2)]]
def hz(n):return 440*2**((n-69)/12)

def render():
 rng=np.random.default_rng(145715)
 # The extra work area lets sustained notes cross the repeat boundary naturally.
 mix=np.zeros((N+SR*9,2),np.float32)
 def add(t,a,pan,gain=1):
  pos=int(round(t*SR));k=min(len(a),len(mix)-pos);theta=(pan+1)*math.pi/4
  mix[pos:pos+k,0]+=a[:k]*(math.cos(theta)*gain)
  mix[pos:pos+k,1]+=a[:k]*(math.sin(theta)*gain)
 def piano(when,key,held,vel,lead=False):
  f=hz(key);length=min(6.7,held+2.9);t=np.arange(round(length*SR),dtype=np.float32)/SR
  # Inharmonic partials with independent loss rates. A muted hammer still produces a
  # small woody transient, and softly detuned strings bloom after the attack.
  a=np.zeros_like(t);B=.000105+.000073*(f/700)**1.15
  parts=[1,.59,.35,.19,.135,.091,.053,.043,.025,.017]
  for i,scale in enumerate(parts,1):
   fi=f*i*np.sqrt(1+B*i*i)
   if fi>.41*SR:break
   wt=2*np.pi*fi*t;ph=rng.uniform(-.32,.32)
   loss=(.70+(f/2400)**.56+.057*i**1.44)*(1 if lead else .93)
   fast=np.exp(-t*(2.8+.54*i));slow=np.exp(-t*loss)
   body=(.26*fast+.74*slow)*(1-np.exp(-t/(.004+.0003*i)))
   split=.00062+.00014*rng.random()
   vib=.75*np.sin(wt+ph)+.25*np.sin(wt*(1+split)+ph)
   a+=scale*(vel**(.22*(i-1)))*.6*vib*body
  noise=rng.standard_normal(min(len(t),round(.055*SR))).astype(np.float32)
  noise=signal.sosfilt(signal.butter(2,[190,2300],fs=SR,btype='bandpass',output='sos'),noise)
  a[:len(noise)]+=.036*noise*np.exp(-t[:len(noise)]/.009)
  a*=np.exp(-np.maximum(t-held,0)/.26)*(1-np.exp(-t/.0035))
  a[-min(len(a),1100):]*=np.linspace(1,0,min(len(a),1100))
  pan=float(np.clip((key-55)/82+rng.uniform(-.045,.045),-.34,.32));add(when,a,pan,vel**1.7*(1 if lead else .84))
 def bow(when,key,sustain,amp,pan):
  t=np.arange(round(sustain*SR),dtype=np.float64)/SR;vibHz=4.74+rng.uniform(-.4,.30)
  vib=np.sin(2*np.pi*vibHz*t+rng.random())*.00165*(.45+.55*(1-np.exp(-t/1.4)))
  ph=np.cumsum(hz(key)*(1+vib+.00065*np.sin(t*1.98+rng.random())))*2*np.pi/SR
  e=np.sin(np.pi*np.minimum(1,t/sustain))**1.15 * (1+.065*np.sin(2.7*t))
  a=np.sin(ph)+.31*np.sin(2*ph+.13)+.20*np.sin(3*ph+.33)+.100*np.sin(4*ph-.25)+.062*np.sin(5*ph+.30)+.032*np.sin(7*ph)
  add(when,(e*a).astype(np.float32),pan,amp)
 for m,kind in enumerate(CH):
  beat=(BAR[m+1]-BAR[m])/4;at=lambda b:BAR[m]+b*beat
  arc=.68+.065*np.sin((m+1)/24*np.pi)+(.057 if 8<=m<16 else 0)
  for b,k in FIG[m%4]:
   if m==23 and b>1.8:continue
   vel=(.59 if k==0 else .47 if k==1 else .42)*(1.14 if 8<=m<15 else 1)*rng.uniform(.92,1.06)
   piano(at(b+rng.uniform(-.018,.018)),V[kind][k],beat*(2.70 if k==0 else 1.48),vel)
  for b,n,d,v in TUNE[m]:piano(at(b+rng.uniform(-.014,.014)),n,d*beat+.53,v*arc,True)
  # Sustained inner tones emerge beneath the second phrase, thinning again before the cadence.
  if 4<=m<22 and m not in (7,15,19):
   loud=(.034 if 8<=m<16 else .021)
   bow(at(.06),V[kind][2]-12,beat*4.65,loud,-.26)
   if 9<=m<=15:bow(at(.5),V[kind][3],beat*3.8,loud*.62,.35)
 # Cylindrical repeated time: fold the release of the final chord under the first bar.
 dry=mix[:N].copy();tail=mix[N:];dry[:len(tail)]+=tail
 # Short wooden-room reflections, then an independent dense stereo tail.
 wet=np.zeros_like(dry)
 for ch in range(2):
  impulseN=int(1.6*SR);t=np.arange(impulseN)/SR
  hiss=signal.sosfilt(signal.butter(2,[130,3700],fs=SR,btype='bandpass',output='sos'),rng.standard_normal(impulseN))
  ir=hiss*np.exp(-4.7*t)*(1-np.exp(-t/.041));ir=ir/np.linalg.norm(ir)*.14
  ir[:round(.017*SR)]=0
  for delay,g in ((.018,.105),(.033,.07),(.052,.056),(.073,.043)):
   ir[int(round((delay+ch*.0031)*SR))]+=g
  source=(.64*dry[:,ch]+.36*dry[:,1-ch]);r=signal.fftconvolve(source,ir,mode='full')
  wet[:,ch]=r[:N];wet[:len(r)-N,ch]+=r[N:]
 master=(dry+wet).astype(np.float64);master-=np.mean(master,axis=0)
 # Smooth the subsonic movement without introducing a discontinuity at bar one.
 pad=SR//5;sos=signal.butter(2,34,fs=SR,btype='highpass',output='sos')
 master=signal.sosfilt(sos,np.vstack([master[-pad:],master]),axis=0)[pad:]
 master*=.73/max(np.max(np.abs(master)),1e-8)
 return np.round(np.clip(master,-1,1)*32767).astype('<i2')

def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('out',type=Path,nargs='?',default=Path(__file__).resolve().parent/'assets/home-nocturne.mp3')
 p.add_argument('--wav',type=Path);a=p.parse_args();a.out.parent.mkdir(parents=True,exist_ok=True)
 audio=render()
 if a.wav:
  import wave
  with wave.open(str(a.wav),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(audio.tobytes())
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','pipe:0',
  '-codec:a','libmp3lame','-b:a','144k','-write_xing','1','-id3v2_version','3','-metadata','title=星河夜航',
  '-metadata','album=Chenmu Portfolio · Night Studies','-metadata','comment=Original procedural score. Felt piano and bowed strings.',str(a.out)],input=audio.tobytes(),check=True)
 diff=np.max(np.abs(audio[0].astype(int)-audio[-1].astype(int)));print(a.out,f'{N/SR:.3f}s',a.out.stat().st_size,'bytes, boundary difference',diff,'pcm units',flush=True)
if __name__=='__main__':main()
