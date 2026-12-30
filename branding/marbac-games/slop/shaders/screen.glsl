#include "../../../../engine/shaders/common/noise.glsl"
in vec2 uv;out vec4 o;uniform sampler2D uP,uB;uniform float uT,uParty;
void main(){vec2 q=uv-.5;vec3 c=texture(uP,uv).rgb+texture(uB,uv).rgb*mix(.9,.35,uParty);c=mix(1.-exp(-c*1.6),min(c,1.),uParty);c=pow(c,vec3(1./2.2));c*=1.-dot(q,q)*mix(.9,.35,uParty);c+=(h21(gl_FragCoord.xy+fract(uT)*311.)-.5)*.014;o=vec4(c,1);}
