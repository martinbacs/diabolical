#include "../common/noise.glsl"
// Bricks, pipes, coins and figures, worked out from nothing but where they are. Each kind says how high its surface stands at a point, and the light does the rest.
// uRot: 0 the level as it wants to be seen, 1 what it is made of.
in vec2 Q;flat in vec4 A,B,C;uniform vec2 uRes;uniform float uGrid,uRot,uT;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec3 al;float gl,em,ao,core;/* set for the point itself; d under 0 is outside */
float line(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,v=b-a;return length(q-v*clamp(dot(q,v)/dot(v,v),0.,1.));}
// A wall of bricks: x how near a point is to the joint, yz which brick.
vec3 wall(vec2 p,vec2 s){float r=floor(p.y/s.y);p.x+=s.x*.5*mod(r,2.);vec2 i=vec2(floor(p.x/s.x),r),f=p-i*s;f=min(f,s-f);return vec3(min(f.x,f.y),i);}
float crack(vec2 p,float k){float v=abs(vn(p*.21+vn(p*.13)*3.)-.5);return smoothstep(.055*k,0.,v)*step(.01,k);}
// An eye lying in something: open 0..1, look -1..1. Returns its height; sets colour where it is.
float eye(vec2 q,float r,float open,float look,float base,vec3 lid){
 float w=clamp(1.-q.x*q.x/(r*r),0.,1.),up=r*.62*w*open,dn=-r*.42*w*open;bool in0=q.y<up&&q.y>dn&&open>.04;float bulge=sqrt(max(0.,1.-dot(q,q)/(r*r*1.5)));
 if(in0){vec2 e=q-vec2(look*r*.28,0.);float d=length(e)/(r*.5),slit=abs(e.x)*(2.6)+abs(e.y)*.42;al=vec3(.5,.42,.3)*(.45+.4*smoothstep(0.,2.,min(up-q.y,q.y-dn)));gl=1.;if(d<1.){al=mix(vec3(1.,.6,.1),vec3(.4,.14,.02),smoothstep(.35,1.,d));em=.5*(1.-.5*d);}if(slit<r*.2){al=vec3(.004);em=0.;}return base+bulge*r*.5;}
 if(length(q*vec2(1.,1.25))<r*1.25){al=mix(al,lid,.85);float fold=line(q.y-(open>.04?(q.y>0.?up+1.6:dn-1.4):-.16*r*w),1.1);ao*=1.-.6*fold*step(abs(q.x),r*1.1);if(open<=.04)al*=1.-.75*line(q.y+.3*r*w,.8)*step(abs(q.x),r);return base+bulge*r*.62-fold*.9;}
 return base;}
