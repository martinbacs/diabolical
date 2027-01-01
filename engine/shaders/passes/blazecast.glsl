#include "../common/noise.glsl"
// What stands in the way of up to four fires, one channel each. As coarse as the drawn pixels are, so that a shadow has the same hard edge as everything else.
// On the wall it falls flat across the picture: bones, arms and the hero throw it outwards from the fire. On the creature itself its own height decides.
in vec2 uv;out vec4 o;uniform sampler2D uW0,uS0,uS2,uH0;uniform vec4 uView,uAt[4],uHue[4];uniform vec2 uHero;
vec2 at(vec2 p){return (p-uView.xy)/uView.zw*.5+.5;}
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw;vec4 s=textureLod(uS0,uv,0.);float he=step(.5,textureLod(uH0,uv,0.).a),be=step(.5,s.a)*(1.-he),z=he>.5?24.:s.z,j=h21(gl_FragCoord.xy),all[4]=float[4](1.,1.,1.,1.);
 for(int i=0;i<4;i++){if(dot(uHue[i].rgb,vec3(1))<=0.)continue;vec2 d=p-uAt[i].xy;float r=length(d);if(r>uAt[i].w)continue;d/=max(r,1.);float T=1.,skip=uHue[i].w;/* He is only looked for where he can stand in the way. */vec2 w=uHero-uAt[i].xy;bool him=he<.5&&length(w-d*clamp(dot(w,d),0.,r))<30.;
  for(int k=0;k<24;k++){float f=pow((float(k)+j)/24.,1.35),q=r*f;if(q>r-2.)break;vec2 u=at(uAt[i].xy+d*q);if(min(min(u.x,u.y),min(1.-u.x,1.-u.y))<0.)continue;vec4 h=textureLod(uS0,u,0.);
   if(be>.5){if(h.a>.5){float ray=mix(uAt[i].z,z+2.,f);T*=1.-.5*smoothstep(2.,7.,h.z-ray)*smoothstep(skip*.5,skip,q)*(1.-smoothstep(50.,80.,h.z-ray));}}
   else if(h.a>.5){vec4 e=textureLod(uS2,u,0.);T*=1.-(uAt[i].z<20.?.3:.62)*smoothstep(.18,.5,e.y)*step(e.x,.25)*smoothstep(skip*.6,skip,q);}
   if(him)T*=1.-.75*step(.5,textureLod(uH0,u,0.).a)*smoothstep(4.,10.,q);if(T<.02)break;}
  all[i]=T;}
 o=vec4(all[0],all[1],all[2],all[3]);
}
