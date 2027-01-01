# The sound of the film "The giant stands up", mixed from the game's own finished sounds: python3 tools/film/sound.py heard.json out.wav
import json,subprocess,sys
import numpy as np
SR=48000;END=18.6;N=int(SR*END);A='assets/audio/';rng=np.random.default_rng(3)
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
HIT,BLOW,TEAR=2.5,7.5,9.75
# The fight, and the music cut dead by the last hit. 114 beats a minute: bar 20 on, a quarter of a second of lead-in.
bar=4*60/114
for l in ('bass','drums','tune'):
    m=load(f'{A}{l}.mp3');a=int((.25+bar*20)*SR);put(m[a:a+int((HIT+.012)*SR)],0,-3,0,.012)
n=0
for t,k in json.load(open(sys.argv[1])):
    if t<HIT and k in('shot','hit'):n+=1;put(sfx(f'{k}{n%4+1}'),t,-14 if k=='shot' else -13)
put(far(dull(sfx('slump1'),1800),.5),HIT,-3);put(far(dull(sfx('weight1'),700),.4),HIT,-9)
# Near silence: only the wind, far off, and it stops for a breath before the blow.
w=dull(load(A+'ambience.mp3'),900)[:int(SR*16.1)];g=np.ones(len(w));tt=np.arange(len(w))/SR+HIT;g=np.interp(tt,[HIT,HIT+1.2,7.0,7.3,BLOW+.2,11,18.6],[0,1,1,0,.0,1,1]);put(w*g[:,None],HIT,-13)
put(far(dull(sfx('giantHeart1'),400),.3),4.55,-10)
# It strains.
x=slow(dull(sfx('giantWake1'),1100),1.25)[:int(SR*1.9)];put(x,5.4,-13,1.5,.12)
put(dull(sfx('rubble1'),1500),6.1,-8);put(dull(sfx('rubble2'),1500),6.75,-6)
# The blow, and the long way down along it.
put(far(sfx('slam1'),.45),BLOW,-1);put(far(slow(dull(sfx('blast1'),900),1.35),.35),BLOW,-4);put(far(slow(dull(sfx('giantWake1'),1300),1.15)[int(SR*.9):],.4),BLOW+.25,-5,.1,1)
t=np.arange(int(SR*3.3))/SR;air=rng.normal(size=(len(t),2));lo,hi=dull(air,230),dull(air,620);q=np.interp(t,[0,.5,1.5,3.3],[0,.6,1,0])[:,None];put((lo*(1-q)+hi*q)*q*.55,BLOW+.1,-9)
# The robe tears.
put(far(slow(dull(sfx('caulTear1'),2200),1.25),.4),TEAR-.05,0);put(far(dull(sfx('blastCrack2'),1600),.4),TEAR,-4);put(dull(sfx('rubble3'),1600),TEAR+.5,-4);put(dull(sfx('rubble1'),1400),TEAR+.95,-7)
# It stands. One step of weight, then room to look.
put(far(dull(sfx('slam2'),420),.5),10.85,-5)
put(far(dull(sfx('eyeOpen1'),1500),.45),12.5,-3)
put(far(dull(sfx('kindle1'),1300),.35),13.25,-6,0,1);put(far(slow(dull(sfx('giantRoar1'),1000),1.25),.55),13.45,-4,.05,.8)
for i,d in enumerate([.55,1.45,2.35]):put(far(dull(sfx('giantHeart1'),420),.35),13.3+d,-6-i)
t=np.arange(int(SR*2.6))/SR;air=rng.normal(size=(len(t),2));q=np.interp(t,[0,1.2,1.9,2.6],[0,1,.5,0])[:,None];put(dull(air,420)*q*.5,15.7,-12)
put(far(dull(sfx('giantGroan1'),900),.35),17.1,-5,.1,.1)
cut=int((END-.12)*SR);mix[cut:]*=np.exp(-np.arange(N-cut)/SR*60)[:,None]
mix=dull(mix,9000,1);mix*=.95;mix=np.tanh(mix*1.05)/1.05
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',sys.argv[2]],input=mix.astype(np.float32).tobytes(),check=True)
for a in np.arange(0,END,.5):
    s=mix[int(a*SR):int((a+.5)*SR)];print(f'{a:4.1f}{20*np.log10(np.sqrt((s**2).mean())+1e-9):6.0f}',end=' ')
print()
