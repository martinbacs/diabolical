// A slab of the broken picture. Its front still carries what was painted by light on it; its sides are raw stone, lit by what is behind the wall.
in vec2 vAt;in vec3 vN,vP;in vec4 vI;out vec4 o;
uniform sampler2D uPic;uniform vec2 uHole,uHalf;uniform vec3 uGlow;uniform float uPower;
#include "../common/noise.glsl"
void main(){
 vec2 at=(vAt-vec2(0,108))/uHalf*.5+.5;vec3 n=normalize(vN),L=normalize(vec3(uHole,-90.)-vP);float loose=clamp(vI.w*3.,0.,1.),c=vI.z,lit=max(dot(n,L),0.);
 vec2 q=floor(vAt/.6)*.6;float grit=fbm(q*.09+vI.y*7.);
 if(vI.y<.5){vec2 k=clamp(at,.002,.998);vec3 pic=texture(uPic,k).rgb;float off=clamp(max(abs(at.x-.5),abs(at.y-.5))*2.-1.,0.,1.);pic=mix(pic,vec3(.012,.014,.016)*(1.+grit),smoothstep(0.,.05,off));
  float vein=smoothstep(.36,.72,vn(vAt*.045+3.)),rim=exp(-vI.x*(1.7-.9*vein))*c*(.12+1.1*vein*vein);pic*=mix(1.,.5+.5*abs(n.z),loose);o=vec4(pic+uGlow*uPower*(rim*(.3+.6*grit)+lit*loose*.07*(.3+grit)),1);}
 else o=vec4((vec3(.016,.017,.02)+uGlow*uPower*(vI.y<1.5?.05+.42*lit:.03+.2*lit))*(.35+1.2*grit),1);
}
