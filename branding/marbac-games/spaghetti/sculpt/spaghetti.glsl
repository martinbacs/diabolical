#include "../../../../engine/shaders/sculpt/kit.glsl"
// MARBAC and GAMES in expensive metal, AI SLOP in slop, and a hand with too many fingers.
uniform int uPiece;
const float METAL=1.,GOO=2.,WORD=3.,SKIN=4.,NAIL=5.,SHIRT=6.,SUIT=7.;
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
// Distance to an arc that starts at angle a and runs l radians counter-clockwise.
float arc(vec2 p,vec2 c,vec2 r,float a,float l){p-=c;float k=min(r.x,r.y);vec2 q=p/r;float t=mod(atan(q.y,q.x)-a,2.*PI);if(t<l){float e=length(q);return abs(e-1.)*mix(k,length(p)/max(e,.001),.8);}return min(length(p-r*vec2(cos(a),sin(a))),length(p-r*vec2(cos(a+l),sin(a+l))));}
// ---- expensive capitals: thick and thin strokes with small sharp serifs
#define T(ax,ay,bx,by,w) d=min(d,bar(p,vec2(ax,ay),vec2(bx,by),w))
#define F(X,Y,W) d=min(d,max(abs(p.x-(X))-(W),abs(p.y-(Y))-.032-.05*pow(max(0.,1.-abs(p.x-(X))/(W)),2.)))
float bar(vec2 p,vec2 a,vec2 b,float w){vec2 e=b-a;float L=length(e);e/=L;vec2 q=p-a;float t=dot(q,e);return max(abs(q.x*e.y-q.y*e.x)-w,max(-t,t-L));}
float caps(vec2 p,int c){float d=1e3;
 if(c==0){T(-.44,.68,-.44,-.68,.04);T(.44,.68,.44,-.68,.1);T(-.44,.7,.02,-.62,.095);T(.42,.7,-.01,-.62,.04);F(-.44,-.67,.17);F(.44,-.67,.22);F(-.5,.67,.14);F(.5,.67,.14);}
 else if(c==1){T(0.,.76,-.42,-.68,.04);T(-.03,.76,.4,-.68,.1);T(-.27,-.2,.25,-.2,.035);F(-.43,-.67,.16);F(.41,-.67,.2);}
 else if(c==2||c==3){T(-.3,.68,-.3,-.68,.1);F(-.32,-.67,.2);F(-.34,.67,.16);float t=c==2?-.02:.06;d=min(d,arc(p,vec2(.06,(.67+t)*.5),vec2(.3,(.67-t)*.5),-PI/2.,PI)-.045-.05*smoothstep(.1,.35,p.x));T(-.3,.67,.07,.67,.035);T(-.3,t,.07,t,.035);
  if(c==2)T(.02,-.02,.44,-.7,.09);else{d=min(d,arc(p,vec2(.08,-.305),vec2(.36,.365),-PI/2.,PI)-.045-.055*smoothstep(.1,.4,p.x));T(-.3,-.67,.09,-.67,.035);}if(c==2)F(.45,-.67,.12);}
 else if(c==4||c==5){d=arc(p,vec2(.06,0),vec2(.52,.67),.72,4.85)-.045-.06*smoothstep(.0,-.4,p.x);if(c==4){T(.46,.72,.46,.34,.03);}else{T(.46,.72,.46,.36,.03);T(.44,-.02,.44,-.6,.095);F(.42,-.04,.2);}}
 else if(c==6){T(-.28,.68,-.28,-.68,.1);T(-.4,.67,.34,.67,.035);T(-.4,-.67,.38,-.67,.035);T(-.28,.02,.2,.02,.035);T(.34,.7,.34,.42,.03);T(.38,-.7,.38,-.38,.03);T(.2,.15,.2,-.11,.03);}
 else if(c==8){T(0.,.68,0.,-.68,.1);F(0.,-.67,.21);F(0.,.67,.21);}                                                              // I
 else if(c==9){T(-.28,.68,-.28,-.68,.1);F(-.28,.67,.2);T(-.4,-.67,.38,-.67,.035);T(.38,-.7,.38,-.36,.03);}                          // L
 else if(c==10){float a=abs(p.x);d=arc(p,vec2(0),vec2(.54,.67),0.,2.*PI)-.04-.065*smoothstep(.1,.5,a);}                              // O
 else if(c==11){T(-.28,.68,-.28,-.68,.1);F(-.28,-.67,.21);F(-.32,.67,.16);d=min(d,arc(p,vec2(.08,.32),vec2(.32,.35),-PI/2.,PI)-.045-.055*smoothstep(.1,.38,p.x));T(-.28,.67,.09,.67,.035);T(-.28,-.03,.09,-.03,.035);} // P
 else {d=arc(p,vec2(0,.335),vec2(.31,.335),.6,PI*1.5-.6)-.05-.045*smoothstep(-.1,-.25,p.x)*step(.0,p.y);d=min(d,arc(p,vec2(0,-.335),vec2(.35,.335),-PI+.45,PI*1.5-.45)-.05-.055*smoothstep(.1,.3,p.x)*step(p.y,.0));T(.3,.72,.3,.42,.03);T(-.34,-.72,-.34,-.4,.03);}
 return d;}
