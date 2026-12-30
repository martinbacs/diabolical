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
 else {d=arc(p,vec2(0,.335),vec2(.31,.335),.6,PI*1.5-.6)-.05-.045*smoothstep(-.1,-.25,p.x)*step(.0,p.y);d=min(d,arc(p,vec2(0,-.335),vec2(.35,.335),-PI+.45,PI*1.5-.45)-.05-.055*smoothstep(.1,.3,p.x)*step(p.y,.0));T(.3,.72,.3,.42,.03);T(-.34,-.72,-.34,-.4,.03);}
 return d;}
vec2 metal(vec3 p,bool m){float n=m?6.:5.,w=1.22,i=clamp(floor(p.x/w+n*.5),0.,n-1.);vec2 l=vec2(p.x-(i+.5-n*.5)*w,p.y);int k=int(i);
 int c=m?(k==0?0:k==1?1:k==2?2:k==3?3:k==4?1:4):(k==0?5:k==1?1:k==2?0:k==3?6:7);float d=caps(l,c)-.028,z=abs(p.z)-.16;
 float b=smax(d,z+max(0.,d+.07)*1.1,.035);if(d>.2)b=min(b,max(min(l.x+w*.5,w*.5-l.x),.1));return vec2(b*.7,METAL);}
// ---- slop
vec2 slop(vec3 p){
 float d=ell(p-vec3(0,-.05,.25),vec3(2.25,1.35,.42));
 for(int i=0;i<13;i++){float f=float(i),a=f*.4833+.2*h11(f+2.),L=.18+.42*h11(f*3.1+1.);vec2 u=vec2(cos(a),sin(a)),e=u*vec2(2.05,1.2);vec3 A=vec3(e,.25),B=vec3(e+u*L,.25);float r=.13+.12*h11(f*5.+4.);d=smin(d,smin(cone(p,A,B,r*.9,r*.55),length((p-B)*vec3(1,1,1.2))-r,.12),.22);}
 for(int i=0;i<6;i++){float f=float(i),x=-1.7+.68*f+.2*h11(f),L=.25+.55*h11(f*7.7+2.),r=.075+.04*h11(f+9.);vec3 A=vec3(x,-1.05,.2),B=vec3(x,-1.25-L,.16);d=smin(d,smin(cone(p,A,B,r*1.3,r*.7),length(p-B)-r*1.35,.08),.16);}
 d+=.018*sin(p.x*5.+1.)*sin(p.y*6.+p.x*2.);vec2 r=vec2(d,GOO);
 float w=1e3;vec2 q;
 q=p.xy-vec2(-.42,.62);w=min(seg(q,vec2(0,.42),vec2(-.34,-.36)),min(seg(q,vec2(0,.42),vec2(.34,-.36)),seg(q,vec2(-.2,-.12),vec2(.2,-.12))));   // A
 q=p.xy-vec2(.5,.62);w=min(w,seg(q,vec2(0,.4),vec2(0,-.36)));                                                                          // I
 q=p.xy-vec2(-1.42,-.55);w=min(w,min(arc(q,vec2(0,.22),vec2(.29,.23),.5,PI*1.5-.5),arc(q,vec2(0,-.23),vec2(.31,.22),-PI+.5,PI*1.5-.5))); // S
 q=p.xy-vec2(-.5,-.55);w=min(w,min(seg(q,vec2(-.22,.44),vec2(-.22,-.44)),seg(q,vec2(-.22,-.44),vec2(.24,-.44))));                         // L
 q=p.xy-vec2(.42,-.55);w=min(w,abs(length(q*vec2(1.18,.92))-.4)*.95);                                                                   // O
 q=p.xy-vec2(1.4,-.55);w=min(w,min(seg(q,vec2(-.22,.44),vec2(-.22,-.46)),arc(q,vec2(-.04,.2),vec2(.3,.24),-PI/2.,PI)));w=min(w,min(seg(q,vec2(-.22,.44),vec2(-.04,.44)),seg(q,vec2(-.22,-.04),vec2(-.04,-.04)))); // P
 float l=length(vec2(w,(p.z+.16)*.8))-.165;r=l<r.x+.02?vec2(min(l,r.x),WORD):r;r.x=min(r.x,smin(l,d,.07));return vec2(r.x*.8,r.y);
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
vec2 thumb(vec3 p){
 float d=ell(p-vec3(0,-.05,.1),vec3(.68,.72,.36));
 for(int i=0;i<6;i++){float f=float(i),y=.42-.19*f;vec3 q=p-vec3(0,y,0);d=smin(d,finger(q,vec3(.62-.03*f,0,.0),vec3(.3,.01,-.33),vec3(-.36+.05*f,.0,-.3),.112-.003*f),.035);}
 d=smin(d,smin(cone(p,vec3(-.05,.3,.02),vec3(-.12,.85,-.06),.3,.235),cone(p,vec3(-.12,.85,-.06),vec3(-.27,1.3,.06),.235,.225),.08),.12);
 vec2 nail=vec2(1e3,NAIL);for(int i=0;i<6;i++){float f=float(i);nail=U(nail,vec2(ell(p-vec3(-.36+.05*f,.42-.19*f,-.4),vec3(.085,.055,.04)),NAIL));}
 {vec3 q=p-vec3(-.26,1.31,-.14);q.xy=rot(-.3)*q.xy;nail=U(nail,vec2(ell(q,vec3(.145,.18,.05)),NAIL));}
 return U(arm(p,vec2(d*.9,SKIN)),nail);
}
vec2 map(vec3 p){return uPiece<2?metal(p,uPiece==0):uPiece==2?slop(p):uPiece==3?slap(p):thumb(p);}
void skin(vec3 p,vec3 n,float m,float ao,float cav,out vec3 a,out float g,out float e){
 e=0.;g=.9;if(m<1.5)a=vec3(.9);else if(m<2.5)a=vec3(1.,.16,.48);else if(m<3.5)a=vec3(1.,.86,.12);else if(m<4.5){a=vec3(1.,.62,.07);g=.6;a=mix(a,vec3(.85,.3,.03),clamp(cav*.8,0.,.5));}else if(m<5.5)a=vec3(1.,.83,.5);else if(m<6.5){a=vec3(.93);g=.3;}else{a=mix(vec3(.05,.06,.12),vec3(.3,.33,.45),smoothstep(.93,.97,cos(atan(p.x,-p.z)*26.)));g=.25;}
 g=m<1.5?1.:g;e=(m-1.)/16.;} // the glow channel carries which material this is; see scene.glsl
#include "../../../../engine/shaders/sculpt/bake.glsl"
