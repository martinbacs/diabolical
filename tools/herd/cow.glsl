#version 300 es
// One of the herd, sculpted: x is ahead of it, y up, z to its right. A frame is a pose: where it is in its step, how far the blade is lifted, how far it has come down.
precision highp float;out vec4 o;uniform vec2 uAt,uCell;uniform vec4 uPose;/* step 0..1, lifted 0..1, down 0..1, leads them */
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+3.)*.3+vn(p*4.1+7.)*.2;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
vec3 bend(vec3 a,vec3 b,float la,float lb,vec3 way){vec3 d=b-a;float L=min(length(d),(la+lb)*.995);d=normalize(d);float x=(L*L+la*la-lb*lb)/(2.*L),y=sqrt(max(0.,la*la-x*x));return a+d*x+normalize(way-d*dot(way,d))*y;}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
// The pose: a cow that has got up on its hind legs. Short legs, a great pale belly, a barrel of a chest, and a whole cow's head on top.
vec3 P,B,C,Hd,G,D,N,hR,hL,sR,sL,eR,eL,K[2],Q[2],F[2],Hp[2];float hs;
void pose(){float ph=uPose.x*6.2831853,up=uPose.y,dn=uPose.z,w=max(up,dn),bob=-abs(cos(ph))*.9*(1.-w)-dn*2.5;hs=sin(ph)*(1.-w);P=vec3(-1.5-up+dn*1.,13.+bob,hs*1.2);B=P+vec3(2.6+dn*1.5-up*1.,6.6,-hs*.5);C=P+vec3(1.6+dn*5.-up*2.5,16.-dn*2.5+up*.6,-hs*.9);Hd=C+vec3(5.6+dn*2.5-up*.5,9.6-dn*3.5+up*1.2,hs*.4);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.,f=ph+(i==0?0.:3.14159),st=sin(f)*(1.-w),li=max(0.,cos(f))*(1.-w);Hp[i]=P+vec3(.5,-.5,s*5.4);vec3 foot=vec3(st*4.6+w*s*3.+.5,1.5+li*3.2,s*(6.2+w*1.6));vec3 hock=foot+vec3(-3.-li*1.6,5.2+li*.6,0.);K[i]=bend(Hp[i],hock,5.4,5.,vec3(1.,.1,s*.35));Q[i]=hock;F[i]=foot;}
 vec3 d0=normalize(vec3(.46,.78,-.42)),d1=normalize(vec3(-.55,.80,-.10)),d2=normalize(vec3(.72,-.69,-.06)),top=normalize(vec3(.75,.62,-.10));D=mix(d0,d1,smoothstep(0.,1.,up));if(dn>0.)D=dn<.5?mix(d1,top,dn*2.):mix(top,d2,dn*2.-1.);D=normalize(D);G=mix(C+vec3(10.5,-4.,1.),C+vec3(5.,13.,0.),up);if(dn>0.)G=mix(C+vec3(6.,11.,0.),C+vec3(13.5,-7.,0.),dn);vec3 ref=mix(vec3(1.,-.25,0.),vec3(-.5,-1.,0.),smoothstep(.4,1.,dn));N=normalize(ref-D*dot(ref,D));
 hR=G-D*8.;hL=G+D*4.5;sR=C+vec3(.5,2.,8.6);sL=C+vec3(1.,2.,-8.6);eR=bend(sR,hR,8.4,8.6,vec3(-.5,-1.,.8));eL=bend(sL,hL,8.4,8.6,vec3(-.1,-1.,-.9));}