vec2 metal(vec3 p,int which){float n=which==0?6.:which==1?5.:7.,w=1.22,i=clamp(floor(p.x/w+n*.5),0.,n-1.);vec2 l=vec2(p.x-(i+.5-n*.5)*w,p.y);int k=int(i);
 int c=which==0?(k==0?0:k==1?1:k==2?2:k==3?3:k==4?1:4):which==1?(k==0?5:k==1?1:k==2?0:k==3?6:7):(k==0?1:k==1?8:k==2?-1:k==3?7:k==4?9:k==5?10:11);
 float d=c<0?.6:caps(l,c)-.012,z=abs(p.z)-.16;
 float b=smax(d,z+max(0.,d+.07)*1.1,.035);if(d>.2)b=min(b,max(min(l.x+w*.5,w*.5-l.x),.1));return vec2(b*.7,METAL);}
// ---- food
const float NOODLE=8.,MEAT=9.,HAIR=10.,EYE=11.,LEAF=12.,PLATE=13.,TIE=14.,LIP=15.,DARK=16.;
// Two layers of strands wandering over a surface. Returns their height, 0..1.
float strands(vec2 p,float k){float h=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=rot(f*1.15+.4)*p+f*3.7;q+=(vec2(vn(q*1.3+f),vn(q*1.3+9.-f))-.5)*1.5;float s=fract(q.y*k)-.5;h=max(h,sqrt(max(0.,1.-s*s*6.5))*(.72+.28*vn(q*2.1+f*5.)));}return h;}
vec2 pasta(vec3 p,float d,vec2 uvw,float k){float h=strands(uvw,k);return vec2(d-.085*h,h>.42?NOODLE:GOO);}
vec2 word(vec2 p){float w=1e3;vec2 q;
 q=p-vec2(-.42,.66);w=min(seg(q,vec2(0,.44),vec2(-.36,-.38)),min(seg(q,vec2(0,.44),vec2(.36,-.38)),seg(q,vec2(-.2,-.14),vec2(.2,-.14))));
 q=p-vec2(.52,.66);w=min(w,seg(q,vec2(0,.42),vec2(0,-.38)));
 q=p-vec2(-1.5,-.56);w=min(w,min(arc(q,vec2(0,.23),vec2(.3,.24),.5,PI*1.5-.5),arc(q,vec2(0,-.24),vec2(.32,.23),-PI+.5,PI*1.5-.5)));
 q=p-vec2(-.54,-.56);w=min(w,min(seg(q,vec2(-.22,.46),vec2(-.22,-.46)),seg(q,vec2(-.22,-.46),vec2(.24,-.46))));
 q=p-vec2(.42,-.56);w=min(w,abs(length(q*vec2(1.16,.92))-.42)*.95);
 q=p-vec2(1.46,-.56);w=min(w,min(seg(q,vec2(-.22,.46),vec2(-.22,-.48)),arc(q,vec2(-.04,.21),vec2(.32,.25),-PI/2.,PI)));w=min(w,min(seg(q,vec2(-.22,.46),vec2(-.04,.46)),seg(q,vec2(-.22,-.04),vec2(-.04,-.04))));
 return vec2(w,0);}
