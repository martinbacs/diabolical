#include "../common/noise.glsl"
// What the air carries: x smoke, y heat, z his cold light. The hall slowly breathes out new smoke along its floor; whatever burns heats the air and blackens it.
in vec2 uv;out vec4 o;uniform sampler2D uV,uAir,uLit;uniform vec4 uBox,uStir[24],uHow[24];uniform float uT,uDt,uGround,uNew;uniform int uStirs;
vec2 swirl(vec2 p,float t){for(int i=0;i<3;i++){float f=float(i)+1.;p+=vec2(sin(p.y*1.3/f+t*.7+f*1.7),cos(p.x*1.1/f-t*.6+f*2.3))*.55/f;}return p;}
void main(){
 vec2 p=uBox.xy+(uv*2.-1.)*uBox.zw,v=textureLod(uV,uv,0.).xy;vec4 a=textureLod(uAir,uv-v*uDt/(uBox.zw*2.),0.);
 float want=smoothstep(.3,.8,fbm(swirl(vec2(p.x*.016-uT*.045,p.y*.034),uT*.13)*1.5))*smoothstep(uGround+105.,uGround-8.,p.y);if(uNew>.5)a=vec4(want,0.,0.,1.);
 a.x+=(want-a.x)*(1.-exp(-uDt*.42));a.y*=exp(-uDt*1.5);a.z*=exp(-uDt*2.6);
 vec4 e=textureLod(uLit,uv,0.);float hot=clamp((e.r-max(e.g*.9,e.b*1.5))*2.5,0.,1.),cold=clamp((e.b-e.r*1.5)*2.,0.,1.);a.y+=hot*uDt*5.;a.x+=hot*uDt*1.7;a.z+=cold*uDt*5.;
 for(int i=0;i<24;i++){if(i>=uStirs)break;vec2 d=p-uStir[i].xy;float r=uHow[i].x;float e=exp(-dot(d,d)/(r*r));if(uHow[i].w<0.)a.x-=uHow[i].w*e;else a.x*=1.-uHow[i].w*e;}
 o=vec4(clamp(a.xyz,vec3(0.),vec3(1.5,2.,1.)),1.);}
