"""Makes the music of the start screen from parts of "Combat Ready", slowed to half its speed, and its entry in game/audio/tracks.json.
Not in the game for now: the start screen has another song, see start.py.

    pip install numpy pedalboard      (and ffmpeg)
    python3 tools/audio/menu.py <folder with the ten parts as WAV> [speed | riff | pulse]
"""
import json, subprocess, sys
from pathlib import Path
import wave
import numpy as np
from pedalboard import Pedalboard,LowpassFilter,HighpassFilter,Distortion,Gain,Compressor,Reverb,Limiter,time_stretch,LowShelfFilter,PeakFilter
SR=48000;D=sys.argv[1]+'/';F0=.0475;B=96000
def rd(*n):
  s=0
  for k in n:
    w=wave.open(D+k+'.wav');s=s+np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32768
  return s[int(F0*SR):]
def cut(x,a,b,pad=.25):
  n=int(pad*SR);s=x[int(a*B):int(b*B)+n].copy();return s
def tape(x,r): # slower and deeper, as a tape
  n=int(len(x)/r);t=np.arange(n)*r
  return np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
def st(x,r,semi):return time_stretch(x.T.astype(np.float32).copy(),SR,r,semi,high_quality=True).T.astype(float)
def fx(x,*p):return Pedalboard(list(p))(x.T.astype(np.float32).copy(),SR).T.astype(float)
def loop(x,n): # the tail past the end runs over the beginning
  o=x[:n].copy();t=x[n:n+SR//4];k=min(len(t),SR//4)
  if k:
    f=np.linspace(0,1,k)[:,None];o[:k]=o[:k]*np.sqrt(f)+t[:k]*np.sqrt(1-f)
  return o
def wfx(x,*p): # as if it had always been running
  return fx(np.concatenate([x[-SR:],x]),*p)[SR:]
def norm(x,rms):return x*rms/max(1e-9,np.sqrt((x**2).mean()))
def sweep(x,period,lo,hi): # a filter that opens and shuts, never quite
  out=np.zeros_like(x);N=2400;env=.5-.5*np.cos(2*np.pi*np.arange(len(x))/period)
  y=np.zeros(2);z=np.zeros(2);a=1-np.exp(-2*np.pi*(lo*(hi/lo)**env)/SR)
  for i in range(len(x)):
    y+=a[i]*(x[i]-y);z+=a[i]*(y-z);out[i]=z
  return out
bass=rd('3 Bass');syn=rd('6 Synth');dr=rd('2 Drums');rest=rd('7 Other','8 Brass','5 Strings')
# the heaviest single stroke, far down
i0=int(4*B);hit=tape(dr[i0:i0+int(.45*SR)],.36);e=np.exp(-np.arange(len(hit))/SR*3.2)[:,None]
hit=fx(np.concatenate([hit*e,np.zeros((SR*2,2))]),LowpassFilter(900),Distortion(14),LowpassFilter(1400),Reverb(room_size=.55,wet_level=.16,dry_level=.9,damping=.9));hit=hit/np.abs(hit).max()
def add(o,x,at,g):
  a=int(at);idx=(np.arange(len(x))+a)%len(o);np.add.at(o,idx,x*g)
def fin(o,name):
  o=np.concatenate([o,o,o[:SR]]);o=fx(o,HighpassFilter(34),Compressor(-20,2.2,15,200),Limiter(-2,120));n=(len(o)-SR)//2;o=o[n:2*n+0]
  o=norm(o,.11);print(name,len(o)/SR,'s peak',np.abs(o).max().round(2));return o
def A():
  b=cut(bass,28,36,.5);n=int(8*B/.5);x=loop(tape(b,.5),n)
  x=wfx(x,Distortion(16),LowpassFilter(2600),LowShelfFilter(90,4))
  sw=sweep(x,n//2,260,1700);o=norm(wfx(sw,HighpassFilter(34),LowpassFilter(150)),.075)+norm(wfx(sw,Distortion(20),HighpassFilter(95),LowpassFilter(1900)),.07)
  for k in range(0,8,4):add(o,hit,k*B/.5,.5)
  return fin(o,'A')
def Bb():
  b=cut(bass,36,40,.5);n=int(4*B/.5);x=st(b,.5,-2);x=loop(x,n) if len(x)>n else np.pad(x,((0,n-len(x)),(0,0)))
  low=norm(wfx(x,HighpassFilter(34),LowpassFilter(160)),.085);grit=norm(wfx(x,Distortion(26),HighpassFilter(110),LowpassFilter(1500),PeakFilter(420,4,.8)),.06)
  s=loop(tape(cut(syn+rest,36,40,.5),.5),n);s=norm(wfx(s,LowpassFilter(1100),Distortion(8),LowpassFilter(1100)),.022)
  q=low+grit;o=np.concatenate([q,q+s]) # first without, then with the riff
  add(o,hit,0,.55);add(o,hit,len(o)//2,.45);return fin(o,'B')
def C():
  n=int(4*B/.5);p=cut(bass,48,50,.4);x=loop(tape(p,.5),n//2);x=np.concatenate([x,x])
  x=norm(wfx(x,HighpassFilter(34),LowpassFilter(150)),.075)+norm(wfx(x,Distortion(20),HighpassFilter(95),LowpassFilter(900)),.055)
  m=loop(tape(cut(bass+syn,42,43.5,.2),.5),int(1.5*B/.5));m=fx(m,Distortion(12),LowpassFilter(1300))
  f=np.ones(len(m));f[-SR:]=np.linspace(1,0,SR);m=norm(m*f[:,None],.055)
  o=np.concatenate([x,x]);add(o,m,n,1);add(o,hit,0,.4);add(o,hit,n,.55);return fin(o,'C')
ROOT = Path(__file__).resolve().parents[2]; SHEET = ROOT / 'game/audio/tracks.json'; sheet = json.loads(SHEET.read_text())
o = {'speed': A, 'riff': Bb, 'pulse': C}[sys.argv[2] if len(sys.argv) > 2 else 'riff']()
v = np.array([np.sqrt((q ** 2).mean()) for q in np.array_split(o, 32)]); shape = ''.join(f'{round(x * 99):02d}' for x in v / v.max())
lead, tick, long = sheet['leadIn'], sheet['tick'], len(o)
# The loop runs on a little past its end, and decoders add silence of their own; the player finds the tick.
o = np.concatenate([np.zeros((round(lead * SR), 2)), o, o[:SR // 5]]); o[round(tick * SR)] = .8
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-ac', '1', '-ar', '24000', '-b:a', '40k', str(ROOT / 'assets/audio/menu.mp3')], input=o.astype(np.float32).tobytes(), check=True)
sheet['tracks']['menu'] = {'name': 'Combat Ready, far below', 'bpm': 60, 'made': 60, 'layers': ['menu'], 'sections': [{'name': 'loop', 'from': 0, 'to': round(long / SR / 4)}], 'shape': shape}
SHEET.write_text(json.dumps(sheet, indent=2) + '\n')