vec2 slop(vec3 p){
 float d=ell(p-vec3(0,-.05,.3),vec3(2.3,1.4,.4));
 for(int i=0;i<13;i++){float f=float(i),a=f*.4833+.2*h11(f+2.),L=.12+.4*h11(f*3.1+1.);vec2 u=vec2(cos(a),sin(a)),e=u*vec2(2.1,1.25);vec3 A=vec3(e,.3),B=vec3(e+u*L,.3);float r=.1+.1*h11(f*5.+4.);d=smin(d,smin(cone(p,A,B,r*.9,r*.5),length((p-B)*vec3(1,1,1.3))-r,.1),.2);}
 for(int i=0;i<5;i++){float f=float(i),x=-1.6+.8*f+.2*h11(f),L=.2+.5*h11(f*7.7+2.),r=.06+.03*h11(f+9.);vec3 A=vec3(x,-1.1,.24),B=vec3(x,-1.3-L,.2);d=smin(d,smin(cone(p,A,B,r*1.3,r*.7),length(p-B)-r*1.3,.07),.14);}
 vec2 r=vec2(d,GOO);
 // a nest of spaghetti around the words
 float rad=length(p.xy*vec2(.62,1.));{float b=ell(p-vec3(0,0,.16),vec3(2.12,1.36,.36));if(b<.3){vec2 n=pasta(p,b,p.xy,4.6);r=U(r,n);}else r=U(r,vec2(b-.1,NOODLE));}
 for(int i=0;i<6;i++){float f=float(i),a=f*2.4+.3;vec2 c=vec2(cos(a)*1.95,sin(a)*1.12);float R=.2+.07*h11(f+3.);float m=length(p-vec3(c,-.12))-R;if(m<.15)m+=(fbm3(p*9.)-.5)*.1;r=U(r,vec2(m,MEAT));}
 for(int i=0;i<3;i++){vec3 q=p-vec3(-1.15+float(i)*.17,1.02+.12*sin(float(i)*3.),-.32);q.xy=rot(float(i)*1.1-.5)*q.xy;r=U(r,vec2(ell(q,vec3(.2,.1,.03+.02*abs(sin(q.x*9.)))),LEAF));}
 // the words: strands laid side by side along every letter
 float w=word(p.xy).x+.016*sin(p.x*7.+p.y*5.);float tr=w<.27?abs(abs(w-.105)-.068):w-.24;if(w>=.27)tr=w-.173;float hz=.4+.03*sin(p.x*9.+w*30.)+.03*sin(p.y*8.-w*20.)-w*w*1.1;
 float l=length(vec2(tr,p.z+hz))-.066;float core=max(w-.2,abs(p.z+.18)-.2);r=U(r,vec2(core,GOO));r=U(r,vec2(l,WORD));
 return vec2(r.x*.62,r.y);
}
vec2 plate(vec3 p){
 float d=max(length(p.xz*vec2(1.,1.))-2.5,abs(p.y+.62-.12*smoothstep(1.4,2.5,length(p.xz)))-.05);vec2 r=vec2(d*.8,PLATE);
 float b=ell(p-vec3(0,-.45,0),vec3(1.85,.85,1.5));if(b<.3)r=U(r,pasta(p,b,vec2(atan(p.x,-p.z+.6)*1.7,p.y*1.6+p.x*.2),4.2)*vec2(1.));else r=U(r,vec2(b-.1,NOODLE));
 for(int i=0;i<5;i++){float f=float(i);vec3 c=vec3(-1.15+f*.6,-.12+.34*sin(f*1.7+.4),-1.02-.12*cos(f*2.));float m=length(p-c)-.25;if(m<.15)m+=(fbm3(p*8.)-.5)*.1;r=U(r,vec2(m,MEAT));}
 if(r.y!=PLATE)r.x=max(r.x,-(p.y+.6));return vec2(r.x*.62,r.y);
}
// ---- the man. He does not exist, and it shows. v picks one of four moments, each wrong in its own way.
vec2 man(vec3 p,int v){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);float m=v==0?.12:v==1?1.:v==2?.62:.2,bulge=v==0?.35:v==3?1.:0.,odd=v==2?1.:0.;
 float d=ell(p-vec3(0,.48,.12),vec3(.74,.94,.8));d=smin(d,ell(p-vec3(0,-.12-.12*m,.0),vec3(.55,.52,.6)),.2);
 d=smin(d,ell(q-vec3(.4+.08*bulge,-.02-.04*bulge,-.4),vec3(.22+.12*bulge,.2+.1*bulge,.22+.1*bulge)),.16);
 d=smin(d,cone(q,vec3(.08,.56,-.66),vec3(.48,.55,-.46),.09,.08),.12);
 vec3 N=p-vec3(.07*odd,0,0);d=smin(d,cone(N,vec3(0,.46,-.68),vec3(0,.14,-.95),.07,.125),.09);d=smin(d,length(vec3(abs(N.x)-.1,N.y-.11,N.z+.84))-.08,.05);
 d=smax(d,-(length(vec3(abs(N.x)-.055,N.y-.045,N.z+.95))-.035),.03);
 d=smin(d,ell(q-vec3(.8,.28,.12),vec3(.09,.23,.15)),.06);
 d=smin(d,cone(p,vec3(0,-.3,.12),vec3(0,-1.3,.2),.4,.42),.12);
 // eyes, set in lids
 float big=odd*(sx>0.?.06:-.025);vec3 ec=vec3(.29,.36-(sx>0.?.07*odd:0.),-.53),E=q-ec;float R=.17+big;
 d=smax(d,-ell(E-vec3(0,0,-.17),vec3(R*1.05,R*.72,.17)),.05);
 float lid=length(E)-R-.028;float slit=ell(E-vec3(0,-.005,-R),vec3(R*.92,v==3?.028:.085+big*.7,.2));d=smin(d,smax(lid,-slit,.015),.03);
 // mouth
 vec3 M=p-vec3(.1*odd,-.33-.1*m,-.56);vec2 mr=vec2(.21+.05*m+.07*odd,.03+.2*m);d=smax(d,-ell(M,vec3(mr,.42)),.03);
 float e2=(length(M.xy/mr)-1.)*min(mr.x,mr.y*1.6+.03);float lip=length(vec2(e2,M.z+.07+.35*M.x*M.x*-1.))-.052;
 d+=.012*(fbm3(p*vec3(7.,9.,7.))-.5);d+=.006*sin(p.y*60.+4.*sin(p.x*5.))*smoothstep(.78,.95,p.y)*step(p.z,-.2);
 vec2 r=vec2(d,SKIN);r=SU(r,vec2(lip,LIP),.045);r=U(r,vec2(length(E)-R,EYE));r=U(r,vec2(ell(M-vec3(0,0,.12),vec3(mr*1.05+.02,.12)),DARK));
 if(m>.3){float tw=odd>.5?.052:.072,n=clamp(round(M.x/tw),-6.,6.);vec3 t=vec3(M.x-n*tw,M.y-mr.y*.78+n*n*.004,M.z+.03);r=U(r,vec2(max(ell(t,vec3(tw*.56,.085,.05)),length(M.xy/(mr*1.02))-1.),SHIRT));if(odd>.5){t.y=M.y+mr.y*.72;r=U(r,vec2(max(ell(t,vec3(tw*.56,.08,.05)),length(M.xy/(mr*1.02))-1.),SHIRT));}}
 // moustache, eyebrows, side parting
 float cb=.014*sin(q.x*70.+p.y*40.);float mu=smin(cone(q,vec3(.03,-.06,-.86),vec3(.28,-.13,-.76),.1,.085),cone(q,vec3(.28,-.13,-.76),vec3(.52,-.05-.16*(v==3?sx:0.),-.55),.085,.015),.05)+cb;r=SU(r,vec2(mu*.9,HAIR),.02);
 r=SU(r,vec2(cone(q,vec3(.12,.6,-.78),vec3(.5,.62+.05*sx*odd,-.55),.045,.028)+cb*.7,HAIR),.02);if(v==2&&sx>0.)r=SU(r,vec2(cone(q,vec3(.2,.77,-.72),vec3(.48,.76,-.55),.034,.02)+cb*.7,HAIR),.02);
 float ha=ell(p-vec3(-.02,.6,.22),vec3(.86,.96,.92))+.02*sin(p.x*48.+p.z*30.+6.*p.y)+.03*sin(p.x*9.+1.);ha=smax(ha,-(p.y-1.0+.16*p.x+1.25*max(0.,p.z+.5)),.06);ha=smax(ha,-(p.y-.2),.05);r=SU(r,vec2(ha*.8,HAIR),.03);
 // suit
 float s=ell(p-vec3(0,-1.95,.35),vec3(1.95,.92,.72));float V=q.x-.05-.42*clamp(p.y+1.75,0.,1.);r=U(r,vec2(smax(s,-(V)*.9+.0,.03),SUIT));r=U(r,vec2(s+.05,SHIRT));
 r=U(r,vec2(smax(abs(length((p-vec3(0,0,.16)).xz)-.47)-.03,abs(p.y+1.0+.35*(p.z+.3))-.13,.04),SHIRT));r=U(r,vec2(smin(ell(p-vec3(0,-1.22,-.36),vec3(.13,.11,.09)),cone(p,vec3(0,-1.3,-.36),vec3(0,-2.4,-.52),.07,.17),.04),TIE));
 return vec2(r.x*.8,r.y);
}
// ---- the whole name laid out in loose spaghetti on an empty plate (used by the Supper intro)
// One pen stroke is a handful of separate strands lying side by side, crossing over each other, none of them the same length.
float laid(float s,float v,float z,float len,float seed){float d=1e3;if(abs(v)>.36||s<-.36||s>len+.36)return length(vec3(max(abs(v)-.2,0.),max(max(-s,s-len)-.2,0.),max(abs(z)-.1,0.)));
 for(int k=0;k<7;k++){float f=float(k),a=h11(seed*7.3+f*3.1),b=h11(seed*3.7+f*5.9+1.);float e=clamp(s,-.03-.13*a*a,len+.03+.13*b*b),o=(f-3.)*.029;
  float w=o+.045*sin(e*(3.2+3.*a)+b*6.3)+.016*sin(e*11.+a*20.),h=.03-.075*b-.04*sin(e*(4.+3.*b)+a*6.3+f);d=min(d,length(vec3(s-e,v-w,z-h))-.033-.004*a);}
 return d;}
