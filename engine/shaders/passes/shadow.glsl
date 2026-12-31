#include "../common/noise.glsl"
// Shadows for eight lights, and light hanging in the air, at the lighting resolution.
in vec2 uv;uniform sampler2D uW,uS;uniform vec4 uView,uLP[8],uLC[8];uniform vec2 uWin;uniform float uDisc;uniform float uT,uShadow,uGround,uFogAmt;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
float hz(vec2 p){vec2 u=(p-uView.xy)/uView.zw*.5+.5;vec4 s=textureLod(uS,u,0.);if(s.a>.5)return s.z/min(s.a,1.);vec4 w=textureLod(uW,u,0.);return w.a>.5?w.z/min(w.a,1.):-900.;}
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw;vec3 P=vec3(p,hz(p));float j=h21(gl_FragCoord.xy+fract(uT)*17.),sh[8];vec3 sc=vec3(0);
 for(int i=0;i<8;i++){sh[i]=1.;if(uLC[i].w<=0.)continue;vec3 l=uLP[i].xyz;float d2=length(p-l.xy);if(uLP[i].w>900.||d2>uLP[i].w*1.1)continue;
  float s=1.,a=1.;for(int k=0;k<14;k++){float f=(float(k)+j)/14.;vec3 q=mix(P,l,f*.94+.03);float h=hz(q.xy);s*=1.-.3*uShadow*smoothstep(3.,16.,h-q.z)*(1.-smoothstep(60.,140.,h-q.z));vec3 r=mix(vec3(p,l.z),l,f);a*=1.-.13*smoothstep(4.,20.,h-r.z);}
  sh[i]=s;float g=max(0.,1.-d2/(uLP[i].w*.85));sc+=uLC[i].rgb*g*g*g*a*uLC[i].w;}
 // shafts from the great window
 float o=0.;for(int k=0;k<20;k++){vec2 q=mix(p,uWin,(float(k)+j)/20.*.95);o+=step(hz(q),-480.);}o/=20.;float dw=length((p-uWin)*vec2(1,.8));
 float an=atan(p.y-uWin.y,p.x-uWin.x);float ray=.55+.45*vn(vec2(an*9.,uT*.12))+.35*vn(vec2(an*23.,-uT*.2));
 o0=vec4(sh[0],sh[1],sh[2],sh[3]);o1=vec4(sh[4],sh[5],sh[6],sh[7]);/* A black sun stays black. */if(uDisc>0.)o*=smoothstep(uDisc*1.1,uDisc*1.17,length(p-uWin));o2=vec4(sc,o*ray*exp(-dw*.0105));
}
