#include "./field.glsl"
// What a hole has caught: the lattice itself, wound up into a spiral. Every row of it runs inwards and takes the place of the next one, so it never ends and nothing ever pops. Over the lip the points go out.
out vec2 vS;out vec3 vC;const int ROWS=12,ARMS=22;
vec3 at(vec4 h,float arm,float u){float q=u/float(ROWS),R=h.z*1.08,S=log(R/(h.w*.50)),x=S*(q*.80+q*q*.20),r=R*exp(-x),w=arm*6.2831853/float(ARMS)+x*2.1+q*q*1.3+uT*.13;return vec3(h.xy+vec2(cos(w),sin(w))*r,r);}
float deep(vec2 p){return textureLod(uStill,clamp((p/uAt.z-uAt.xy)/uSize,.004,.996),0.).x;}
void main(){int id=gl_InstanceID%(ROWS*ARMS);vec4 h=uHole[gl_InstanceID/(ROWS*ARMS)];float arm=float(id%ARMS),u=float(id/ARMS)+fract(uT*.62),q=u/float(ROWS);vec3 p=at(h,arm,u),n=at(h,arm,u+.02);
 vec4 A=uPV*vec4(p.x,deep(p.xy)+1.,p.y,1.),B=uPV*vec4(n.x,deep(n.xy)+1.,n.y,1.);vec2 s=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.,d=(B.xy/B.w-A.xy/A.w)*uRes;float L=length(d);d/=L+1e-4;
 // The nearer the lip, the smaller and the more drawn out.
 float near=1.-smoothstep(h.w*.9,h.z*.95,p.z),size=mix(1.85,1.30,near);vec4 x=uPV*vec4(p.x+size,0.,p.y,1.),x0=uPV*vec4(p.x,0.,p.y,1.);float px=max((x.x/x.w-x0.x/x0.w)*uRes.x,2.6);vec2 off=d*s.x*px*(1.+1.5*near*near)+vec2(-d.y,d.x)*s.y*px;gl_Position=A;gl_Position.xy+=off/uRes*A.w;if(h.z<=0.)gl_Position=vec4(2.,2.,2.,1.);
 vec2 k=(p.xy/uAt.z-uAt.xy)/uSize,e=min(k,1.-k);
 // Two soft arms of light turn in it, so that the eye sees it wind.
 float glow=.5+.5*cos((arm/float(ARMS)*2.+q*.9)*6.2831853-uT*.8);vec2 d1;float up=smoothstep(-.35,.95,swell(p.xy,d1)),l=(mix(.013+.055*up*up,.030,near)+.036*near+.062*glow*glow*near)*smoothstep(0.,.09,q)*smoothstep(h.w*.62,h.w*1.02,p.z)*smoothstep(0.,.10,min(e.x,e.y));
 vS=s;vC=tone(l,near*.35,uWeb.z>0.?smoothstep(.15,1.3,since(p.xy)):0.)*dim(p.xy)*uCalm;}
