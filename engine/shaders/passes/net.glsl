#include "../common/noise.glsl"
// The field's sleeping net: a few soft knots at uneven distances, and hair-thin threads between them. It rides on whatever moves the field.
uniform sampler2D uStill,uLens,uFlow;uniform mat4 uPV;uniform vec4 uAt,uHero,uNet,uHole[8];uniform vec2 uSize,uRes;uniform float uT;
// uNet: how far apart the knots are, how many of the places hold one, how bright the net is at rest, how bright when it is struck.
bool there(vec2 c){return h21(mod(c,971.)+2.3)<uNet.y;}
vec2 knot(vec2 c){vec2 i=mod(c,971.);return (c+.5+(h22(i+31.7)-.5)*.92)*uNet.x;}
// Where a point of the net is now, and how much it is stirred: x, height, z, light. torn: a hole or the edge of what is drawn has it.
vec4 ride(vec2 p,out float gone){vec2 u=(p/uAt.z-uAt.xy)/uSize,c=min(u,1.-u);vec2 v=clamp(u,.004,.996);vec2 g=textureLod(uLens,v,0.).xy;vec4 f=textureLod(uFlow,v,0.),m=textureLod(uStill,v,0.);
 vec2 push=f.xy*.14;push*=min(1.,15./(length(push)+.01));vec2 q=p+push-g*9./(1.+.5*length(g));gone=1.-smoothstep(0.,.12,min(c.x,c.y));
 float held=0.;for(int i=0;i<8;i++){vec4 h=uHole[i];if(h.z<=0.)continue;vec2 d=h.xy-q;float r=length(d),k=clamp((h.z-r)/(h.z-h.w),0.,1.);held=max(held,k);q+=d/max(r,.1)*k*k*min(16.,max(0.,r-h.w*.9))+vec2(-d.y,d.x)/max(r,.1)*k*k*9.;gone=max(gone,smoothstep(h.w*1.25,h.w*.95,length(h.xy-q)));}
 float y=textureLod(uStill,clamp((q/uAt.z-uAt.xy)/uSize,.004,.996),0.).x;gone=max(gone,smoothstep(-3.,-12.,y));
 // Only what moves lights it: the slope a hole makes is always there, and so is its current.
 float free=1.-smoothstep(0.,.35,held);float e=f.z*mix(.28,1.25,free)+free*(.9*smoothstep(.06,.9,abs(m.y))+.45*smoothstep(.15,1.3,length(g)))+.25*held;return vec4(q.x,y+1.,q.y,min(e,1.6));}
float dim(vec2 q){float d=length(q-uHero.xy);return .30+.70*exp(-d*d/62000.);}
