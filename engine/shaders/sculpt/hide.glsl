#include "kit.glsl"
// The skin of the giant: the dead, pressed together, with sinew and cable running over them. Repeats every 8 units both ways.
uniform int uPiece;
const float W=8.;
float wave(vec2 p,float k,float s){return sin(p.x*PI*2./W*k+s+1.3*sin(p.y*PI*2./W+s*2.))*sin(p.y*PI*2./W*k+s*1.7+1.1*sin(p.x*PI*2./W-s));}
vec2 map(vec3 p){
 vec2 r=vec2(-p.z+.55+.16*wave(p.xy,2.,1.)+.06*wave(p.xy,5.,4.),SINEW);r.x*=.8;
 // cords and pipes, flowing round what lies between them
 float sway=.34*sin(p.x*PI*2./W+1.)+.2*sin(p.x*PI*4./W+p.y*PI*2./W);float s=.5,n=round((p.y+sway)/s),v=p.y+sway-n*s,h=h11(mod(n,16.)+3.);float lift=.42+.3*sin(p.x*PI*2./W*(1.+floor(h*2.))+h*40.);
 float cb=length(vec2(v,p.z-lift))-(.1+.1*h)*(1.-.16*abs(sin(p.x*PI*2./W*(24.+8.*floor(h*3.)))));r=SU(r,vec2(cb*.65,h>.5?CABLE:SINEW),.09);
 vec2 g=floor(p.xy/2.);
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=g+vec2(i,j),m=mod(c,4.);float a=h21(m+3.),b=h21(m+17.),e=h21(m+41.);vec3 q=p-vec3((c+.5)*2.+.55*vec2(a-.5,b-.5),.42+.2*e);q.xy=rot((e-.5)*4.4)*q.xy;q.xz=rot((a-.5)*.9)*q.xz;q.z=-q.z;float z=.8+.35*b;q/=z;
  if(a<.56){vec3 u=vec3(abs(q.x),q.yz);float d=ell(u,vec3(.52,.62,.5));d=smin(d,ell(u-vec3(0,-.55,.05),vec3(.31,.36,.36)),.15);d=smax(d,-ell(u-vec3(.2,-.08,.46),vec3(.14,.15,.24)),.05);d=smax(d,-ell(u-vec3(0,-.33,.48),vec3(.06,.1,.16)),.03);d=smax(d,-ell(u-vec3(0,-.72,.36),vec3(.15,.1+.12*e,.2)),.04);r=SU(r,vec2(d*z*.85,BONE),.09);float t=clamp(round(u.x/.07),0.,2.);r=U(r,vec2(cone(u,vec3(t*.07,-.58,.4),vec3(t*.07,-.7,.41),.03,.012)*z,TOOTH));}
  else if(a<.8){float yy=q.y,k=clamp(round(yy/.21),-4.,4.),R=.72-.1*abs(k)*.6;float d=length(vec2(length(q.xz*vec2(1.,1.25))-R,yy-k*.21-.12*abs(q.x)))-.06;r=SU(r,vec2(d*z*.7,BONE),.06);r=SU(r,vec2(ell(q-vec3(0,0,.72),vec3(.1,1.,.1))*z,BONE),.08);}
  else{float d=smin(muscle(q,vec3(-.9,-.3,0),vec3(.1,.1,.25),.16,.2,.12,8.),ell(q-vec3(.2,.13,.27),vec3(.24,.2,.12)),.08);for(int f=0;f<4;f++){float k=float(f);vec3 o=vec3(.38,.02+.09*k,.27);d=smin(d,smin(cone(q,o,o+vec3(.34,.1*(k-1.),.12),.055,.045),cone(q,o+vec3(.34,.1*(k-1.),.12),o+vec3(.56,.13*(k-1.),-.08),.045,.02),.03),.03);}r=SU(r,vec2(d*z,e>.5?SINEW:BONE),.08);}
 }
 return r;
}
#include "skin.glsl"
#include "bake.glsl"
