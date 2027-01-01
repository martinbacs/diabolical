#include "../common/noise.glsl"
// What lies far below the field: a slow night with depth, and the black hole that turns in it. Drawn for a piece of the ground, not for the screen, so that nothing in it crawls when the camera moves.
in vec2 uv;out vec4 o;uniform vec4 uAt,uHero;uniform vec2 uSize;uniform float uT,uHell,uStorm;
float mist(vec2 p){return vn(p)*.62+vn(p*2.1+7.3)*.28+vn(p*4.3+3.1)*.10;}
void main(){vec2 P=(uAt.xy+uv*uSize)*uAt.z,H=uHero.xy;
 // Three depths. The deeper, the more it goes along with him.
 vec2 a=P-H*.82,b=P-H*.62,c=P-H*.38;float w1=mist(a*.0042+vec2(uT*.006,0.)),deep=mist(a*.0061+w1*1.3+vec2(3.,uT*.004)),mid=mist(b*.0105+w1*.9-vec2(uT*.009,1.)),high=mist(c*.017+mid*.8+vec2(5.,-uT*.012));
 vec3 v=vec3(.0006,.0009,.0022)+vec3(.0045,.0075,.0200)*pow(smoothstep(.34,.82,deep),1.6)+vec3(.0120,.0050,.0190)*pow(smoothstep(.42,.86,mid),2.)*(.3+deep);
 // Veils that hang in it, thin where a slow mist crosses its middle.
 float s1=1.-smoothstep(0.,.16,abs(mid-.5)),s2=1.-smoothstep(0.,.12,abs(high-.48));v+=vec3(.0035,.0090,.0170)*s1*s1*smoothstep(.40,.75,deep)+vec3(.0050,.0060,.0120)*s2*s2*smoothstep(.45,.8,w1);
 vec2 z=(P-H)+H/(1.+length(H)/260.)*.45+vec2(0.,22.);float R=mix(24.,104.,uHell*uHell),q=length(z*vec2(1.,1.12))/R;vec2 way=z/max(length(z),.01);float w=1.5*log(q+.08)-uT*.055,cs=cos(w),sn=sin(w);vec2 arm=vec2(way.x*cs-way.y*sn,way.x*sn+way.y*cs);
 float veil=mist(arm*1.9+q*.22+4.),out1=max(q-1.,0.),disc=smoothstep(.92,1.25,q)*exp(-out1*.95);
 vec3 fire=vec3(.030,.0016,.0036)*disc*smoothstep(.22,.80,veil)*1.1+vec3(.050,.0060,.0085)*exp(-pow((q-1.03)*(q>1.03?6.:14.),2.));
 v*=mix(1.,smoothstep(.62,1.08,q),.9);v+=fire*(.32+.36*uHell);o=vec4(v,1.);}