// x: how far; y: what it is. 1 hide, 2 muzzle and udder, 3 horn, 4 iron, 5 wood, 6 raw, 7 hoof, 8 the edge, 9 the eye, 10 what still glows, 11 bone
vec2 map(vec3 p){float lead=uPose.w;
 float b=ell(p-P,vec3(8.2,7.,8.8));b=smin(b,ell(p-B,vec3(10.2,10.2,10.4)),4.);b=smin(b,ell(p-C,vec3(8.2,8.6,9.6)),5.);b=smin(b,ell(p-C-vec3(-2.6,4.,0.),vec3(6.8,5.4,8.2)),3.);
 b=smin(b,cap(p,C+vec3(1.5,4.,0.),Hd+vec3(-2.2,-1.,0.),6.4,4.8),3.);b=smin(b,cap(p,C+vec3(6.5,-1.,0.),Hd+vec3(1.,-4.,0.),2.4,1.8),2.5);/* the loose skin under its throat */
 for(int i=0;i<2;i++){vec3 h=i==0?hR:hL,e=i==0?eR:eL,sh=i==0?sR:sL;float a=ell(p-sh,vec3(4.4,4.8,4.));a=smin(a,cap(p,sh,e,3.5,2.6),1.8);a=smin(a,cap(p,e,h,2.7,1.7),1.1);b=smin(b,a,1.8);
  float l=ell(p-mix(Hp[i],K[i],.35),vec3(5.2,6.,4.6));l=smin(l,cap(p,Hp[i],K[i],4.8,3.4),1.5);l=smin(l,cap(p,K[i],Q[i],3.1,2.),1.2);l=smin(l,cap(p,Q[i],F[i]+vec3(0.,1.4,0.),2.,1.8),.8);b=smin(b,l,2.);}
 vec3 tb=P+vec3(-7.,3.,0.),tm=P+vec3(-11.,-3.,hs*2.),te=P+vec3(-10.5,-9.,hs*3.5);b=smin(b,cap(p,tb,tm,1.,.7),1.);b=smin(b,ell(p-te,vec3(1.5,2.8,1.5)),1.);
 // Something has been at its side: three ribs stand out of a hole that never closed.
 vec3 wo=p-B-vec3(-1.2,4.6,9.2);float cut=ell(wo,vec3(4.6,5.2,3.2)+.5*sin(p.y*1.7));b+=(fbm(p*.9)-.5)*.5;vec2 o1=vec2(b,1.);if(-cut>b-.1||cut<.5&&b<2.)o1.y=6.;o1.x=smax(b,-cut,.5);for(int i=0;i<3;i++){float y=3.-float(i)*3.;o1=pick(o1,vec2(cap(p,B+vec3(-5.4,4.6+y,7.6),B+vec3(3.2,4.+y,8.5-.25*abs(y)),.75,.55),11.));}
 float ud=ell(p-P-vec3(6.6,.6,0.),vec3(3.6,3.2,4.));for(int i=0;i<4;i++){vec3 t=P+vec3(7.2+1.8*float(i/2),-1.4,i%2==0?1.7:-1.7);ud=smin(ud,cap(p,t,t+vec3(.7,-2.,0.),.8,.5),.6);}o1=pick(o1,vec2(ud+.2*(fbm(p*1.7)-.5),2.));
 // The head, whole: a broad brow, a long face, a wet heavy muzzle, ears that stand out to the sides.
 vec3 q=p-Hd;float an=-.30+.22*uPose.y-.25*uPose.z;q.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*q.xy;vec3 m=vec3(q.xy,abs(q.z));float op=uPose.y*1.6+uPose.z*1.2;
 float s=ell(q-vec3(0.,1.2,0.),vec3(5.4,5.,4.9));s=smin(s,cap(q,vec3(2.,.8,0.),vec3(9.,-1.4,0.),4.2,3.1),2.);s=smin(s,cap(m,vec3(1.6,3.3,2.6),vec3(3.6,2.4,3.3),1.5,1.1),1.);float ear=ell(m-vec3(-1.8,2.6,7.4),vec3(1.5,1.7,3.9));ear=smax(ear,-ell(m-vec3(-.6,2.3,7.8),vec3(1.1,1.,2.9)),.3);s=smin(s,ear,.8);o1=pick(o1,vec2(s+(fbm(p*1.3)-.5)*.3,1.5));
 float mz=ell(q-vec3(10.4,-1.5,0.),vec3(3.3,3.1,3.9));mz=smax(mz,-ell(m-vec3(13.1,-.5,1.9),vec3(1.3,1.,.95)),.3);float jw=cap(q,vec3(3.,-3.6,0.),vec3(10.,-4.6-op,0.),2.4,2.);mz=min(mz,jw);o1=pick(o1,vec2(mz+(fbm(p*1.6)-.5)*.25,2.));for(int i=0;i<4;i++){float x=8.2+1.1*float(i);o1=pick(o1,vec2(cap(m,vec3(x,-4.-op*.75,1.9-.15*float(i)),vec3(x+.1,-3.2-op*.2,1.9-.15*float(i)),.5,.35),11.));}
 o1.x=smax(o1.x,-ell(m-vec3(4.6,2.1,4.3),vec3(2.1,1.5,1.6)),.3);o1=pick(o1,vec2(length(m-vec3(4.2,1.8,3.1))-.85,12.));
 vec3 h0=vec3(-.6,4.8,2.6),h1=vec3(-.8,7.2,6.4),h2=vec3(1.2,10.8,7.2);float hn=smin(cap(m,h0,h1,1.7,1.35),cap(m,h1,h2,1.35,.2),.6);if(lead>.5){vec3 a1=vec3(-1.4,7.6,9.5),a2=vec3(.5,15.,14.5),a3=vec3(5.5,21.,12.5);hn=smin(smin(cap(m,h0,a1,2.4,2.1),cap(m,a1,a2,2.1,1.4),.8),cap(m,a2,a3,1.4,.15),.6);}hn+=.11*sin(length(q-h0)*3.4);o1=pick(o1,vec2(hn,3.));
 o1=pick(o1,vec2(length(vec2(length(q.yz-vec2(-3.1,0.))-1.5,q.x-13.3))-.38,4.));
 if(lead>.5){/* A crown that was forged on the head it sits on: nails as long as an arm, and it has never cooled. */vec3 c=q-vec3(-1.,6.,0.);float R=length(c.xz);o1=pick(o1,vec2(max(abs(R-4.4)-.55,abs(c.y)-1.3),4.));float A=atan(c.z,c.x);float n=7.,g=(floor(A/6.2831853*n)+.5)/n*6.2831853;vec3 k=vec3(cos(g),0.,sin(g)),a=k*4.5+vec3(0.,.6,0.),e=k*6.6+vec3(0.,7.2+2.2*sin(g*2.+1.),0.);o1=pick(o1,vec2(cap(c,a,e,1.,.12)*.85,10.));o1=pick(o1,vec2(ell(c-vec3(0.,.4,0.),vec3(4.,1.2,4.)),10.));
 }
 for(int i=0;i<2;i++){vec3 f=p-F[i];float hf=max(cap(f,vec3(.1,.9,0.),vec3(2.1,-.2,0.),2.2,2.3),-(f.y+1.4));hf=max(hf,.3-abs(f.z)*step(.8,f.x)-step(f.x,.8)*9.);o1=pick(o1,vec2(hf,7.));}
 for(int i=0;i<2;i++){vec3 h=i==0?hR:hL;o1=pick(o1,vec2(ell(p-h,vec3(2.3))+.25*sin(dot(p-h,D)*3.),7.));}
 // A pole longer than the cow, a crescent of old iron on it, and a hook for the meat.
 vec3 g=p-G;float U=dot(g,D),V=dot(g,N),Wd=dot(g,cross(D,N));o1=pick(o1,vec2(max(length(vec2(V,Wd)+.2*vec2(sin(U*.5),cos(U*.37)))-.85,abs(U-1.)-22.),5.));
 float u=U-15.5;vec2 cv=vec2(u,V);float cr=max(length(cv-vec2(0.,1.5))-9.2,-(length(cv-vec2(0.,-6.2))-9.4)),th=mix(.7,.08,clamp((length(cv-vec2(0.,1.5))-4.)/5.2,0.,1.));cr=min(cr,max(abs(u)-2.,max(-V-1.2,V-5.)));cr+=.35*max(0.,sin(u*2.1+1.)-.55);float bl=max(cr,abs(Wd)-th)+.1*(fbm(p*1.3)-.5);bool ed=length(cv-vec2(0.,1.5))>7.7&&V>.5;o1=pick(o1,vec2(bl*.85,ed?8.:4.));
 o1=pick(o1,vec2(min(cap(vec3(u,V,Wd),vec3(1.,-.5,0.),vec3(3.,-5.,0.),.9,.6),cap(vec3(u,V,Wd),vec3(3.,-5.,0.),vec3(-2.,-6.4,0.),.6,.1)),4.));return o1;}
