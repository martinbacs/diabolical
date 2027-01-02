import numpy as np,sys
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
W,H=2400,1500;U=430 # drawn large, shrunk at the end
G={
'D':(.74,[[(0,1),(.47,1),(.74,.76),(.74,.24),(.47,0),(0,0)]],[[(.25,.78),(.4,.78),(.49,.68),(.49,.32),(.4,.22),(.25,.22)]]),
'I':(.25,[[(-.05,1),(.3,1),(.25,.88),(.25,.12),(.3,0),(-.05,0),(0,.12),(0,.88)]],[]),
'A':(.82,[[(.24,1),(.56,1),(.84,0),(.56,0),(.52,.17),(.29,.17),(.25,0),(-.03,0)]],[[(.4,.8),(.475,.37),(.335,.37)]]),
'B':(.72,[[(0,1),(.49,1),(.68,.85),(.68,.63),(.58,.52),(.73,.39),(.73,.17),(.52,0),(0,0)]],[[(.25,.8),(.39,.8),(.44,.75),(.44,.66),(.39,.61),(.25,.61)],[(.25,.42),(.42,.42),(.48,.36),(.48,.26),(.42,.2),(.25,.2)]]),
'O':(.78,[[(.25,1),(.53,1),(.78,.76),(.78,.24),(.53,0),(.25,0),(0,.24),(0,.76)]],[[(.33,.78),(.45,.78),(.53,.68),(.53,.32),(.45,.22),(.33,.22),(.25,.32),(.25,.68)]]),
'L':(.6,[[(0,1),(.25,1),(.25,.24),(.56,.24),(.64,.34),(.58,0),(0,0)]],[]),
'C':(.72,[[(.25,1),(.5,1),(.74,.8),(.66,.6),(.49,.7),(.44,.78),(.33,.78),(.25,.68),(.25,.32),(.33,.22),(.44,.22),(.49,.32),(.68,.42),(.74,.22),(.5,0),(.25,0),(0,.24),(0,.76)]],[]),
}
def warp(x,y): # leans forward, climbs, and comes nearer towards the end
  x=x+.2*y; t=x/8.3; s=.84+.34*t; a=.115
  X=(x*(.9+.1*t)); Y=y*s
  return X*np.cos(a)-Y*np.sin(a)*0+0, Y+X*np.sin(a)*1.0
def P(pts,ox=0,sc=1,oy=0):
  o=[]
  for i in range(len(pts)):
    a,b=pts[i],pts[(i+1)%len(pts)]
    for k in range(8):
      f=k/8;x,y=a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f
      X,Y=warp(ox+x*sc,oy+y*sc);o.append((190+X*U*.62,H-330-Y*U*.95))
  return o
im=Image.new('L',(W,H));d=ImageDraw.Draw(im);solid=Image.new('L',(W,H));x=0
word='DIABOLICAL'
for i,c in enumerate(word):
  w,f,h=G[c];sc=1;oy=0
  f=[list(q) for q in f]
  if i==0: # its foot runs out into a blade under the whole name
    sc=1.28;oy=-.2
    f=[[(-.1,1.06),(.47,1),(.74,.76),(.74,.27),(.62,.13),(4.75,.075),(.45,-.1),(-.28,-.16),(0,.1),(0,.9)]]
  if i==9:
    sc=1.28;oy=-.0
    f=[[(-.04,.98),(.12,1.2),(.25,1),(.25,.22),(.52,.2),(1.02,.36),(.66,0),(0,0)]]
  for q in f:d.polygon(P(q,x,sc,oy),fill=255)
  for q in h:d.polygon(P(q,x,sc,oy),fill=0)
  if i<9:x+=w*sc+.1-(.1 if c=='A' or word[i+1]=='A' else 0)
m=np.asarray(im)>127
D0=nd.distance_transform_edt(m);O0=nd.distance_transform_edt(~m)
sd=nd.gaussian_filter(np.where(m,D0-.5,.5-O0),2.2) # the steps of the pixels ironed out
D=np.maximum(sd,0);O=np.maximum(-sd,0)
rng=np.random.default_rng(4)
def noise(sx,sy,seed):
  r=np.random.default_rng(seed).standard_normal((H,W));r=nd.gaussian_filter(r,(sy,sx));return r/r.std()
# chisel: the faces rise to a ridge in the middle of every stroke
def nrm(h,b):
  h=nd.gaussian_filter(h,b);gy,gx=np.gradient(h);return -gx,gy # up is positive
nx,ny=nrm(np.minimum(D,70),1.6)
ang=np.arctan2(ny,nx);strength=np.clip(np.hypot(nx,ny),0,1)
yy,xx=np.mgrid[0:H,0:W]
base=H-330-np.sin(.115)*(xx-150)/.62*.95 # the line the letters stand on
t=np.clip((base-yy)/(U*.95*(.84+.34*(xx-150)/2150)),-.25,1.25) # 0 foot, 1 head
def ramp(v,st):
  return np.stack([np.interp(v,[s[0] for s in st],[s[1][k]/255 for s in st]) for k in range(3)],-1)
