#include "../common/noise.glsl"
// He dies, and the dark takes the picture back. It comes in from every side in roots that feel their way to him, each with a thin edge in the colour
// that hurts here, and his own light is the last to go out. uK: how far it has come 0..1, how much of his light is left, 0, 1 when nothing may move.
in vec2 uv;out vec4 o;uniform sampler2D uC,uH0;uniform vec4 uView,uK;uniform vec2 uAt;uniform vec3 uHot;uniform float uT;
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),k=uK.x,T=floor(uT*20.)/20.;vec2 n=d/max(r,1.);
 // Roots: ridges that run towards him, bent on the way.
 vec2 q=p+(vec2(fbm(p*.018+T*.12),fbm(p*.018+vec2(40.,-T*.12)))-.5)*70.;vec2 m=(q-uAt)/max(length(q-uAt),1.);
 float a=1.-abs(2.*vn(m*5.+vec2(3.,r*.004))-1.),b=1.-abs(2.*vn(m*13.+vec2(r*.011,7.))-1.),root=pow(a,3.)*120.+pow(b,4.)*46.;
 float R=mix(400.,-20.,k),e=r+root-R+(vn(p*.2)-.5)*5.,dark=smoothstep(-1.5,1.5,e);
 vec2 push=n*(7.*k*exp(-max(-e,0.)/60.))*(1.-uK.w);vec3 c=texture(uC,uv+push/uView.zw*.5).rgb;float l=dot(c,vec3(.35,.45,.2)),he=texture(uH0,uv).a;
 c=mix(c,l*uHot*1.3+c*.12,smoothstep(0.,.35,k)*.8*(1.-he));                               // the place loses its colours first
 c*=mix(1.,.55,k);
 float line=exp(-e*e/2.2),vein=e>0.?exp(-e/7.):0.;
 c=mix(c,vec3(0.),dark)+uHot*(line*1.5+vein*.35)*(.5+.8*vn(p*.05+T*2.))*smoothstep(0.,.12,k)*(1.-smoothstep(.93,1.,k));
 float body=he*uK.y;vec3 own=texture(uC,uv).rgb;c=mix(c,own*(.25+.75*uK.y),body);
 c+=vec3(.12,.8,1.)*exp(-r*r/(6.+40.*uK.y))*uK.y*.45;o=vec4(c,1.);
}
