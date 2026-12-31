#include "../common/noise.glsl"
// The hero's nuke. First all light streams into his chest and the rest of the picture goes out. Then one ring runs through it,
// and what it has passed stands for a moment in cold light, like bones under a lamp. Works on the light itself, before glow and pixels.
// uK: how far the light is drawn in, how far the ring has come (under 0: not yet), how much of the cold is left, 1 when nothing may move.
in vec2 uv;out vec4 o;uniform sampler2D uC;uniform vec4 uView,uK;uniform vec2 uAt;uniform float uT;
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),in0=uK.x,R=uK.y,left=uK.z,T=floor(uT*24.)/24.;vec2 n=d/max(r,1.);
 float veil=fbm(n*3.+vec2(r*.012,T*.7)),e=r-R+(veil-.5)*22.,W=10.+.04*max(R,0.),front=R<0.?0.:(e>0.?exp(-e*e/(W*W)):exp(e/(W*2.6)))*left;
 vec2 push=n*(in0*(6.+.05*r)*(R<0.?1.:0.)-front*11.*cos(e/W*2.))*(1.-uK.w);
 vec3 c=texture(uC,uv+push/uView.zw*.5).rgb;float l=dot(c,vec3(.35,.45,.2));
 float behind=R<0.?0.:smoothstep(4.,-26.,e)*left;c=mix(c,vec3(.05,.42,.58)*l*1.5+vec3(.5,.95,1.)*l*l*.8,behind*.92);
 c*=mix(1.,.05+1.15*exp(-r*r/1500.),in0*(1.-behind));
 float thread=pow(vn(n*17.+vec2(floor(T*9.)*3.1,0.)),6.)*smoothstep(.35,.8,vn(vec2(r*.045+T*9.,3.)+n*5.));if(R<0.)c+=vec3(.1,.75,1.)*thread*in0*smoothstep(6.,26.,r)*exp(-r/85.)*1.6;
 c+=vec3(.12,.8,1.)*front*(.18+1.1*exp(-e*e/7.))*(.55+.9*veil);o=vec4(c,1.);
}
