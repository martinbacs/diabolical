#include "../common/noise.glsl"
// What nobody has looked at is not a thing but a wave: a handful of strings that swing highest where it is most likely to be. The look tightens them until they break into a body.
// Never fire and never the hero's cyan: a wave can't hurt.
in vec2 P;flat in vec4 a,b,c;out vec4 o;uniform vec4 uView,uGaze;uniform vec2 uRes;uniform float uT,uGrid;uniform sampler2D uH0;
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),uv=gl_FragCoord.xy/uRes,p=uView.xy+((floor(uv*g)+.5)/g*2.-1.)*uView.zw,d=p-a.xy;float px=2.*uView.w/uGrid,s=sin(b.x),k=cos(b.x),t=uT;vec2 q=vec2(d.x*k+d.y*s,d.y*k-d.x*s);
 float u=q.x/a.z,focus=b.w,look=smoothstep(uGaze.w*1.5,0.,length(p-uGaze.xy)),env=b.z<.5?exp(-4.2*u*u)*smoothstep(1.,.8,abs(u)):1.,high=b.z<.5?a.w:mix(a.w,c.z,u*.5+.5),K=6.2832/b.y;if(abs(u)>1.)env=0.;
 float sum=0.,hot=0.,hue=0.;
 for(int i=0;i<6;i++){float n=float(i),f=K*(1.+.045*n),slow=t*(5.+.55*n),ph=f*(b.z<.5?q.x:q.x+a.z)+c.x-slow+n*.42+c.w+look*3.5,y=high*env*(1.-.13*n)*(.8+.2*sin(t*.8+n*1.9+c.w)),v=y*sin(ph),m=y*f*cos(ph);
  // The first string is the plainest; the others are its echoes.
  float e=abs(q.y-v)/sqrt(1.+m*m),w=i==0?px*1.05:px*.62,l=smoothstep(w,w*.35,e)*(i==0?1.:.5-.05*n);sum+=l;hot+=i==0?l:0.;hue+=l*(.5+.5*sin(ph+n*.7));}
 hue/=max(sum,.01);float body=b.z<.5?env*smoothstep(high*1.05,0.,abs(q.y))*.13:0.,dots=step(h21(floor(uv*g)+floor(t*9.)*3.1),body);
 vec3 col=mix(vec3(.16,.08,.75),vec3(.62,.58,.85),smoothstep(.15,.75,hue));col=mix(col,vec3(.8,.22,.6),smoothstep(.8,1.,hue)*.7);col=mix(col,vec3(1.,.95,.88),clamp(hot*(.25+.6*look)+focus*.7,0.,1.));
 // Under 0 it is something that will cut once it is real: the zone's own colour of danger.
 if(c.y<0.)col=mix(vec3(.62,.02,.2),vec3(1.,.3,.5),clamp(hot,0.,1.));
 vec3 r=col*(min(sum,1.4)*(.75+.9*focus+.5*look)+dots*.4)*abs(c.y)*(b.z<.5?.35+.65*smoothstep(0.,.25,env):1.)*(b.z<.5?smoothstep(1.,.6,abs(u)):1.);if(texture(uH0,uv).a>.5)r*=.25;o=vec4(r,0.);}
