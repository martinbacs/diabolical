#include "../common/noise.glsl"
// The giant's surface. The mesh gives the big shapes; the skin of the dead (assets/carvings/hide) is laid over it at three sizes, so there is always something to see, from his feet to the horizon.
in vec3 vO,vW,vN,vON;in float vAO;flat in int vM;
uniform sampler2D uHA,uHB,uHC;uniform mat3 uCamera;uniform vec3 uEye,uEyes[3];uniform vec4 uHeat;uniform vec2 uFog;uniform float uT,uFar,uUnit,uTile,uDim;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
struct Skin{vec2 n;float ao,k,g,f;};
Skin at(vec2 u){vec4 a=texture(uHA,u),b=texture(uHB,u),c=texture(uHC,u);return Skin(a.xy/max(a.a,.01),c.g,dot(b.rgb,vec3(.4,.4,.2)),b.a,c.a);}
// Laid on from the side the surface faces most; the edges between sides are torn by noise.
vec3 lay(float size,float k,vec3 n,inout float ao,inout float al,inout float gl,out float fl){vec3 w=abs(vON);w.x*=.9;vec3 q=vO/size;w+=.16*(vn3(q*5.)-.5);vec3 t,b;vec2 u;if(w.z>w.x&&w.z>w.y){u=q.xy;t=vec3(1,0,0);b=vec3(0,1,0);}else if(w.y>w.x){u=q.xz;t=vec3(1,0,0);b=vec3(0,0,1);}else{u=q.zy;t=vec3(0,0,1);b=vec3(0,1,0);}Skin s=at(u);ao*=mix(1.,s.ao,k);al*=mix(1.,.45+1.5*s.k,k);gl=mix(gl,s.g,k*.6);fl=s.f;return n+(t*s.n.x+b*s.n.y)*k;}
void main(){
 vec3 n=normalize(vN),on=vec3(0),V=vW-uEye;float w=-dot(V,uCamera[2]),px=w/uFar/max(uUnit,1e-4)*.6;int m=vM;
 float ao=vAO*vAO,al=1.,gl=.6,em=0.,fl=0.,f1,f2,f3;bool plain=m==5||m==7||m==8;float kt=m==4?.25:m==3?.4:1.;
 // Each size fades in as its details become larger than a pixel.
 if(!plain){on=lay(uTile,kt*.95*smoothstep(uTile*.05,uTile*.012,px),on,ao,al,gl,f1);on=lay(uTile*6.3,kt*.85*smoothstep(uTile*.3,uTile*.08,px)*smoothstep(uTile*.0012,uTile*.007,px),on,ao,al,gl,f2);on=lay(uTile*31.,kt*.6*smoothstep(uTile*.012,uTile*.05,px),on,ao,al,gl,f3);fl=mix(f1,f2,smoothstep(uTile*.01,uTile*.05,px));}
 vec3 c;float r=vn3(vO/uTile*2.3+7.),r2=vn3(vO/uTile*vec3(9.,3.,9.));
 if(m==1||m==6){c=mix(vec3(.07,.062,.06),vec3(.34,.29,.25),r*r*1.1);c=mix(c,vec3(.05,.03,.04),smoothstep(.55,.8,r2)*.5);gl=max(gl,.45);if(m==6)c*=.5;}
 else if(m==2){c=mix(vec3(.03,.016,.026),vec3(.14,.045,.05),r2);c=mix(c,vec3(.2,.13,.12),smoothstep(.6,.8,r)*.35);gl=.85;}
 else if(m==3){c=mix(vec3(.02,.02,.028),vec3(.09,.085,.1),r);gl=.95;}
 else if(m==4){c=mix(vec3(.28,.2,.13),vec3(.8,.72,.55),r);gl=.9;}
 else if(m==5){float v=vn3(vO*.05+vec3(0,-uT*.7,uT*.2)),v2=vn3(vO*.14+vec3(uT*.3,-uT*1.6,0));em=.35+.65*smoothstep(.35,.75,v*.6+v2*.4);c=vec3(.1,.02,.01);ao=1.;}
 else if(m==8){float v=vn3(vO*.006+vec3(0,-uT*.35,0)),v2=vn3(vO*.019+vec3(uT*.2,-uT*.8,0));em=(.25+.75*smoothstep(.3,.75,v*.55+v2*.45))*uHeat.w;c=vec3(.12,.03,.02);ao=1.;}
 else{ // an eye: wet black ball, a burning ring, a slit
  int i=vO.y>140.?2:vO.x<0.?0:1;vec3 q=(vO-uEyes[i])/(i==2?70.:62.);float h=i==0?uHeat.x:i==1?uHeat.y:uHeat.z,d=length(q.xy),g=atan(q.y,q.x),slit=abs(q.x)/(.05+.2*h)+max(0.,abs(q.y)-.42)*9.;c=vec3(.03,.02,.03);gl=1.;
  if(h>=0.){float iris=smoothstep(.8,.6,d)*smoothstep(.75,1.25,slit);em=iris*(.2+.8*h)*(.6+.4*vn(vec2(g*7.,d*5.-uT*.6)))*step(.02,h)+.95*h*smoothstep(1.35,1.05,slit)*smoothstep(.85,1.,slit);}
  else{float v=vn3(q*4.+uT*.1);c=vec3(.12,.02,.02)*v;em=smoothstep(.62,.8,v)*.55*max(0.,2.+h);n=normalize(n+.8*(vec3(v,r,r2)-.5));}ao=1.;}
 n=normalize(n+on*1.05);vec3 e=n*uCamera;if(e.z<.03)e.z=.03;e=normalize(e);
 // Depth is squeezed the further away it is, so light still reaches the giant. Clouds swallow what is low.
 float z=(uFar-w)*uUnit;z=z<0.?-170.*log(1.-z/170.):min(z,95.);z-=1100.*smoothstep(uFog.x,uFog.y,vW.y+260.*(fbm(vW.xz*.0011+uT*.02)-.5));
 o0=vec4(e.xy,z,1);o1=vec4(sqrt(clamp(c*al*uDim,0.,1.)),gl);o2=vec4(em,clamp(ao,0.,1.),float(m)/8.,fl);}
