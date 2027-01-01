// kind 0 gnaw, 1 stilt, 2 ram, 3 bolt, 4 a point of light, 5 shadow, 6 a great eye, 7 knot. Pale bone, black flesh, and rose only where and when it can hurt.
// B.z: how settled it is. 1 is a body; below that it is still points of the field.
in vec2 p;flat in vec4 A,B,C;out vec4 o;uniform vec3 uRose;uniform float uT,uCell;uniform vec2 uGrid,uRes;/* his grid: cells across and up, for the whole picture. One point for each of them, or they look finer than he is. */const float CRISP=.4;/* how far an edge is whole cells */
float ell(vec2 q,vec2 r){return (length(q/r)-1.)*min(r.x,r.y);}
float bone(vec2 q,vec2 a,vec2 b,float r,float s){vec2 d=b-a;float h=clamp(dot(q-a,d)/dot(d,d),0.,1.);return length(q-a-d*h)-mix(r,s,h);}
vec3 col;float cov;float px;
float whole(float d){return mix(clamp(.5-d/px,0.,1.),step(d,.08*px),CRISP);}
void lay(float d,vec3 c){float k=whole(d);col=mix(col,c,k);cov=max(cov,k);}
void body(float d,vec3 c){float k=whole(d-.6);col=mix(col,vec3(.004,.004,.006),k);cov=max(cov,k);lay(d,c);}
vec3 pale(float l){l=clamp(l,0.,1.);l=mix(l,floor(l*6.+.5)/6.,.7);return mix(vec3(.030,.012,.018),vec3(.92,.90,.86),l*l*(1.6-.6*l));}
void main(){int k=int(A.w+.5);col=vec3(0);cov=0.;px=max(uCell/A.z,.05);
 float run=B.x,act=B.y,rise=B.z,hot=C.y;
 vec2 c0=gl_FragCoord.xy/uRes*uGrid,d0=(floor(c0)+.5-c0)/uGrid*uRes,q=p+dFdx(p)*d0.x+dFdy(p)*d0.y;
 if(k==5){float d=length(q);o=vec4(0.,0.,0.,smoothstep(1.05,.35,d)*B.x);return;}
 if(k==6){vec2 w=q;float d=length(w),e=B.x;vec2 q=vec2(w.x,w.y/max(.08,e));float lid=length(q)-2.2;vec3 c=uRose*(exp(-d*d*.35)*1.6+exp(-d*1.1)*.35)*e;c+=vec3(1.,.8,.85)*smoothstep(.3,-.6,lid)*1.2*e;c*=1.-.92*smoothstep(.55,.35,abs(w.x)*1.6)*smoothstep(.2,-.4,lid);o=vec4(c*smoothstep(5.,3.5,d),0.);return;}
 if(k==4){float d=length(q*vec2(.55,1.6));o=vec4(mix(vec3(.9,.92,1.),uRose,hot)*smoothstep(1.5,.2,d)*B.x,0.);return;}
 if(k==3){float d=ell(q,vec2(7.,2.9)),e=ell(q-vec2(2.,0.),vec2(3.6,1.5));vec3 c=uRose*exp(-max(d,0.)*.6)*.5;c=mix(c,uRose*1.9,clamp(.5-d/px,0.,1.));c=mix(c,vec3(1.,.9,.93)*1.6,clamp(.5-e/px,0.,1.));float s=clamp(.5-d/px,0.,1.);o=vec4(c*smoothstep(7.,3.5,abs(q.y))*smoothstep(11.,7.,abs(q.x)),s);return;}
 float tall=k==0?22.:k==1?42.:k==2?30.:k==8?40.:44.,loose=1.-rise;
 // Not settled yet: it is put together out of points of the field. They climb from the ground up, grow, and close into a body; coming apart goes the other way.
 float grain=k==2||k>=7?3.1:2.5,dots=1.;if(loose>.01){vec2 P=q,cell=floor(P/grain);float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453),up=clamp(P.y/tall,0.,1.),here=smoothstep(0.,.22,rise*1.30-up*.72-h*.30);vec2 mid=(cell+.5)*grain;mid.y-=(1.-here)*3.;
  float R=grain*mix(.20,.80,smoothstep(.35,1.,rise))*here,d=length(P-mid);dots=whole(d-R)*here;dots=mix(dots,1.,smoothstep(.16,.0,loose));if(loose>.34)q=(cell+.5)*grain;}
 float s=abs(q.x),sg=q.x<0.?-1.:1.;vec3 dark=vec3(.034,.014,.020);
 if(k==0){float up=C.z,st=sin(run*6.283+(sg>0.?0.:3.14159)),bob=abs(cos(run*6.283))*1.3;q.y/=1.-.26*act*(1.-up);q.y-=bob*.4;s=abs(q.x);vec2 z=vec2(s,q.y);
  // A long horned skull carried low between arms that are far too long. Its brow is the widest, its eyes are slits, and there is no jaw until it opens.
  vec2 el=mix(vec2(9.2+st*.8,11.2+st*1.6),vec2(10.,15.),up),ha=mix(vec2(11.4-st*2.4,.2+max(0.,st)*3.4),vec2(6.,-1.5),up);
  body(bone(z,vec2(2.6,9.6),el,1.35,.8),pale(.20));body(bone(z,el,ha,.85,.45),pale(.34));lay(bone(z,ha,ha+vec2(1.7,-1.),.5,.1),pale(.75));lay(bone(z,ha,ha+vec2(-1.2,-1.3),.5,.1),pale(.75));
  body(ell(q-vec2(0.,11.),vec2(4.6,4.4)),dark);for(int i=0;i<3;i++){float f=float(i);lay(bone(z,vec2(.6+f*1.5,14.6-f*.7),vec2(1.2+f*2.3,18.2-f*1.3),.55,.1),pale(.30));}
  vec2 m=vec2(s,q.y-7.6+act*.8);body(bone(m,vec2(2.6,3.6),vec2(6.4,5.6),1.25,.9),pale(.42));body(bone(m,vec2(6.4,5.6),vec2(7.6,11.6),.9,.12),pale(.62));
  float hd=max(max(m.y-4.6-.16*m.x,-m.y-5.4),m.x*.86-2.05-.34*(m.y+1.2)-1.1*smoothstep(1.,4.,m.y));body(hd,pale(.70+.055*m.y-.04*q.x));
  lay(max(abs(m.y-1.5-.62*(m.x-2.2))-.95,abs(m.x-2.4)-1.7),vec3(.003));lay(max(abs(m.y-1.5-.62*(m.x-2.2))-.38,abs(m.x-2.1)-.85),mix(vec3(.10,.10,.12),uRose*2.6,hot));lay(bone(m,vec2(.55,-2.),vec2(.35,-3.6),.42,.2),vec3(.01));lay(max(max(abs(m.x)-.22,-m.y+2.2),hd+.4),vec3(.10));
  // It opens to the sides.
  if(act>.02){float w=act*4.2,y=m.y+3.2;float mo=ell(vec2(m.x,y),vec2(w,1.+act*3.4));body(mo,mix(vec3(.01),uRose*1.5,hot));for(int i=0;i<3;i++){float f=float(i)-1.;lay(bone(vec2(m.x,y),vec2(w*(1.-.22*abs(f)),f*2.*act),vec2(w*.35,f*1.3*act),.55,.08),pale(1.));}}}
 else if(k==1){float sw=sin(run*6.283)*1.6;for(int i=0;i<3;i++){float f=float(i)-1.;vec2 kn=vec2(f*8.5+sw*(f==0.?-1.:1.),17.),ft=vec2(f*7.+sw*(.6+f),0.);body(bone(q,vec2(f*1.5,25.),kn,1.35,1.),pale(.40));body(bone(q,kn,ft,1.,.4),pale(.5));}
  body(ell(q-vec2(0.,26.),vec2(4.2,4.6)),dark*1.4);vec2 m=q-vec2(0.,34.-act*1.);float ms=abs(m.x);body(bone(vec2(ms,m.y),vec2(2.4,5.),vec2(7.4,13.5),1.2,.15),pale(.5));body(max(ell(m,vec2(4.7+act*1.6,8.8)),-m.y-6.5+ms*.8),pale(.58+.04*m.y-.05*m.x));lay(ell(m+vec2(0.,1.2),vec2(.9+act*3.1,5.2)),mix(vec3(.006),uRose*1.5,hot));lay(max(abs(m.y-4.4-.7*(ms-2.4-act))-.55,abs(ms-2.4-act)-1.1),vec3(.004));
  for(int i=0;i<3;i++){float y=2.4-2.6*float(i);lay(bone(vec2(ms,m.y),vec2(1.+act*3.,y),vec2(.4+act*1.6,y-.5),.55,.15),pale(.9));}}
 else if(k==2){float low=act*2.5,gal=abs(sin(run*6.283))*2.;vec2 c=q-vec2(0.,gal*.6);s=abs(c.x);body(ell(c-vec2(0.,17.-low*.4),vec2(17.,12.)),dark*1.25);for(int i=0;i<3;i++){float f=float(i);lay(bone(vec2(s,c.y),vec2(2.+f*5.,27.-f*2.6),vec2(3.6+f*5.6,33.-f*4.),1.,.2),pale(.45));}
  for(int i=0;i<2;i++){float f=float(i);vec2 h=vec2(9.5+f*4.,-.0+max(0.,sin(run*6.283+f*2.6+sg))*3.);body(bone(vec2(s,q.y),vec2(10.+f*3.,10.),h,2.6,1.7),dark*2.);}
  vec2 m=c-vec2(0.,11.-low);float ms=abs(m.x);vec2 b=vec2(ms,m.y);body(bone(b,vec2(7.,6.4),vec2(17.5,9.6),3.1,2.5),pale(.46));body(bone(b,vec2(17.5,9.6),vec2(22.,-.5),2.5,1.6),pale(.54));body(bone(b,vec2(22.,-.5),vec2(16.5,-9.5),1.6,.2),pale(.68));for(int i=0;i<4;i++){float f=float(i);lay(bone(b,vec2(9.5+f*2.6,3.8+f*.9),vec2(8.8+f*2.7,9.4+f*.8),.35,.3),vec3(.05));}body(max(max(m.y-8.4-.12*ms,-m.y-10.),ms*.9-4.6-.42*(m.y+4.)),pale(.60+.035*m.y-.02*m.x));
  lay(max(abs(m.y-2.6-.55*(ms-4.6))-1.5,abs(ms-4.7)-2.7),vec3(.003));lay(max(abs(m.y-2.6-.55*(ms-4.6))-.6,abs(ms-4.4)-1.5),mix(vec3(.3,.31,.35),uRose*2.5,hot));lay(ell(vec2(ms-1.7,m.y+5.6),vec2(1.,1.5)),mix(vec3(.01),uRose,hot));
  float cr=abs(m.x+sin(m.y*1.3)*.8)-.35;lay(max(max(cr,-(m.y-2.)),m.y-8.),vec3(.05));}
 else if(k==8){// One of the herd, from the side, at a gallop: a hill of burnt shoulder, a bare skull hung low under it, and horns too wide for both. C.z: which way it runs. act: its head goes down.
  vec2 b=vec2(q.x*C.z,q.y);float ph=run*6.283,rock=cos(ph)*.11;b.y-=max(0.,sin(ph)*2.6)+1.;b=vec2(b.x-b.y*rock*.4,b.y+b.x*rock);vec3 burnt=vec3(.0105,.0075,.0085),edge=vec3(.085,.070,.068);
  for(int i=0;i<4;i++){float f=float(i),far=mod(f,2.),front=step(2.,f),w=ph+front*2.5+far*.7,sw=sin(w),up=max(0.,cos(w));vec2 hip=vec2(mix(-14.,8.,front)+far*2.,17.),kn=hip+vec2(sw*7.+mix(-3.,2.5,front),-8.+up*3.),ho=kn+vec2(sw*6.-up*7.+mix(2.,-1.,front),-9.+up*6.);vec3 c=mix(edge*.55,burnt,far);body(bone(b,hip,kn,3.4,1.5),c);body(bone(b,kn,ho,1.5,.9),c*1.5);lay(bone(b,ho,ho+vec2(1.8,-.6),1.4,.7),pale(.50-.3*far));}
  vec2 tl=vec2(-27.,27.+sin(ph+1.)*5.);lay(bone(b,vec2(-18.,23.),tl,.8,.4),edge*.7);
  float hump=ell(b-vec2(4.,26.),vec2(13.,13.)),rump=ell(b-vec2(-11.,20.),vec2(10.,7.)),hide=min(min(hump,rump),bone(b,vec2(-11.,20.),vec2(4.,25.),6.5,9.))+1.1*sin(b.x*1.9+b.y*.8)*smoothstep(4.,-2.,hump);body(hide,mix(burnt,edge,smoothstep(-5.,-.4,hide)*smoothstep(14.,34.,b.y)));
  // What is left of its flank: ribs, and the dark between them.
  for(int i=0;i<5;i++){float f=float(i),x=-12.+f*3.3;vec2 a=vec2(x,24.+f*.9),c=vec2(x+2.6,19.),d=vec2(x+1.2,13.6-f*.2);float r=min(bone(b,a,c,.75,.6),bone(b,c,d,.6,.15));lay(max(r,hide+.8),pale(.56-.05*f));}
  for(int i=0;i<6;i++){float f=float(i);vec2 a=vec2(-9.+f*3.9,27.+6.*sin(f*.52+.3)+f*.5);lay(bone(b,a,a+vec2(-4.2,5.2-abs(f-3.)*.7),.8,.08),pale(.34));}
  // Neck, and a mane that hangs to its knees in strings.
  vec2 at=vec2(20.,19.-act*6.);body(bone(b,vec2(10.,26.),at,7.5,4.),burnt*1.4);for(int i=0;i<5;i++){float f=float(i);vec2 a=vec2(9.+f*2.4,20.-f*.8-act*f);lay(bone(b,a,a+vec2(-3.5+sin(ph+f)*1.2,-8.5+f*.6),.9,.1),edge*.6);}
  vec2 h=b-at,hh=vec2(h.x*.72-h.y*.69,h.x*.69+h.y*.72);
  body(bone(hh,vec2(0.,4.),vec2(-3.,13.),1.9,1.5),pale(.20));lay(bone(hh,vec2(-3.,13.),vec2(6.,21.),1.5,.15),pale(.30));
  // The skull is long and narrow, open below, with a hole where the eye was.
  float sk=min(ell(hh-vec2(1.5,1.2),vec2(5.6,4.4)),bone(hh,vec2(3.,.6),vec2(17.,-1.2),3.2,1.5));body(bone(hh,vec2(2.,-4.4),vec2(14.5,-6.4-act),1.3,.6),pale(.44));body(sk,pale(.60+.05*hh.y-.006*hh.x));for(int i=0;i<4;i++){float f=float(i);lay(bone(hh,vec2(7.+f*2.1,-2.2),vec2(6.8+f*2.1,-4.2),.5,.1),pale(.72));}
  lay(bone(hh,vec2(12.5,.4),vec2(16.,-.5),.9,.4),vec3(.004));lay(max(abs(hh.y-.9-.22*hh.x)-1.5,abs(hh.x-3.6)-3.),vec3(.003));lay(max(abs(hh.y-.7-.22*hh.x)-.42,abs(hh.x-3.9)-1.5),mix(vec3(.30,.31,.35),uRose*2.4,hot));lay(bone(hh,vec2(1.,4.6),vec2(9.,1.6),.3,.1),vec3(.05));
  body(bone(hh,vec2(-.5,4.6),vec2(-1.,13.),2.5,2.1),pale(.40));body(bone(hh,vec2(-1.,13.),vec2(6.5,21.5),2.1,1.3),pale(.52));body(bone(hh,vec2(6.5,21.5),vec2(17.5,24.),1.3,.1),mix(pale(.74),uRose*1.7,hot*smoothstep(9.,16.,hh.x)));}
 else{
  // A crown of long ribs bent round a light that never holds still. The more it is hurt the wider they stand apart.
  float open=act*3.5;for(int i=0;i<4;i++){float f=float(i),w=sin(run*6.283+f*1.7)*.7;vec2 a=vec2(3.+f*3.4,0.),b=vec2(9.+f*4.4+open+w,13.-f*2.2),c=vec2(6.4+f*3.6+open*1.4+w,29.-f*5.);vec2 z=vec2(s,q.y);float back=f*.05;body(bone(z,a,b,2.3-f*.2,1.8-f*.2),pale(.34+back));body(bone(z,b,c,1.8-f*.2,1.2-f*.1),pale(.50+back));body(bone(z,c,c+vec2(-4.4+f*.5,8.-f),1.2-f*.1,.15),pale(.72));}
  vec2 m=q-vec2(0.,14.);float d=length(m*vec2(1.,.8)),ring=.5+.5*cos(d*2.1+run*37.7);lay(d-6.4-act*1.5,vec3(.004));vec3 light=vec3(.72,.86,1.)*(ring*1.25*exp(-d*.16)+1.5*exp(-d*d*.16));lay(d-5.4-act*1.5,light);lay(ell(m,vec2(1.05+.35*sin(run*12.566),6.4)),vec3(.004,.0,.002));
 }
 float hs=fract(sin(dot(floor(q*1.4),vec2(12.9898,78.233)))*43758.5453);if(max(col.r-col.g,0.)<.12&&(k!=7||length(q-vec2(0.,14.))>7.5))col*=(.80+.28*hs)*mix(.5,1.,smoothstep(0.,tall*.6,q.y));
 col=mix(col,vec3(.95,.97,1.),B.w*.5*step(.02,cov));if(cov<.01)discard;
 if(loose>.01){float l=dot(col,vec3(.3,.6,.1)),w=smoothstep(.05,.45,loose);col=mix(col,vec3(.62,.65,.72)*(.16+.75*l),w);cov*=dots;o=vec4(col*cov,cov*mix(1.,.55,w));}else o=vec4(col*cov,cov);}