// The strokes of M A R B C G E S, one unit high and centred: a line from xy to zw, or, where BOW has a length, an arc (centre, radii).
const vec4 PEN[28]=vec4[28](vec4(-0.300,-0.460,-0.270,0.460),vec4(-0.270,0.460,0.000,-0.120),vec4(0.000,-0.120,0.270,0.460),vec4(0.270,0.460,0.300,-0.460),vec4(-0.300,-0.460,0.000,0.480),vec4(0.000,0.480,0.300,-0.460),vec4(-0.190,-0.140,0.190,-0.140),vec4(-0.220,-0.460,-0.220,0.460),vec4(-0.220,0.460,0.030,0.460),vec4(-0.220,0.000,0.030,0.000),vec4(0.030,0.230,0.240,0.230),vec4(0.020,0.000,0.290,-0.460),vec4(-0.220,-0.460,-0.220,0.460),vec4(-0.220,0.460,0.000,0.460),vec4(-0.220,0.030,0.020,0.030),vec4(-0.220,-0.460,0.020,-0.460),vec4(0.000,0.245,0.220,0.215),vec4(0.020,-0.215,0.270,0.245),vec4(0.030,0.000,0.310,0.460),vec4(0.030,0.000,0.310,0.460),vec4(0.260,-0.300,0.260,-0.130),vec4(0.250,-0.110,0.090,-0.110),vec4(-0.220,-0.460,-0.220,0.460),vec4(-0.220,0.460,0.250,0.460),vec4(-0.220,0.010,0.170,0.010),vec4(-0.220,-0.460,0.270,-0.460),vec4(0.000,0.225,0.240,0.235),vec4(0.000,-0.235,0.260,0.225));
const vec2 BOW[28]=vec2[28](vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(-1.571,3.142),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(-1.571,3.142),vec2(-1.571,3.142),vec2(0.850,4.583),vec2(1.050,4.750),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.000,0.000),vec2(0.500,4.212),vec2(-2.642,4.212));
const ivec2 NAME[11]=ivec2[11](ivec2(0,4),ivec2(4,3),ivec2(7,5),ivec2(12,6),ivec2(4,3),ivec2(18,1),ivec2(19,3),ivec2(4,3),ivec2(0,4),ivec2(22,4),ivec2(26,2)); // first stroke, how many
float letter(vec3 p,int k){float w=1e3;ivec2 g=NAME[k];
 for(int i=0;i<6;i++){if(i>=g.y)break;vec4 a=PEN[g.x+i];vec2 b=BOW[g.x+i];float s,v,l,m=1.;
  if(b.y>0.){vec2 q=(p.xy-a.xy)/a.zw;float R=(a.z+a.w)*.5,e=length(q),t=mod(atan(q.y,q.x)-b.x+(2.*PI-b.y)*.5,2.*PI)-(2.*PI-b.y)*.5;s=t*R;l=b.y*R;v=(e-1.)*mix(min(a.z,a.w),length(p.xy-a.xy)/max(e,.001),.8);m=.85;}
  else{vec2 e=a.zw-a.xy,q=p.xy-a.xy;l=length(e);e/=l;s=dot(q,e);v=e.x*q.y-e.y*q.x;}
  w=min(w,laid(s,v,p.z,l,float(k*13+i))*m);}
 return w;}