# painted streaks along the faces
st=noise(3,26,1)*.5+nd.rotate(noise(22,3,2),0,reshape=False)*.5
q=t+.035*st
lightf=np.clip((ny*.85-nx*.5)*1.05,-1,1)  # faces to the upper left are lit
gold_hi=ramp(q,[(-.2,(255,120,30)),(.05,(255,150,40)),(.3,(255,196,60)),(.55,(255,232,120)),(.7,(255,255,225)),(.8,(255,226,110)),(1.1,(255,248,190))])
gold_lo=ramp(q,[(-.2,(70,4,16)),(.1,(120,10,14)),(.35,(186,34,12)),(.6,(226,86,14)),(.78,(150,30,14)),(1.1,(240,140,30))])
k=np.clip(.5+.62*lightf+.07*st,0,1)[...,None]
k=k*k*(3-2*k)
face=gold_lo*(1-k)+gold_hi*k
# a hard ridge light, dark roots
ridge=np.clip(1-strength*1.25,0,1)[...,None]*(D>6)[...,None]
face=face*(1-ridge*.55)+np.array([1,.93,.62])*ridge*.55
edge=np.exp(-((D-3)/3.2)**2)[...,None]*np.clip(.3+lightf,0,1)[...,None]
face=np.clip(face+edge*.5,0,1)
# a cold steel rim round it all, bevelled the other way
R=30
bx,by=nrm(np.where(O<R,np.minimum(O,R-O)*1.0,0)*1.0,1.5)
gox,goy=nrm(-np.minimum(O,90),2.5)
lr=np.clip(goy*.9-gox*.45,-1,1)*np.where(O<R*.5,-1,1)
kr=np.clip(.45+.55*lr+.1*noise(14,4,5),0,1)[...,None]
steel=ramp(kr[...,0],[(0,(8,14,60)),(.35,(24,62,150)),(.62,(70,150,225)),(.85,(190,236,255)),(1,(255,255,255))])
out=np.zeros((H,W,4))
def over(c,a):
  a=np.clip(a,0,1)[...,None];out[...,:3]=out[...,:3]*(1-a)+c*a;out[...,3:]=out[...,3:]*(1-a)+a
S=lambda v,w=1.5:np.clip(v/w+.5,0,1)
hull=S(R-O)
# depth: the block runs back, down and to the left
deep=np.zeros((H,W));N=46
acc=np.zeros((H,W));lay=np.zeros((H,W))
for i in range(N,0,-1):
  s=nd.shift(hull,(i*.95,-i*.55),order=1);lay=np.where(s>.5,i/N,lay);acc=np.maximum(acc,s)
o2=np.maximum(0,nd.gaussian_filter(nd.distance_transform_edt(acc<.5)-nd.distance_transform_edt(acc>=.5),2))
over(np.array([.012,.004,.04]),S(9-o2,2))
side=ramp(lay+.05*nd.gaussian_filter(noise(8,30,8),3),[(0,(60,16,110)),(.5,(40,8,60)),(1,(12,2,24))])
acc=np.clip((acc-.05)/.95,0,1);over(side,acc)
over(np.array([.01,.01,.06]),S(R+4-O))
over(steel,hull)
over(np.array([.05,.0,.03]),S(5-O,2))
over(face,S(sd,2))
# glints
def star(cx,cy,r,rot=.0):
  X,Y=xx-cx,yy-cy;l=np.hypot(X,Y);a=np.exp(-(np.abs(X)/r*3+np.abs(Y)/r*55))+np.exp(-(np.abs(Y)/r*3+np.abs(X)/r*55))+np.exp(-(l/r*7)**2)*1.1+.35*np.exp(-(l/r*2.6)**2)
  return np.clip((a-.02)/.98,0,1)
gl=np.zeros((H,W))
idx=np.argwhere(m);
def near(fx,fy):
  p=np.array([fy*H,fx*W]);return idx[((idx-p)**2).sum(1).argmin()][::-1]
for fx,fy,r in [(.05,.3,150),(.955,.06,190),(.5,.33,90)]:
  cx,cy=near(fx,fy);gl=np.maximum(gl,star(cx,cy,r))
over(np.array([1,1,1.0]),gl)
A=Image.fromarray((np.clip(out,0,1)*255).astype('uint8'),'RGBA')
bb=A.getbbox();A=A.crop(bb);print(A.size);A.save('/tmp/title-big.png')
A=A.resize((1100,int(A.size[1]*1100/A.size[0])),Image.LANCZOS);A.save('/tmp/w/logo.png')
bg=Image.new('RGB',(1300,A.size[1]+160),(26,8,14));bg.paste(A,(100,80),A);bg.save('/tmp/w/logo-show.png')
