#include "../common/noise.glsl"
// Threads of light in the field. They are born at places of their own, in no row, and lie along the current: short and all but dark at rest, long and bright where it runs.
uniform sampler2D uStill,uFlow;uniform mat4 uPV;uniform vec4 uAt,uHero,uHole[8];uniform vec2 uSize,uRes,uRest;uniform float uT;out float vL;out float vS;out vec3 vC;
const float S=8.5;const int N=7;
vec2 uvAt(vec2 p){return (p/uAt.z-uAt.xy)/uSize;}
void main(){int wide=int(ceil(uSize.x*uAt.z/S));vec2 cell=floor(uAt.xy*uAt.z/S)+vec2(gl_InstanceID%wide,gl_InstanceID/wide);vec2 id=mod(cell,977.);
 float age=uT*(.16+.14*h21(id+3.7))+h21(id+9.1),n=floor(age),t=age-n;vec2 p=(cell+h22(id+n*17.3))*S;int k=gl_VertexID/2;float side=float(gl_VertexID%2)*2.-1.;
 vec4 f=textureLod(uFlow,uvAt(p),0.);float e=f.z;p+=f.xy*(t-.5)*.35;
 // It follows the current backwards, so it bends with it.
 vec2 q=p,d=f.xy;float h=(.030+.022*h21(id+5.5))*min(1.,75./(length(f.xy)+1.));for(int i=0;i<k;i++){d=textureLod(uFlow,uvAt(q),0.).xy;q-=d*h;}
 float slow=length(f.xy),x=float(k)/float(N-1);q-=normalize(f.xy+vec2(.01,0.))*x*9.;
 vec2 u=uvAt(q);vec4 m=textureLod(uStill,u,0.);vec4 a=uPV*vec4(q.x,m.x+.8,q.y,1.);vec2 z=q-normalize(d+vec2(.01,0.));vec4 b=uPV*vec4(z.x,m.x+.8,z.y,1.);vec2 s=(b.xy/b.w-a.xy/a.w)*uRes;s=vec2(-s.y,s.x)/(length(s)+1e-5);
 float px=uRes.y/720.,w=px*(1.0+.9*min(1.2,e))*sqrt(max(.05,sin(3.14159*min(1.,(1.-x)*.92+.06))));gl_Position=a;gl_Position.xy+=s*side*(w+.8)/uRes*2.*a.w;
 // A slow breath passes over all of it, wide and faint.
 float far=length(q-uHero.xy),breath=smoothstep(.45,.85,vn(q*.011+vec2(uT*.11,-uT*.07))),deep=smoothstep(-34.,-4.,m.x),life=smoothstep(0.,.22,t)*smoothstep(1.,.65,t);vec2 c=min(u,1.-u);
 float l=.003+.026*breath+.010*exp(-far*far/3600.)+.30*e*e/(1.+.6*e*e);l*=life*(1.-x*.8)*deep*(.3+.7*exp(-far*far/80000.))*smoothstep(0.,.13,min(c.x,c.y))*(1.-smoothstep(.1,.5,m.z));
 l*=1.-uRest.x*.45-uRest.y*.15;/* the softer pictures */
 float held=0.;for(int i=0;i<8;i++){vec4 h=uHole[i];if(h.z>0.)held=max(held,smoothstep(h.z*.95,h.w*1.4,length(q-h.xy)));}
 vL=l*held;vS=side*(w+.8)/max(w,.01);vC=mix(vec3(.24,.42,1.),vec3(.86,.93,1.),smoothstep(.45,1.2,e)*.8);}
