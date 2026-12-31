#include "../common/noise.glsl"
// A dark place is lit by the fire of one heart. The fire does not fly: it runs in the seams of the stone, from hollow to hollow,
// and what it has passed keeps its light. uK: how dark it is before, how far the fire has come, how much of it still glows, how strongly the heart beats now.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW2,uS0,uS2,uH0;uniform vec4 uView,uK;uniform vec2 uAt;uniform vec3 uHot;uniform float uT;
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),he=texture(uH0,uv).a,be=texture(uS0,uv).a,T=floor(uT*20.)/20.;vec3 c=texture(uC,uv).rgb;
 float ao=mix(texture(uW2,uv).y,texture(uS2,uv).y,be),stone=max(be,texture(uW0,uv).a);vec2 n=mix(texture(uW0,uv).xy,texture(uS0,uv).xy,be);
 float path=r+(fbm(p*.03)-.5)*120.+(ao-.5)*34.,e=path-uK.y,seam=pow(smoothstep(.62,.08,ao),1.5)+.8*pow(clamp(length(n),0.,1.),8.);
 float lit=smoothstep(8.,-46.,e),front=exp(-e*e/70.),trail=e<0.?exp(e/120.):0.;
 float beat=uK.w*exp(-r*r/(2500.+9000.*uK.w)),dark=uK.x*(1.-lit);
 vec3 night=c*(.035+1.1*beat)+uHot*beat*1.1*seam*stone;c=mix(c,night,dark);
 float grain=.6+.8*vn(p*.13+vec2(0.,-T*4.));
 c+=(uHot*(front*1.5+trail*.5)+vec3(1.,.85,.55)*front*front*.8)*seam*stone*grain*uK.z;
 o=vec4(mix(c,texture(uC,uv).rgb,he),1.);
}
