#include "kit.glsl"
// The skin of the giant: the dead, pressed together and still trying to get out, in wet flesh with a few cables pulled through. Repeats every 8 units both ways.
uniform int uPiece;
const float W=8.,C=1.6;
float wave(vec2 p,float k,float s){return sin(p.x*PI*2./W*k+s+1.3*sin(p.y*PI*2./W+s*2.))*sin(p.y*PI*2./W*k+s*1.7+1.1*sin(p.x*PI*2./W-s));}
vec2 map(vec3 p){
 vec2 r=vec2(-p.z+.55+.16*wave(p.xy,2.,1.)+.07*wave(p.xy,5.,4.)+.018*wave(p.xy,13.,2.),SINEW);r.x*=.8;
 // Cords flow round what lies between them: most are bare muscle, a few are pipes.
 float sway=.42*sin(p.x*PI*2./W+1.)+.24*sin(p.x*PI*4./W+p.y*PI*2./W);float s=.8,n=round((p.y+sway)/s),v=p.y+sway-n*s,h=h11(mod(n,10.)+3.);float lift=.36+.3*sin(p.x*PI*2./W*(1.+floor(h*2.))+h*40.);bool pipe=h>.62;
 float rad=pipe?.075:.09+.1*h,cb=length(vec2(v,p.z-lift))-rad*(pipe?1.-.1*abs(sin(p.x*PI*2./W*40.)):1.+.13*sin(atan(p.z-lift,v)*5.+p.x*PI*2./W*3.));r=SU(r,vec2(cb*.65,pipe?CABLE:SINEW),.12);
 vec2 g=floor(p.xy/C);
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=g+vec2(i,j),m=mod(c,5.);float a=h21(m+3.),b=h21(m+17.),e=h21(m+41.),w=h21(m+63.);vec3 q=p-vec3((c+.5)*C+.5*vec2(a-.5,b-.5),.4+.26*e);q.xy=rot((e-.5)*3.6)*q.xy;q.xz=rot((b-.5)*1.1)*q.xz;q.z=-q.z;float z=.78+.42*b;q/=z;
  if(w<.52){ // a skull, mouth open as far as it goes
   vec3 u=vec3(abs(q.x),q.yz);float open=.1+.2*a,d=ell(u-vec3(0,.08,0),vec3(.5,.56,.5));d=smin(d,ell(u-vec3(.2,-.26,.16),vec3(.2,.15,.24)),.12);d=smin(d,ell(u-vec3(0,-.42,.2),vec3(.23,.14,.24)),.1);float jw=ell(u-vec3(0,-.6-open,.12),vec3(.24,.1,.24));jw=smin(jw,cone(u,vec3(.34,-.2,.0),vec3(.22,-.6-open,.12),.05,.07),.08);d=min(d,jw);
   d=smin(d,ell(u-vec3(.19,.06,.43),vec3(.17,.05,.08)),.06);d=smax(d,-ell(u-vec3(.19,-.09,.46),vec3(.135,.13,.26)),.04);d=smax(d,-ell(u-vec3(0,-.28,.46),vec3(.055,.1,.16)),.03);r=SU(r,vec2(d*z*.8,BONE),.07);
   float t=clamp(round(u.x/.062),0.,2.);r=U(r,vec2(cone(u,vec3(t*.062,-.5,.4-t*.02),vec3(t*.062,-.61,.41-t*.02),.028,.01)*z,TOOTH));r=U(r,vec2(cone(u,vec3(t*.062,-.56-open,.34-t*.02),vec3(t*.062,-.46-open,.35-t*.02),.026,.01)*z,TOOTH));}
  else if(w<.7){float yy=q.y,k=clamp(round(yy/.22),-3.,3.),R=.66-.09*abs(k)*.7;float d=length(vec2(length(q.xz*vec2(1.,1.2))-R,yy-k*.22+.2*abs(q.x)))-.05*(1.-.4*abs(q.x));r=SU(r,vec2(d*z*.65,BONE),.06);float kn=clamp(round(yy/.16),-4.,4.);r=SU(r,vec2(ell(q-vec3(0,kn*.16,.6),vec3(.09,.075,.1))*z,BONE),.05);}
  else{ // an arm that ends in a hand, clawing at the surface
   float d=smin(muscle(q,vec3(-.85,-.3,-.1),vec3(.06,.1,.22),.15,.19,.1,8.),ell(q-vec3(.2,.13,.26),vec3(.22,.19,.11)),.08);for(int f=0;f<5;f++){float k=float(f);vec3 o=vec3(.34-.12*step(3.5,k),.0+.09*k,.27),kn=o+vec3(.26-.16*step(3.5,k),.11*(k-1.4),.2);d=smin(d,min(cone(q,o,kn,.05,.045),cone(q,kn,kn+vec3(.2,.05*(k-1.5),-.2),.045,.016)),.025);}r=SU(r,vec2(d*z*.9,e>.6?BONE:SINEW),.07);}
 }
 return r;
}
#include "skin.glsl"
#include "bake.glsl"