// Letters too far away to matter are left out altogether, which keeps the soft shadows on the plate clean.
float words(vec3 p){float best=1e3;for(int r=0;r<2;r++){vec3 a=p-vec3(0,r==0?.66:-.66,0);if(abs(a.y)>1.1)continue;float n=r==0?6.:5.,x=a.x/.92+n*.5,i0=floor(x),side=fract(x)>.5?1.:-1.;
 for(int j=0;j<2;j++){float i=i0+side*float(j);if(i<0.||i>=n)continue;int k=int(i)+r*6;vec3 q=vec3(a.x-(i+.5-n*.5)*.92,a.yz);q.xy=rot((h11(float(k)*3.1)-.5)*.13)*q.xy;best=min(best,letter(q,k));}}
 return best;}
vec2 platter(vec3 p){
 float e=(length(p.xy/vec2(4.35,2.72))-1.)*2.72;vec2 r=vec2(max(e,abs(p.z-.19+.2*smoothstep(-.45,-.06,e))-.05)*.7,PLATE);
 float w=words(p/1.15)*1.15;
 return U(r,vec2(w*.8,WORD));
}
// ---- the hand
float finger(vec3 p,vec3 a,vec3 b,vec3 c,float r){return smin(smin(cone(p,a,b,r*1.05,r*.95),cone(p,b,c,r*.95,r*.8),.04),length(p-b)-r*1.06,.05);}
vec2 arm(vec3 p,vec2 r){float d=cone(p,vec3(0,-.5,.05),vec3(0,-1.6,.1),.46,.36);r.x=smin(r.x,d,.2);
 float a=length((p-vec3(0,0,.1)).xz*vec2(1.,1.15));r=U(r,vec2(smax(abs(a-.47-.03*(-1.25-p.y))-.04,abs(p.y+1.5)-.2,.04),SHIRT));r=U(r,vec2(smax(abs(a-.56-.09*(-1.6-p.y))-.05,abs(p.y+2.6)-1.,.05),SUIT));
 r=U(r,vec2(length(p-vec3(.2,-1.5,-.38))-.055,METAL));return r;}
