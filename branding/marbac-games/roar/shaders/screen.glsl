#include "../../../../engine/shaders/common/noise.glsl"
// Low-resolution picture to full screen: crisp pixels, glow, and a lens that suffers from the impact.
in vec2 uv;out vec4 o;uniform sampler2D uP,uB;uniform vec2 uRes,uLow,uShake;uniform float uT,uCA;
vec3 px(vec2 u){vec2 t=u*uLow,f=fract(t),w=max(fwidth(t),1e-4);return texture(uP,(floor(t)+.5+clamp((f-.5)/w+.0,-.5,.5)*0.+clamp((f-1.)/w+.5,0.,.5)+clamp(f/w-.5,-.5,0.))/uLow).rgb;}
void main(){vec2 u=uv+uShake,q=uv-.5,a=q*(.3+dot(q,q)*2.)*uCA;vec3 c=vec3(px(u-a).r,px(u).g,px(u+a).b);c+=texture(uB,u).rgb*.9;
 c=1.-exp(-c*1.5);c=pow(c,vec3(1./2.2));c*=1.-dot(q,q)*1.1;c*=.94+.06*cos(uv.y*uLow.y*6.2832);
 c+=(h21(gl_FragCoord.xy+fract(uT)*311.)-.5)*.03*smoothstep(0.,.08,lum(c)+.02);o=vec4(c,1);}
