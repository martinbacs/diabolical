#include "../common/noise.glsl"
#include "../common/living.glsl"
in vec2 L;uniform sampler2D uA,uB,uC;uniform vec4 uView,uBox,uPose;uniform vec2 uRes;uniform float uMirror,uT,uZ,uGrid,uInner,uWarp,uDisp,uFlail;
#include "../common/wounds.glsl"
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec2 wp(vec2 l){ // tissue never quite stops moving
 vec2 f=vec2(vn(l*1.3+vec2(0,uT*.35)),vn(l*1.3+vec2(7.,-uT*.3)))-.5,g=vec2(vn(l*4.+uT*.6),vn(l*4.-uT*.5))-.5;l+=(f*.22+g*.05)*uWarp;
 float d=max(0.,-l.y-1.1);l.x+=sin(l.y*3.-uT*1.3+l.x*.8)*.045*d*uFlail;return l;}
void main(){
 vec2 cell=floor(gl_FragCoord.xy/uRes*vec2(uGrid*uRes.x/uRes.y,uGrid)),d=(cell+.5)/vec2(uGrid*uRes.x/uRes.y,uGrid)*uRes-gl_FragCoord.xy;
 vec2 S=L+dFdx(L)*d.x+dFdy(L)*d.y; if(uDisp>0.){vec2 j=h22(cell*.5+floor(uT*7.))-.5;float on=step(1.-uDisp*.4,h21(floor(cell/3.)+floor(uT*3.)*1.7));S+=j*on*uDisp*.7;}
 vec2 s=(wp(S)-uBox.xy)/uBox.zw*.5+.5,k=(wp(mix(S,L,uInner))-uBox.xy)/uBox.zw*.5+.5;
 vec4 a=texture(uA,s);if(a.a<.5||any(lessThan(s,vec2(0)))||any(greaterThan(s,vec2(1)))||uTorn>0.&&torn1(uBox.xy+(s*2.-1.)*uBox.zw)>.93)discard;
 vec4 b=texture(uA,k);if(b.a<.9)b=a,k=s; b/=b.a;
 vec2 n=b.xy*vec2(uMirror,1);float c=cos(uPose.z),q=sin(uPose.z);n=mat2(c,q,-q,c)*n;float z=a.z/a.a+uZ;
 gl_FragDepth=clamp(.5-z/1200.,0.,1.);vec2 l=uBox.xy+(k*2.-1.)*uBox.zw,t=texel(l,uPose.w),kt=(t-uBox.xy)/uBox.zw*.5+.5;if(texture(uA,kt).a<.9)kt=k;o0=vec4(n,z,1);o1=texture(uB,kt);o2=texture(uC,k);living(t,o0,o1,o2);if(uTorn>0.)wounds(t,mat2(c,q,-q,c)*mat2(uMirror,0,0,1),o0,o1,o2);
}
