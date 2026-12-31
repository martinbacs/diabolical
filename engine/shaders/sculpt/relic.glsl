#include "kit.glsl"
// What has come off the giant and gone on living. Each is one thing you can name at a glance, in two or three large shapes and nearly without texture. All face right (+x).
// 0 fingertip, 1 middle and 2 root of a finger, each along +x from its joint. 3 half of two praying hands. 4 an eye. 5, 6, 7 a face that was shed: shut, sighing, screaming.
uniform int uPiece;
const float SKIN=1.,RAW=2.,NAIL=3.,WHITE=4.,EMBER=5.;
float fold(float d,float x,float w,float k){return d+k*exp(-x*x/(w*w));}
vec2 tip(vec3 p){float d=smin(cone(p,vec3(0),vec3(.74,-.02,0),.4,.36),ell(p-vec3(.82,-.07,0),vec3(.46,.34,.38)),.12);d=fold(d,p.x-.02-.12*p.y,.035,.06*smoothstep(-.2,.2,p.y));
 vec2 r=vec2(d,SKIN);float n=ell(p-vec3(1.,.17,0),vec3(.62,.17,.33));n=smax(n,-(p.x-.56+.25*p.z*p.z),.04);r=vec2(max(r.x,-(n-.035)),r.y);return U(r,vec2(n*.9,NAIL));}
vec2 middle(vec3 p){float d=smin(cone(p,vec3(0),vec3(1.15,0,0),.42,.38),ell(p-vec3(0,.07,0),vec3(.4,.44,.42)),.15);for(int i=0;i<3;i++){float f=float(i)-1.;d=fold(d,p.x-.02-.16*f-.1*f*p.y,.032,.06*smoothstep(-.05,.25,p.y));}return vec2(d,SKIN);}
vec2 root(vec3 p){vec2 r=middle(p);float cut=-(p.x+1.-.0*p.y);vec3 q=p-vec3(0,0,0);float d=smin(r.x,cone(q,vec3(-.95,-.06,0),vec3(0),.47,.42),.1);float rag=.07*sin(p.y*17.+2.)+.05*sin(p.y*31.);d=smax(d,-(p.x+.92+rag),.05);r=vec2(d,SKIN);
 r=U(r,vec2(ell(p-vec3(-.95,-.05,0),vec3(.17,.4,.4)),RAW));float b=smin(cone(p,vec3(-.9,0,0),vec3(-1.42,.03,0),.15,.13),min(length(p-vec3(-1.5,.12,0))-.16,length(p-vec3(-1.5,-.08,0))-.15),.08);return U(r,vec2(b,WHITE));}
// One hand of two, turned a little so that we see its back: its palm to the left (-x). The wrist is at the origin.
float digit(vec3 p,vec3 a,vec3 b,vec3 c,float r){return smin(cone(p,a,b,r,r*.92),cone(p,b,c,r*.92,r*.62),.05);}
vec2 pray(vec3 p){vec3 v=p;{float c=.8,k=.6;p.xz=vec2(v.x*c-v.z*k,v.x*k+v.z*c);}p.x-=.06;p.z-=.12;
 float d=smin(cone(p,vec3(.62,-1.2,.05),vec3(.36,-.12,.05),.3,.23),ell(p-vec3(.34,.5,.06),vec3(.24,.72,.44)),.35);
 for(int i=0;i<4;i++){float f=float(i),z=-.33+.25*f,h=(i==1?2.02:i==2?1.95:i==0?1.78:1.55);d=smin(d,digit(p,vec3(.37,.85,z),vec3(.34,1.36,z*1.02),vec3(.06,h,z*.8),.158),i==0?.1:.045);d=smin(d,length(p-vec3(.44,.92,z))-.1,.14);}
 d=smin(d,digit(p,vec3(.36,.1,-.3),vec3(.3,.56,-.56),vec3(.12,1.02,-.6),.165),.16);
 vec2 r=vec2(d,SKIN);
 // torn off above the wrist, and standing on its own sinews
 float rag=-1.02+.1*sin(p.x*13.)+.07*sin(p.z*19.);r.x=smax(r.x,rag-p.y,.04);r=U(r,vec2(ell(p-vec3(.6,-1.,.05),vec3(.24,.14,.24)),RAW));
 for(int i=0;i<4;i++){float f=float(i);r=U(r,vec2(smin(cone(p,vec3(.52+.05*f,-.95,.1*f-.12),vec3(.5+.22*(f-.6),-1.35,-.1),.085,.06),cone(p,vec3(.5+.22*(f-.6),-1.35,-.1),vec3(.42+.36*(f-.5),-1.8,-.1),.06,.02),.05),RAW));}return r;}
