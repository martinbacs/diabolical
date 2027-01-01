#include "../common/air.glsl"
// What shines and what stands in the way, spot by spot: rgb the light it sends out times how dense it is, a how dense it is.
// Light that arrived a moment ago is sent on again by smoke, bone and floor: that is how it gets round corners.
in vec2 uv;out vec4 o;uniform sampler2D uS0,uS1,uS2,uH0,uH2,uFlare,uAir;uniform vec4 uView;uniform vec3 uFire;uniform float uGround,uBeat;uniform vec4 uLP[8],uLC[8]; // the lamps of the picture, see shadow.glsl: what has haze round it shines here too
void main(){
 vec2 p=uAirBox.xy+(uv*2.-1.)*uAirBox.zw,q=(p-uView.xy)/uView.zw*.5+.5;vec3 was=min(around(uv),vec3(4.)),L=vec3(0);float k=0.;
 float smoke=textureLod(uAir,uv,0.).x*.0055;L+=was*.85*smoke;k+=smoke;
 if(p.y<uGround-5.){k+=.3;L+=was*vec3(.3,.27,.27)*.3;}
 if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>0.){
  vec4 s=textureLod(uS0,q,0.);if(s.a>.5){vec4 m=textureLod(uS2,q,0.);vec3 al=textureLod(uS1,q,0.).rgb;al*=al;float e=smoothstep(.25,.8,m.x),d=mix(.045,.22,e);L+=d*(was*al*.8+e*mix(uFire,vec3(1.,.42,.12),step(.99,m.w)*step(1.01,s.w))*(1.5+1.6*uBeat));k+=d;}
  vec4 h=textureLod(uH0,q,0.);if(h.a>.5){float e=smoothstep(.2,.7,textureLod(uH2,q,0.).x);L+=.3*(was*.12+e*vec3(.09,.8,1.)*2.4);k+=.3;}}
 for(int i=0;i<8;i++){if(uLC[i].w<=.1)continue;vec2 d=p-uLP[i].xy;float r=4.+uLP[i].w*.035,e=exp(-dot(d,d)/(r*r));L+=uLC[i].rgb*e*.055;k+=e*.01;}
 vec4 f=textureLod(uFlare,uv,0.);L+=f.rgb*.3;k+=f.a*.16;o=vec4(L,k);}