vec2 slap(vec3 p){
 float d=smin(ell(p-vec3(0,.02,0),vec3(.8,.82,.27)),ell(p-vec3(0,.4,.0),vec3(.86,.42,.22)),.12);vec2 nail=vec2(1e3,NAIL);
 for(int i=0;i<6;i++){float f=float(i),x=(f-2.5)*.262,a=(f-2.5)*.125,L=1.2-.075*(f-2.7)*(f-2.7);vec2 u=vec2(sin(a),cos(a));vec3 A=vec3(x,.55-.02*abs(f-2.5),-.02),B=A+vec3(u*L*.5,-.07),C=A+vec3(u*L,-.02);d=smin(d,finger(p,A,B,C,.145),.06);
  vec3 q=p-C-vec3(-u*.03,-.085);q.xy=mat2(u.y,u.x,-u.x,u.y)*q.xy;nail=U(nail,vec2(ell(q,vec3(.075,.105,.04)),NAIL));d=smax(d,-(length((p-B-vec3(0,0,-.16))*vec3(.35,2.4,1.))-.05),.03);}
 d=smin(d,finger(p,vec3(-.55,-.25,.0),vec3(-1.05,.12,-.06),vec3(-1.3,.55,-.02),.165),.14);nail=U(nail,vec2(ell(p-vec3(-1.29,.53,-.13),vec3(.085,.115,.04)),NAIL));
 return U(arm(p,vec2(d*.9,SKIN)),nail);
}
vec2 fork(vec3 p){
 float d=ell(p-vec3(0,-.05,.1),vec3(.66,.7,.34));
 for(int i=0;i<6;i++){float f=float(i),y=.42-.19*f;vec3 q=p-vec3(0,y,0);d=smin(d,finger(q,vec3(.62-.03*f,0,.0),vec3(.3,.01,-.33),vec3(-.36+.05*f,.0,-.3),.115-.003*f),.035);}
 d=smin(d,finger(p,vec3(-.4,.05,.0),vec3(-.36,.42,-.22),vec3(.02,.56,-.36),.15),.1);vec2 r=vec2(d*.9,SKIN);
 for(int i=0;i<6;i++){float f=float(i);r=U(r,vec2(ell(p-vec3(-.36+.05*f,.42-.19*f,-.4),vec3(.085,.055,.04)),NAIL));}
 r=arm(p,r);float k=cone(p,vec3(-.05,.3,-.14),vec3(.02,1.25,-.2),.05,.045);k=smin(k,ell(p-vec3(.02,1.36,-.2),vec3(.2,.14,.05)),.08);for(int i=0;i<5;i++){float x=-.15+.085*float(i);k=min(k,cone(p,vec3(.02+x,1.42,-.2),vec3(.02+x*1.15+.03*sin(float(i)*4.),1.95,-.26),.026,.016));}r=U(r,vec2(k,METAL));
 float b=ell(p-vec3(.04,1.72,-.2),vec3(.34,.26,.28));if(b<.25)r=U(r,pasta(p,b,vec2(p.x*.4+.6,p.y*1.9+.35*p.x),4.4));else r=U(r,vec2(b-.1,NOODLE));return vec2(r.x*.75,r.y);
}
vec2 map(vec3 p){return uPiece<2?metal(p,uPiece):uPiece==2?slop(p):uPiece==3?slap(p):uPiece==4?fork(p):uPiece==5?metal(p,2):uPiece==6?plate(p):uPiece>10?platter(p):man(p,uPiece-7);}
void skin(vec3 p,vec3 n,float m,float ao,float cav,out vec3 a,out float g,out float e){
 float f=fbm3(p*6.),f2=fbm3(p*19.);e=0.;g=.9;
 if(m<1.5){a=vec3(.9);g=1.;}
 else if(m<2.5){a=mix(vec3(.62,.03,.01),vec3(.85,.13,.02),f);a=mix(a,vec3(.95,.4,.1),smoothstep(.62,.7,f2)*.5);g=1.;}
 else if(m<3.5||m>7.5&&m<8.5){a=mix(vec3(.93,.62,.2),vec3(1.,.82,.42),f);if(m>7.)a=mix(a,vec3(.85,.2,.03),smoothstep(.45,.62,fbm3(p*3.+5.))*.6);if(m>7.&&(uPiece==2||uPiece>10))a*=vec3(.8,.4,.2);g=.95;}
 else if(m<4.5){a=mix(vec3(.72,.4,.27),vec3(.86,.55,.4),f);a=mix(a,vec3(.75,.24,.18),smoothstep(.5,.7,fbm3(p*3.+2.))*.4);a=mix(a,vec3(.5,.2,.13),clamp(cav*.8,0.,.5));g=.45+.3*f2;}
 else if(m<5.5)a=vec3(.93,.72,.62);else if(m<6.5){a=vec3(.88,.86,.82);g=.35;}
 else if(m<7.5){a=mix(vec3(.05,.06,.1),vec3(.28,.31,.42),smoothstep(.9,.97,cos(p.x*(uPiece>6?38.:0.)+atan(p.x,-p.z)*(uPiece>6?0.:26.))));g=.2;}
 else if(m<9.5){a=mix(vec3(.2,.07,.03),vec3(.42,.18,.08),f2);g=.6;}
 else if(m<10.5){a=mix(vec3(.24,.08,.02),vec3(.56,.24,.07),f2);g=.6;}
 else if(m<11.5){vec3 c=vec3(.29,.36,-.53);vec2 q=vec2(abs(p.x)-c.x+.02*sign(p.x),p.y-c.y+.02);if(uPiece==9&&p.x>0.)q.y+=.07;float r=length(q);a=mix(vec3(.9,.86,.82),vec3(.7,.25,.2),smoothstep(.1,.19,r)*.5);a=mix(a,vec3(.16,.3,.34),smoothstep(.078,.07,r));a=mix(a,vec3(.01),smoothstep(.038,.032,r));g=1.;}
 else if(m<12.5){a=vec3(.06,.3,.05);g=.6;}else if(m<13.5){a=vec3(.86,.86,.84);g=.9;}
 else if(m<14.5){a=mix(vec3(.4,.02,.04),vec3(.75,.55,.2),step(.8,sin((p.x+p.y)*32.)));g=.5;}
 else if(m<15.5){a=vec3(.68,.24,.2);g=.8;}else{a=vec3(.06,.005,.005);g=.6;}
 e=(m-1.)/16.;} // the glow channel carries which material this is; see the shaders
#include "../../../../engine/shaders/sculpt/bake.glsl"
