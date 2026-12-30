#include "../../../../engine/shaders/common/noise.glsl"
// The whole intro in one pass at a low resolution: backlight, throat, jaw, head, name, dust.
// World units: the screen is 270 high, origin in the middle.
in vec2 uv;out vec4 o;
uniform sampler2D uC0,uC1,uC2,uJ0,uJ1,uJ2,uN0,uN1,uN2,uG0,uG1,uG2;
uniform vec4 uCB,uJB,uNB,uGB;            // boxes the sculptures were carved in
uniform vec4 uHead,uJaw,uName,uGames;    // x, y, scale, angle
uniform vec2 uView,uLook;uniform vec3 uPuff;
uniform float uT,uLit,uEyes,uLid,uSuck,uGlow,uBoom,uNameOn,uGamesOn,uDim;
const vec3 BONEL=vec3(.72,.80,1.),RED=vec3(1.,.045,.05),UV=vec3(.36,.07,1.);
vec2 local(vec2 p,vec4 m){p=(p-m.xy)/m.z;float c=cos(m.w),s=sin(m.w);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
vec2 warp(vec2 l){return l+(vec2(vn(l*1.5+uT*.5),vn(l*1.5+9.-uT*.45))-.5)*.05;}
bool take(sampler2D A,sampler2D B,sampler2D C,vec4 b,vec2 l,out vec4 n,out vec4 m,out vec4 x){
 vec2 k=(l-b.xy)/b.zw*.5+.5;n=textureLod(A,k,0.);m=textureLod(B,k,0.);x=textureLod(C,k,0.);n/=max(n.a,.01);
 return textureLod(A,k,0.).a>.5&&all(greaterThan(k,vec2(0)))&&all(lessThan(k,vec2(1)));}
vec3 light(vec4 g,vec4 m,vec4 x,vec2 p,float ang,float key,float rim){
 float ca=cos(ang),sa=sin(ang);vec2 a=vec2(ca*g.x-sa*g.y,sa*g.x+ca*g.y);vec3 n=vec3(a,sqrt(max(.04,1.-dot(a,a))));vec3 al=m.rgb*m.rgb;float ao=x.y;
 float dz=(bayer(gl_FragCoord.xy)-.5)*.22;
 // cold key from above, stepped like paint; blood and ultraviolet from behind
 float k=max(0.,dot(n,normalize(vec3(-.45,.75,.5))));k=floor(k*6.+.5+dz*3.)/6.;
 float r=pow(max(0.,dot(n,normalize(vec3(.9,-.05,-.12)))),1.5),l=pow(max(0.,dot(n,normalize(vec3(-.95,-.25,-.15)))),1.7);
 float sp=pow(max(0.,dot(n,normalize(vec3(-.3,.5,1.1)))),26.)*m.a;
 k*=key;ao*=ao;vec3 c=al*BONEL*k*2.2*(.15+.85*ao)+BONEL*step(.35+dz,sp)*.2*ao*key;
 c+=(al+.04)*(RED*r*4.5+UV*l*4.)*ao*rim; c+=al*RED*uGlow*max(0.,-n.y*.6+.25)*1.6*exp(-abs(p.y-uHead.y+25.)*.03);
 // a vein of light crawling along the grain
 c+=mix(RED,UV,.5+.5*sin(x.w*9.+uT))*pow(.5+.5*cos(6.283*(x.w*9.-uT*.22)),50.)*.5*smoothstep(.5,.8,vn(p*.03+uT*.15));
 return c;}
void main(){
 vec2 p=(uv*2.-1.)*uView;float S=uHead.z;vec4 n,m,x;vec3 c=vec3(0);
 vec2 h=local(p,uHead);
 // the edges are lit first; the face only shows itself once the eyes have opened, and the spines stay in shadow
 float key=(.12+.88*min(1.,uEyes))*mix(1.,.38,smoothstep(.55,1.25,abs(h.x)));
 // behind: a slow halo of marbled light, enough to cut the silhouette out of the dark
 {vec2 q=h*.9;for(int i=0;i<3;i++){float f=float(i)+1.;q+=vec2(sin(q.y*1.6/f+uT*.5+f),cos(q.x*1.4/f-uT*.42+f*2.))*.4/f;}float s=fbm(q*1.7),b=.5+.5*sin(s*24.+uT*.9),r=length(h*vec2(.75,.95)-vec2(0,.25));
  c=mix(RED*.33,UV*.28,smoothstep(.3,1.9,r+s*.6-.3))*(.12+s*.8)*(.55+.55*pow(b,2.))*exp(-r*r*.42)*uLit*(1.+uBoom*2.5);}
 // the throat
 vec2 jl=local(p,uJaw);float open=max(0.,(uHead.y-uJaw.y)/S-.24);
 {vec2 t=h-vec2(0,-.62-open*.5);float e=length(t/vec2(.46,.26+open*.52));if(e<1.){float ring=.5+.5*sin((e*9.+uT*(1.+uSuck*9.)*.9)*3.);vec3 f=vec3(.035,.004,.008)*uLit*(.3+ring)+RED*uGlow*(.05+.95*ring*ring*ring)*pow(1.-e,1.3)*1.35;c=mix(c,f,smoothstep(1.,.86,e));}}
 // strings of sinew that stretch as the mouth opens
 {float sx=abs(h.x),yy=(h.y+.42)/(-.2-open);if(yy>0.&&yy<1.){for(int i=0;i<3;i++){float f=float(i),xx=.36+.07*f+.05*sin(yy*3.14)*(f-1.)+.012*sin(h.y*30.+f*3.);float w=.03*(1.-.7*sin(yy*3.14)*min(1.,open*1.4));if(abs(sx-xx)<w)c=vec3(.16,.02,.02)*uLit*(.4+.6*step(sx,xx));}}}
 if(take(uJ0,uJ1,uJ2,uJB,warp(jl),n,m,x))c=light(n,m,x,p,uJaw.w,key*.8,1.)*uLit;
 if(take(uC0,uC1,uC2,uCB,warp(h),n,m,x)){c=light(n,m,x,p,uHead.w,key,1.)*uLit;
  vec2 e=vec2(abs(h.x),h.y)-vec2(.35,-.05);e=rot(-.28)*e;float sk=length(e/vec2(.25,.215));c*=mix(.05,1.,smoothstep(.62,.98,sk));
  c+=RED*uEyes*.035*smoothstep(1.1,.6,sk);
  vec2 ns=(vec2(abs(h.x),h.y)-vec2(.065,-.36))/vec2(.075,.13);c*=mix(.08,1.,smoothstep(.55,1.05,length(ns)));}
 // eyes: two coals that can look around
 {float s=h.x<0.?-1.:1.;vec2 e=h-vec2(s*.33,-.06)-uLook;float r=length(e/vec2(1.,max(.06,uLid)));vec2 b=(vec2(abs(h.x),h.y)-vec2(.35,-.05));
  if(length(rot(-.28)*b/vec2(.25,.215))<.95){c+=mix(RED*5.,vec3(3.5,1.3,.5),smoothstep(.055,.015,r))*smoothstep(.075,.06,r)*uEyes;c+=RED*.32*exp(-r*r*150.)*uEyes;}}
 if(uNameOn>0.&&take(uN0,uN1,uN2,uNB,local(p,uName),n,m,x))c=light(n,m,x,p,uName.w,1.25,.45)*(1.+uBoom*3.)+RED*uBoom*.25;
 if(uGamesOn>0.&&take(uG0,uG1,uG2,uGB,local(p,uGames),n,m,x))c=light(n,m,x,p,uGames.w,1.35,.3)*1.25;
 // dust: drifts, and streams into the mouth while the thing breathes in
 {vec2 mo=uHead.xy-vec2(0,S*(.65+open*.5));
  for(int i=0;i<2;i++){float f=float(i);vec2 q=p*(.05+.02*f)+vec2(uT*.35,-uT*.22)*(1.+f)+f*7.;vec2 id=floor(q),l=fract(q)-.5,j=h22(id+f*31.)-.5;float d=length(l-j*.8)+step(.13,h21(id+77.));c+=mix(BONEL,RED,step(.6,h21(id)))*step(d,.045)*.32*uLit*(1.-uSuck);}
  if(uSuck>0.){vec2 v=p-mo;float r=length(v),a=atan(v.y,v.x)+3.1416+.22*sin(r*.03);float N=110.,k=floor(a/6.2832*N),rn=h11(k+3.),fl=fract(rn+uT*(.7+rn)*1.35+r*.0052);float w=abs(fract(a/6.2832*N)-.5)*6.2832/N*r;
   c+=mix(BONEL,vec3(1.,.35,.3),h11(k+9.))*step(w,.62)*smoothstep(.9,1.,fl)*uSuck*.7*smoothstep(12.,60.,r)*step(.35,rn);}}
 // one small, disappointing puff
 if(uPuff.z>0.){vec2 v=(p-uPuff.xy)/(12.+34.*(1.-uPuff.z));float f=fbm(v*2.2+vec2(0,uT));c=mix(c,vec3(.62,.58,.62)*(.35+f),smoothstep(1.05,.35,length(v)+(f-.4)*.9)*min(1.,uPuff.z*1.6)*.7);}
 o=vec4(max(c,0.)*uDim,1);
}
