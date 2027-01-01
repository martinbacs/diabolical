# The sound of the film "The giant stands up", mixed from the game's own finished sounds: python3 tools/film/sound.py heard.json out.wav
import json,subprocess,sys
import numpy as np
SR=48000;END=13.8;N=int(SR*END);A='assets/audio/';rng=np.random.default_rng(3)
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).astype(np.float64)
def sfx(n): 
    try: return load(f'{A}sfx/{n}.mp3')
    except subprocess.CalledProcessError: return load(f'{A}sfx/{n}.wav')
def dull(x,hz,order=2):
    F=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(f[:,None]/hz)**(2*order))**.5,len(x),axis=0)
def slow(x,k): # lower and longer, like something larger
    n=int(len(x)*k);t=np.arange(n)/k;i=np.arange(len(x));return np.stack([np.interp(t,i,x[:,c]) for c in (0,1)],1)
def far(x,wet=.5,long=2.6): # the size of the place
    n=int(SR*long);t=np.arange(n)/SR;ir=rng.normal(size=(n,2))*np.exp(-t*2.6)[:,None];ir=dull(ir,1400,1);ir/=np.sqrt((ir**2).sum(0));m=len(x)+n
    w=np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(ir,m,axis=0),m,axis=0);d=np.zeros((m,2));d[:len(x)]=x;return d*(1-wet*.5)+w*wet
mix=np.zeros((N,2))
def put(x,t,db=0,fin=0,fout=0):
    x=x.copy();k=10**(db/20)
    if fin:n=min(len(x),int(fin*SR));x[:n]*=np.linspace(0,1,n)[:,None]**2
    if fout:n=min(len(x),int(fout*SR));x[-n:]*=np.linspace(1,0,n)[:,None]**2
    a=int(t*SR);b=min(N,a+len(x));
    if b>a:mix[a:b]+=x[:b-a]*k
LOOSE,TEAR,HANG,SLIP,DROP,SLAM=2.5,3.5,7.4,8.65,9.1,10.85;CAST=11.55;LAND=CAST+1.67
w=dull(load(A+'ambience.mp3'),900)[:int(SR*END)];tt=np.arange(len(w))/SR;g=np.interp(tt,[0,1.0,2.2,2.45,4,7.4,9,10.6,10.8,11.4,13.8],[.4,.5,.5,.05,.1,1,1,.5,0,.45,.45]);put(w*g[:,None],0,-10)
put(far(dull(sfx('giantHeart1'),400),.3),1.35,-9)
# It comes loose, twice.
put(far(dull(sfx('blastCrack1'),1500),.45),LOOSE,-4);put(far(dull(sfx('weight1'),600),.4),LOOSE,-4)
put(far(slow(dull(sfx('blastCrack2'),1400),1.15),.45),LOOSE+.6,-2);put(dull(sfx('rubble1'),1500),LOOSE+.65,-6)
# It tears off the floor, and one cord after the other gives.
put(far(slow(dull(sfx('caulTear1'),2000),1.4),.4),TEAR,-2);put(far(dull(sfx('collapse1'),900),.4),TEAR+.05,-4)
put(far(slow(dull(sfx('giantGroan1'),800),1.5),.45),TEAR+.5,-5,.4,1)
for i,(t,n,d) in enumerate([(4.5,'blastCrack1',-9),(4.85,'harpSnap1',-9),(5.15,'blastCrack2',-10),(5.5,'rubble2',-8),(5.9,'blastCrack1',-13),(6.3,'rubble3',-12)]):put(far(dull(sfx(n),1500-150*i),.5),t,d)
t=np.arange(int(SR*4.6))/SR;air=rng.normal(size=(len(t),2));put(dull(air,130,1)*np.interp(t,[0,1,2.6,4.6],[0,1,.7,0])[:,None],TEAR,-9)
# The calm: wind, and its heart.
for t,d in ((7.15,-9),(8.0,-7)):put(far(dull(sfx('giantHeart1'),420),.35),t,d)
# It slips, and is let go.
put(far(dull(sfx('blastCrack2'),1700),.3),SLIP,-3);put(dull(sfx('rubble1'),1500),SLIP+.05,-5)
n=int(SR*(SLAM-DROP));t=np.arange(n)/n;air=rng.normal(size=(n,2));lo,hi=dull(air,160),dull(air,520);q=(t**2)[:,None];put((lo*(1-q)*1.3+hi*q)*q*.9,DROP,0,0,.02)
put(far(slow(dull(sfx('giantGroan1'),700),.9),.3),DROP,-9,.1,.3)
for i in range(9):
    s=SLIP+.2+i*.235
    if s<SLAM-.55:put(dull(sfx(f'step{i%4+1}'),1500),s,-15)
put(dull(sfx('dash1'),1700),SLAM-.5,-11)
# Down.
put(far(sfx('slam1'),.45),SLAM,0);put(far(slow(dull(sfx('blast1'),800),1.35),.35),SLAM,-3);put(far(dull(sfx('collapse1'),1300),.4),SLAM+.05,-3);put(far(dull(sfx('rubble3'),1500),.4),SLAM+.45,-6)
t=np.arange(int(SR*2.4))/SR;air=rng.normal(size=(len(t),2));put(dull(air,480)*np.interp(t,[0,.15,1.2,2.1,2.4],[0,1,.55,.7,0])[:,None]*.5,SLAM+.1,-10)
put(dull(sfx('land1'),1800),LAND,-5);put(far(dull(sfx('weight1'),700),.3),LAND,-7)
cut=int((END-.12)*SR);mix[cut:]*=np.exp(-np.arange(N-cut)/SR*60)[:,None]
mix=dull(mix,9000,1);mix*=.95;mix=np.tanh(mix*1.05)/1.05
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',sys.argv[2]],input=mix.astype(np.float32).tobytes(),check=True)
for a in np.arange(0,END,.5):
    s=mix[int(a*SR):int((a+.5)*SR)];print(f'{a:4.1f}{20*np.log10(np.sqrt((s**2).mean())+1e-9):6.0f}',end=' ')
print()
