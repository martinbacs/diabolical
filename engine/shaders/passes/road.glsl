#include "../common/noise.glsl"
#include "../common/living.glsl"
// A place that scrolls: two sideways-repeating sculptures at different speeds, behind a ledge that can have gaps.
in vec2 uv;uniform sampler2D uFA,uFB,uFC,uMA,uMB,uMC,uLA,uLB,uLC;uniform vec4 uView,uFBox,uMBox,uLBox;uniform vec2 uRes,uSeg[8];uniform float uX,uT,uGrid,uInner,uGround,uBreath;uniform int uSegs;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec2 br(vec2 p,float k){vec2 f=vec2(vn(p*.018+vec2(0,uT*.13)),vn(p*.018+vec2(5.,-uT*.11)))-.5;return p+f*9.*uBreath*k+vec2(sin(p.y*.045+uT*.5),cos(p.x*.04-uT*.42))*.9*uBreath*k;}
// s: the pixel cell, c: the finer point inside it, both in stage units and already scrolled.
bool layer(sampler2D A,sampler2D B,sampler2D C,vec4 box,vec2 s,vec2 c,float scale,float z){
 vec2 q=(s/scale-box.xy)/box.zw*.5+.5,k=(c/scale-box.xy)/box.zw*.5+.5;if(q.y<=0.||q.y>=1.)return false;q.x=fract(q.x);k.x=fract(k.x);
 vec4 a=textureLod(A,q,0.);if(a.a<.5)return false;vec4 b=textureLod(A,k,0.);if(b.a<.9){b=a;k=q;}
 o0=vec4(b.xy/b.a,a.z/a.a+z,1);vec2 l=(k*2.-1.)*box.zw,t=texel(l,scale),kt=t/box.zw*.5+.5;if(textureLod(A,kt,0.).a<.9)kt=k;o1=textureLod(B,kt,0.);o2=textureLod(C,k,0.);living(t,o0,o1,o2);return true;}
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),c=(floor(uv*g)+.5)/g,S=uView.xy+(c*2.-1.)*uView.zw,P=uView.xy+(mix(c,uv,uInner)*2.-1.)*uView.zw;float px=uView.w*2./uGrid;
 o0=vec4(0,0,-900,0);o1=vec4(0);o2=vec4(0);
 float edge=-1.,side=0.,rag=vn(vec2(S.y*.16,7.))*7.+vn(vec2(S.y*.6,2.))*2.-3.*smoothstep(uGround-14.,uGround,S.y);
 for(int i=0;i<uSegs;i++){float a=S.x-uSeg[i].x,b=uSeg[i].y-S.x,d=min(a,b)-rag;if(d>edge){edge=d;side=a<b?-1.:1.;}}
 vec2 o=vec2(floor(uX/px+.5)*px,-uGround);
 if(edge>0.&&layer(uLA,uLB,uLC,uLBox,S+o,br(P,.25*smoothstep(uGround-12.,uGround-40.,P.y))+o,34.,26.)){float k=smoothstep(7.,0.,edge);o0.xy=mix(o0.xy,vec2(side*.9,o0.y*.4),k);o2.y*=1.-.45*k;return;}
 // Beyond an edge there is only the dark.
 o=vec2(floor(uX*.52/px+.5)*px,-26.);if(layer(uMA,uMB,uMC,uMBox,br(S,.7)+o,br(P,.7)+o,40.,-95.))return;
 o=vec2(floor(uX*.19/px+.5)*px,-50.);if(layer(uFA,uFB,uFC,uFBox,br(S,1.)+o,br(P,1.)+o,29.,-300.))return;
 if(S.y<40.){o0=vec4(0,.2,-260.-4.*(40.-S.y),1);o1=vec4(.05,.03,.06,.2);o2=vec4(0,.25,0,.5);}
}