vec2 eyeball(vec3 p){vec2 r=vec2(length(p)-.5,WHITE);vec3 q=p-vec3(.2,0,-.36);float i=length(q.xy);r=U(r,vec2(ell(p-vec3(.2,0,-.34),vec3(.27,.27,.2)),EMBER));return U(r,vec2(ell(p-vec3(.23,0,-.47),vec3(.075,.2,.12)),NAIL));}
// A face without a head: loose skin, thick as a blanket. Where the eyes and the mouth were there is nothing.
vec2 shed(vec3 p,float o){float w=.9-.13*p.y*p.y-.12*smoothstep(-.3,-1.4,p.y)+.03*sin(p.y*9.+p.x);vec3 q=p;q.y-=.0;
 float hang=.13*sin(p.x*7.6+2.2)+.06*sin(p.x*15.),low=-1.2-.38*o+.42*p.x*p.x+hang,top=1.12-.3*p.x*p.x+.05*sin(p.x*9.);float s=length(vec2(p.x/w,0));
 float sheet=.42*(p.x*p.x)+.1*sin(p.y*2.2)+.05*sin(p.x*6.+p.y*2.);float z=p.z-sheet+.12;
 // brow, cheeks and a nose fallen flat
 z+=.2*exp(-pow(p.y-.52-.18*abs(p.x),2.)*28.)*smoothstep(.8,.3,abs(p.x));z+=.26*exp(-p.x*p.x*46.)*smoothstep(-.32,-.2,p.y)*smoothstep(.62,.0,p.y);z+=.14*exp(-(pow(abs(p.x)-.44,2.)*18.+pow(p.y+.25,2.)*9.));z+=.05*abs(sin(p.x*7.))*smoothstep(-.7,-1.2,p.y);
 float d=abs(z)-.07;d=smax(d,(s-1.)*w,.06);d=smax(d,p.y-top,.06);d=smax(d,low-p.y,.06);
 vec2 e=vec2(abs(p.x)-.36,p.y-.24+.0*o);e=rot(-.42)*e;float eye=(length(e/vec2(.235,.145+.05*o))-1.)*.14;vec2 m=vec2(p.x+.02,p.y+.62+.2*o);float mouth=(length(m/vec2(.2+.05*o,.055+.36*o))-1.)*.05*(1.+2.*o);float hole=min(eye,mouth);
 vec2 r=vec2(smax(d,-hole,.03)*.6,SKIN);// torn edges are wet
 float edge=min(abs(hole),min(abs(p.y-low),min(abs(p.y-top),abs((s-1.)*w))));if(edge<.04)r.y=RAW;return r;}
vec2 map(vec3 p){return uPiece==0?tip(p):uPiece==1?middle(p):uPiece==2?root(p):uPiece==3?pray(p):uPiece==4?eyeball(p):shed(p,uPiece==5?0.:uPiece==6?.45:1.);}
// Flat, calm colours: one tone for a whole shape, dark only where it folds.
void skin(vec3 p,vec3 n,float m,float ao,float cav,out vec3 a,out float g,out float e){float f=fbm3(p*1.7),d=smoothstep(.62,.18,ao);e=0.;
 if(m<1.5){a=mix(hex(0x73706c),hex(0x8c8780),smoothstep(.35,.65,f));a=mix(a,hex(0x1c0d14),d);g=.35;}
 else if(m<2.5){a=mix(hex(0x5a0d12),hex(0x8e1f1c),f);g=.95;}
 else if(m<3.5){a=hex(0x08070b);g=1.;}
 else if(m<4.5){a=hex(0x9c9484);g=.9;}
 else {a=vec3(.12,.01,0);e=1.;g=.5;}
 a*=1.-.5*max(0.,cav);}
#include "bake.glsl"