// Years of it: dark runs from above, and soot gathered in the corners.
float grime(vec2 q,vec2 h,float s){float run=vn(vec2(q.x*.55+s*60.,q.y*.07)),n=fbm(q*.13+s*80.);return (.34+.5*n+.38*run)*(.62+.38*smoothstep(0.,7.,min(h.x-abs(q.x),q.y+h.y)))*mix(.82,1.,smoothstep(-h.y,h.y,q.y));}
const int DIGITS[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
float thing(vec2 q){
 int k=int(B.x+.5);float s=B.y,st=B.z;vec2 h=A.zw;al=vec3(.3);gl=.3;em=0.;ao=1.;core=-1.;float H=0.;
 if(k==0){ // the road: courses of brick under matted hair. st, C.z: where it begins and ends. C.w: where its middle is
  vec2 w=vec2(C.w+q.x,q.y-h.y+4.);/* y 0 is where he walks */float end=min(w.x-st,C.z-w.x),rag=3.*vn(vec2(w.y*.16,s*9.))*smoothstep(0.,-14.,w.y),deep=-w.y;
  float tuft=1.4*vn(vec2(w.x*.9,2.))*step(.5,vn(vec2(w.x*.31,7.)));core=min(end-rag,tuft-w.y);if(core<0.)return 0.;
  vec3 b=wall(w+vec2(0.,960.),vec2(24.,12.));float id=h21(b.yz+3.),joint=b.x;float worn=vn(w*.35+id*20.);
  float bad=step(1.-uRot*.42,h21(b.yz+11.));H=smoothstep(0.,2.4,joint)*2.6+(id-.5)*1.5+worn*.7;al=mix(vec3(.30,.235,.20),vec3(.235,.20,.19),id)*(.66+.5*worn);al=mix(al,vec3(.25,.12,.10)*(.6+.7*worn),uRot*.45);gl=.25;
  float c=crack(w+id*40.,.5+uRot);H-=c*1.4;al*=1.-.6*c;ao=.45+.55*smoothstep(0.,2.6,joint);
  if(joint<1.25){float pulse=.5+.5*sin(uT*1.4+w.x*.05);al=mix(vec3(.05,.045,.05),vec3(.20,.018,.022)*(.7+.5*pulse),uRot);gl=mix(.1,.95,uRot);H+=uRot*1.2*vn(w*.6);}
  // Some of the bricks were somebody. They sleep, and then they don't.
  if(bad>.5&&deep>12.){vec2 m=(b.yz+.5)*vec2(24.,12.)-vec2(12.*mod(b.z,2.),0.);vec2 e=w+vec2(0.,960.)-m;float wink=smoothstep(.1,.3,sin(uT*.5+id*40.))*smoothstep(.55,.9,uRot);H=eye(e,5.6,wink,sin(uT*.3+id*9.),H,vec3(.32,.17,.14)*(.7+.5*worn));em*=.5;}
  float hang=5.+4.5*vn(vec2(w.x*.42,1.))+5.*pow(vn(vec2(w.x*.9,4.)),3.);if(deep<hang){float str=vn(vec2(w.x*1.7+sin(deep*.3)*.6,deep*.08)),k2=smoothstep(hang,0.,deep);al=mix(vec3(.05,.085,.055),vec3(.075,.03,.035),uRot)*(.5+1.5*str)*(.45+1.2*k2*k2);H=3.4+2.2*str+1.5*k2;gl=.55;ao=.55+.45*str;if(deep<1.3)al*=1.5;}
  H-=6.*smoothstep(7.,0.,end-rag);ao*=mix(.45,1.,smoothstep(0.,6.,end-rag))*mix(1.,.5,smoothstep(16.,56.,deep));return H;}
 vec2 e2=h-abs(q);core=min(e2.x,e2.y);
 if(k==1){ // a brick that can be broken: three courses, oxblood
  if(core<0.)return 0.;vec3 b=wall(q+vec2(12.,12.),vec2(12.,8.));float id=h21(b.yz+s*50.),j=min(b.x,core+.3),n=vn(q*.5+s*40.);H=smoothstep(0.,1.9,j)*2.4+n*.9+(id-.5);al=mix(vec3(.36,.135,.085),vec3(.27,.095,.07),id)*(.62+.6*n);al=mix(al,vec3(.27,.07,.065)*(.55+.7*n),uRot*.6);gl=.3+.4*uRot;ao=.35+.65*smoothstep(0.,1.9,j);
  if(j<.95)al=mix(vec3(.035,.025,.028),vec3(.2,.015,.02),uRot*.9);float c=crack(q*1.3+s*90.,st*2.2+.35*uRot);H-=c*2.;al*=(1.-.8*c)*grime(q,h,s);return H;}
 if(k==2){ // a block that watches: st how far open, 2 when it has given all it had. C.z: where it looks
  float corner=length(max(abs(q)-h+3.,0.))-3.;core=-corner;if(core<0.)return 0.;float n=vn(q*.6+s*30.),rim=smoothstep(3.6,2.6,core);al=mix(vec3(.17,.12,.075),vec3(.235,.145,.060),rim)*(.6+.6*n);gl=.75;H=rim*2.4*smoothstep(0.,1.3,core)+n*.5;ao=.5+.5*smoothstep(4.8,3.4,core)+.4*smoothstep(4.8,8.,core);ao=min(ao,1.);
  al*=grime(q,h,s);vec2 r=abs(q)-h+vec2(2.9);if(length(r)<1.35){H+=1.4;al*=1.45;}
  if(st>1.5){if(length(q*vec2(1.,1.3))<7.4){al=vec3(.035,.012,.012);H=-3.-2.*vn(q);gl=.9;ao=.4;}}else H=eye(q,7.2,clamp(st,0.,1.),C.z,H,mix(vec3(.25,.17,.12),vec3(.30,.11,.10),uRot)*(.8+.4*n));return H;}
 if(k==3){ // a pipe: a windpipe. st breathes
  float lip=step(h.y-11.,q.y),r=(lip>.5?h.x-.5:h.x-4.2)+st*.5*lip,x=q.x/r;core=min((1.-abs(x))*r,e2.y);if(core<0.)return 0.;float y=q.y+h.y,round0=sqrt(max(0.,1.-x*x)),n=vn(vec2(q.x*.35,y*.12)+s*20.),run=vn(vec2(q.x*.8,y*.05+s*7.)),ring=.5+.5*cos(y*6.283/8.+x*x*1.1);
  H=round0*r*.72+(lip>.5?3.:0.)+ring*mix(.25,2.6,uRot)*(1.-lip)+n*.6;al=mix(vec3(.085,.19,.135),vec3(.12,.24,.17),n);al=mix(al,vec3(.25,.12,.05),smoothstep(.55,.85,run)*.8);al=mix(al,mix(vec3(.19,.05,.05),vec3(.42,.34,.27),smoothstep(.45,.8,ring))*(.6+.6*n),uRot*.85*(1.-.45*lip));gl=.62+.3*uRot;
  al*=.45+.75*grime(q,h*1.4,s);float under=smoothstep(7.,0.,h.y-11.-q.y)*(1.-lip);ao=(1.-.6*under)*(.55+.45*round0);if(lip>.5){float b=min(h.y-q.y,q.y-h.y+11.);H-=2.*smoothstep(2.,0.,b);/* the mouth, seen a little from above */if(h.y-q.y<3.2&&abs(x)<.84){al=vec3(.006,.008,.009);H-=7.;ao=.25;gl=.1;}}return H;}
 if(k==4){ // a coin: an eye struck in gold. st turns it
  float c=cos(st),x=q.x/max(.16,abs(c)),r=length(vec2(x,q.y));core=h.x-r;if(core<0.)return 0.;H=smoothstep(0.,1.,core)*1.2-smoothstep(1.4,2.2,core)*.8;al=vec3(.78,.47,.10)*(.7+.3*step(1.7,core));gl=1.;em=.30+.08*C.y;if(core<1.6)em=.42;float a=abs(x)*1.9+abs(q.y)*.55;if(a<1.7){al=vec3(.03,.012,.004);em=0.;H-=1.5;}return H;}
 if(k==5){ // a figure of the number, cut into a plate of bone. st which, C.y how it burns, C.z how near it is to falling on him
  core=-(length(max(abs(q)-h+1.6,0.))-1.6);if(core<0.)return 0.;float n=vn(q*.45+s*33.);al=mix(vec3(.060,.050,.046),vec3(.085,.038,.034),C.w)*(.45+.9*n);gl=.5;H=smoothstep(0.,1.8,core)*2.2+n*.8;float c=crack(q*1.1+s*60.,C.w*1.1);H-=c*1.6;al*=1.-.7*c;ao=.6+.4*smoothstep(0.,2.,core);if(core<.9)al*=1.9;
  vec2 g=(q/h*vec2(1.95,2.95)+vec2(1.5,2.5));ivec2 i=ivec2(floor(g));if(h.x>12.)g=(q.yx*vec2(1.,-1.)/h.yx*vec2(1.95,2.95)+vec2(1.5,2.5)),i=ivec2(floor(g));
  if(all(greaterThanEqual(g,vec2(0)))&&i.x<3&&i.y<5&&((DIGITS[clamp(int(st+.5),0,9)]>>(i.y*3+2-i.x))&1)==1){vec2 c0=abs(fract(g)-.5);float lit=smoothstep(.49,.36,max(c0.x,c0.y));al=mix(vec3(.16,.085,.03),vec3(1.,.50,.09),C.y)*(.25+.75*lit);em=C.y<.2?0.:(.10+.26*C.y)*lit;H-=1.6;gl=.9;ao=1.;}return H;}
 if(k==6){ // hewn stone: stairs
  if(core<0.)return 0.;float n=vn(q*.4+s*70.),in0=core-5.;H=smoothstep(0.,2.+3.*vn(q*.3+s*20.),core)*3.4+n*2.6+1.5*vn(q*.16+s*50.);al=mix(vec3(.17,.165,.18),vec3(.20,.125,.125),uRot*.7)*(.6+.7*n);if(C.z>.5)al=mix(vec3(.50,.43,.33),vec3(.36,.24,.17),n)*(.7+.5*n);gl=.35;ao=.5+.5*smoothstep(0.,2.,core);ao*=in0>0.?1.:.9;float c=crack(q*1.1+s*80.,.6+uRot);H-=c*1.8;al*=(1.-.65*c)*grime(q,h,s);
  // A mouth that never got to say it.
  if(uRot>.3&&s>.5){float m=seg(q,vec2(-4.5,-1.),vec2(4.5,-1.+2.*(s-.5)));float o=(1.5+1.7*s)*smoothstep(.3,1.,uRot);if(m<o){al=vec3(.02,.008,.01);H-=3.*smoothstep(o,o-1.5,m);}}return H;}
 if(k==7){ // the post
  float across=h.x>h.y?q.y:q.x,along=h.x>h.y?q.x:q.y,w=min(h.x,h.y)-.5*vn(vec2(along*.15,s*9.));core=min(w-abs(across),max(h.x,h.y)-abs(along));if(core<0.)return 0.;float g=vn(vec2(across*1.3+s*20.,along*.07)),x=across/w;H=sqrt(max(0.,1.-x*x))*w+g*1.3;al=mix(vec3(.15,.105,.075),vec3(.10,.075,.065),g)*(.6+.8*g);gl=.3;return H;}
 if(k==8){ // the skin that hangs at the end of it: thinner than cloth, with an eye sewn into it
  float y=(h.y-q.y)/(2.*h.y),wave=sin(y*5.-st)*1.8*y+sin(y*9.-st*1.7)*.7*y,x=q.x-wave,rag=4.*vn(vec2(q.y*.3,s*7.+2.))+1.,low=7.*vn(vec2(x*.34,s*5.))*step(.5,y);core=min(h.x-rag*.7-abs(x),min(h.y-q.y,q.y+h.y-low));if(core<0.)return 0.;
  float f=sin(x*.55+y*4.-st*.6),n=vn(vec2(x,q.y)*.28+s*20.);H=f*1.9+n*2.;al=mix(vec3(.46,.33,.24),vec3(.34,.13,.10),uRot*.8)*(.55+.7*n);gl=.4;ao=.7+.3*f;vec2 m=vec2(x,q.y-3.);if(abs(length(m*vec2(.7,1.3))-7.)<.75){al=vec3(.06,.02,.02);H-=.8;}if(abs(m.x)<1.1&&abs(m.y)<4.6){al=vec3(.06,.02,.02);H-=.8;}
  for(int i=0;i<2;i++){float u=float(i)*2.-1.;if(abs(m.x-u*9.5+m.y*.15)<.5&&fract(m.y*.28)<.6)al*=.3;}return H;}
 if(k==9){ // a hill, as long as nobody looks closely: the crown of a head that is mostly under the ground. st how far it has come through
  vec2 p=vec2(q.x/h.x,(q.y+h.y)/(2.*h.y));float n=fbm(q*.05+s*30.);p.y+=(n-.5)*.10;float r=1.-pow(abs(p.x)*1.03,2.4)-pow(max(0.,p.y),2.1);core=r*40.;if(core<0.)return 0.;float skin=vn(q*.16+s*9.);H=sqrt(max(0.,r))*h.x*.55+skin*2.5+(n-.5)*6.;al=mix(vec3(.075,.13,.115),vec3(.115,.15,.10),n);al=mix(al,vec3(.26,.19,.155)*(.55+.75*skin),.9*st);gl=.18;ao=.5+.5*smoothstep(0.,.35,p.y);
  // The sockets were always there, only shallow.
  vec2 m=vec2(abs(p.x)-.34,p.y-.40);m.y-=m.x*.25;float so=length(m/vec2(.19,.17)),no=length(vec2(p.x/.07,(p.y-.19)/.11)),hole=max(smoothstep(1.15,.55,so),smoothstep(1.2,.6,no)*st);H-=hole*mix(4.,26.,st);al*=1.-hole*mix(.18,.93,st);ao*=1.-.5*hole*st;float brow=smoothstep(.18,0.,abs(so-1.35))*step(0.,m.y);H+=brow*5.*st;
  if(st>.55&&so<.16){em=.24*smoothstep(.55,1.,st)*C.z;al=vec3(1.,.6,.2);}return H;}
 if(k==10){ // a cloud: a lung hung up by its windpipe. st breath
  float top=-9.,best=-9.,b=.9+.12*st,tear=(fbm(q*.13+s*60.)-.5)*9.+(vn(q*.6+s*10.)-.5)*2.;for(int i=0;i<5;i++){float j=float(i)-2.;vec2 c=vec2(j*h.x*.37,-h.y*.25+h.y*.42*(1.-abs(j)*.42)*(.8+.4*h11(s*40.+j)));float r=h.y*(.78-.15*abs(j))*b,d=r-length(q-c)+tear;if(d>best){best=d;top=sqrt(max(0.,d*(2.*r-d)));}}float flat0=q.y+h.y*.62+1.2*vn(vec2(q.x*.3,s*8.));core=min(best,flat0);if(core<0.){if(abs(q.x)<1.1&&q.y>0.){core=1.;al=vec3(.03);H=1.;}return H;}
  float n=vn(q*.22+s*14.),v=1.-abs(vn(q*.13+s*9.+.5*n)*2.-1.);H=top*.9+n*2.;al=mix(vec3(.27,.32,.36)*(.7+.4*n),vec3(.25,.085,.095)*(.5+.8*n),smoothstep(.1,.9,uRot));al*=1.-.55*uRot*pow(v,9.);gl=.25+.5*uRot;ao=.55+.45*smoothstep(0.,h.y*.7,flat0);return H;}
 if(k==11){ // somebody hanging there, far off. st 1: only the cord
  if(st>.5){core=h.x*.45-abs(q.x);al=vec3(.03);return 1.;}vec2 p=q/h.y*20.;p.x+=0.;float d=seg(p,vec2(0.,8.),vec2(.5,-2.))-3.2;d=min(d,seg(p,vec2(1.6,13.),vec2(1.,15.))-2.5);d=min(d,seg(p,vec2(-2.8,7.),vec2(-4.2,-5.))-1.1);d=min(d,seg(p,vec2(2.8,7.),vec2(4.,-4.))-1.1);d=min(d,seg(p,vec2(-1.,-2.),vec2(-1.7,-18.))-1.35);d=min(d,seg(p,vec2(1.2,-2.),vec2(1.6,-17.))-1.35);core=-d*h.y/20.;if(core<0.)return 0.;H=min(-d,2.)*1.5;al=vec3(.055,.045,.05);return H;}
 // splinters. st 0 stone, 1 bone, 2 what the number was made of
 float n=vn(q*.9+s*50.);core=min(e2.x-2.*n,e2.y-1.5*vn(q.yx*.7+s*9.));if(core<0.)return 0.;H=min(core,1.5)*1.6+n;al=(st<.5?vec3(.28,.13,.10):st<1.5?vec3(.5,.42,.32):vec3(.5,.28,.07))*(.5+.8*n);gl=.5;em=st>1.5?.34:0.;return H;}
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),d=(floor(gl_FragCoord.xy/uRes*g)+.5)/g*uRes-gl_FragCoord.xy,p=Q+dFdx(Q)*d.x+dFdy(Q)*d.y;float step0=216./uGrid;
 float hx=0.,hy=0.,h=0.;vec3 a=vec3(0);vec4 m=vec4(0);float in0=0.;
 for(int i=0;i<3;i++){float v=thing(p+(i==0?vec2(step0,0.):i==1?vec2(0.,step0):vec2(0.)));if(i==0)hx=v;else if(i==1)hy=v;else{h=v;a=al;m=vec4(gl,em,ao,0.);in0=core;}}
 if(in0<0.)discard;
 vec2 n=clamp(vec2(h-hx,h-hy)/step0*.62,-3.,3.);vec3 N=normalize(vec3(n,1.));float s=sin(C.x),k=cos(C.x);N.xy=mat2(k,s,-s,k)*N.xy;float z=B.w+clamp(h,-8.,12.)*.5;int kind=int(B.x+.5);
 gl_FragDepth=clamp(.5-z/1200.,0.,1.);o0=vec4(N.xy*.95,z,1.);o1=vec4(sqrt(clamp(a,0.,1.)),m.x);o2=vec4(m.y,clamp(m.z,0.,1.),kind==4?.125:kind==5&&A.z<12.?.5:.625,fract(B.y+.3));
}