vec3 nor(vec3 p){vec2 e=vec2(.07,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
void main(){pose();vec3 v=normalize(vec3(.78,.40,.62)),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);vec3 sum=vec3(0.);float cov=0.,glow=0.;
 for(int k=0;k<4;k++){vec2 s=(gl_FragCoord.xy-uAt+(vec2(k&1,k>>1)-.5)*.5)/uCell.x*100.+vec2(-50.,-14.);vec3 ro=rt*s.x+up*(s.y)+v*70.,p;float t=0.;vec2 h;bool on=false;for(int i=0;i<110;i++){p=ro-v*t;h=map(p);if(h.x<.02){on=true;break;}t+=h.x*.8;if(t>150.)break;}if(!on)continue;
  vec3 n=nor(p);float ao=1.;for(int i=1;i<6;i++){float d=float(i)*1.1;ao-=(d-map(p+n*d).x)*.13/float(i);}ao=clamp(ao,0.,1.);
  vec3 key=normalize(rt*-.45+vec3(0,1.15,0)+v*.55),rim=normalize(rt*.9+vec3(0,.5,0)-v*.55);float sh=1.,tt=1.;for(int i=0;i<22;i++){float d=map(p+n*.3+key*tt).x;sh=min(sh,7.*d/tt);tt+=clamp(d,.5,4.);if(sh<.02||tt>50.)break;}sh=clamp(sh,0.,1.);
  float di=max(0.,dot(n,key))*sh,ri=pow(max(0.,dot(n,rim)),1.4),sp=pow(max(0.,dot(reflect(-key,n),v)),22.)*sh,g=fbm(p*1.1);vec3 c;float shine=.25;
  if(h.y<1.8){/* Black and white, as cows are. The belly is pale, the legs are muddy, and some of it has burnt. */vec3 z=p-B;float m=fbm(vec3(z.x*.075,z.y*.075,z.z*.075)+vec3(5.3,2.6,8.1)),belly=smoothstep(1.,8.,z.x-abs(z.z)*.35)*smoothstep(13.,4.,z.y);float black=smoothstep(.495,.508,m)*(1.-belly);if(h.y>1.2){vec3 q=p-Hd;float blaze=smoothstep(2.5,1.7,abs(q.z)+.1*q.x);black=1.-blaze;if(q.x<-1.&&q.y>6.)black=1.;}
   c=mix(vec3(.50,.455,.41),vec3(.022,.018,.019),black);c=mix(c,vec3(.44,.31,.27),belly*.55);c*=.62+.62*g;float dirt=smoothstep(10.,0.,p.y);c=mix(c,vec3(.085,.055,.042),dirt*.7);float burn=smoothstep(.60,.66,fbm(p*.19+21.));c=mix(c,vec3(.030,.016,.013),burn*.55);c=mix(c,vec3(.20,.028,.020),smoothstep(.66,.76,fbm(p*.36+9.))*.7);}
  else if(h.y<2.5){c=vec3(.36,.215,.19)*(.55+.7*g);c=mix(c,vec3(.13,.020,.016),smoothstep(.50,.62,fbm(p*.5+4.))*.75);shine=.7;}else if(h.y<3.5){c=mix(vec3(.34,.29,.22),vec3(.05,.04,.036),smoothstep(5.,13.,length(p-Hd)*(uPose.w>.5?.6:1.)))*(.5+g);shine=.5;}
  else if(h.y<4.5){c=mix(vec3(.13,.125,.13),vec3(.16,.075,.040),smoothstep(.42,.62,g))*(.6+.6*g);shine=1.1;}else if(h.y<5.5){c=vec3(.095,.055,.034)*(.5+g);}else if(h.y<6.5){c=vec3(.19,.030,.026)*(.5+g);shine=.9;}else if(h.y<7.5){c=vec3(.045,.035,.032)*(.6+g);shine=.5;}else if(h.y<8.5){c=vec3(.46,.46,.48)*(.6+.6*g);shine=1.4;}else if(h.y<9.5){c=vec3(.30,.24,.20);shine=2.;}else if(h.y<10.5){c=vec3(.05,.03,.025);}else if(h.y>11.5){c=vec3(.02);shine=2.;}else{c=vec3(.55,.49,.39)*(.45+.8*g);}
  vec3 l=c*(di*vec3(1.95,1.9,1.84)+.20*ao*(.6+.4*n.y)*vec3(.75,.85,1.1)+ri*ao*vec3(.34,.40,.52))+sp*shine*vec3(.30,.31,.34);l*=mix(.35,1.,ao);if(h.y>9.5&&h.y<10.5)l+=mix(vec3(.30,.035,.012),vec3(1.,.34,.07),smoothstep(14.,7.,length(p-Hd)))*(.25+.75*smoothstep(15.,6.,length(p-Hd)));if(h.y>11.5)l+=vec3(.75,.16,.03)*.55;sum+=l;cov+=1.;if(h.y>7.5&&h.y<9.5)glow+=1.;}
 if(cov<2.){o=vec4(0.);return;}sum/=cov;/* as the eye sees it, so that the dark keeps its steps. Alpha: 1 a body, .7 what can burn rose */o=vec4(pow(clamp(sum,0.,1.),vec3(1./2.2)),glow>cov*.5?.7:1.);}
