#include "./field.glsl"
// One point of the lattice. Her blow presses them into rings; then each turns dark red and slides to the nearest strand of a web that was not there before.
out vec2 vS;out vec3 vC;
void main(){int wide=int(ceil(uSize.x*uAt.z/STEP));vec2 c=floor(uAt.xy*uAt.z/STEP)+vec2(gl_InstanceID%wide,gl_InstanceID/wide),home=(c+.5)*STEP,d;float crest=swell(home,d),h=crest*18.5;
 float T0=since(home),on=uWeb.z>0.?1.:0.,k=on*smoothstep(.5,2.6,T0),gone;vec2 p=home+d;
 vec2 rad=normalize(home-uWeb.xy+.01);float ring=on*smoothstep(0.,.10,T0)*exp(-max(T0,0.)*1.5),beat=T0*8.5;p+=rad*ring*15.*sin(beat);float pressed=ring*max(0.,cos(beat));
 if(uRing.w>0.){vec2 z=home-uRing.xy;float r=length(z)+.01,t=uRing.z-r/300.,a=smoothstep(0.,.1,t)*exp(-max(t,0.)*2.2)*uRing.w;p+=z/r*a*13.*sin(t*9.);pressed+=a*max(0.,cos(t*9.))*.8;}
 vec2 to=vec2(0.),way;float ds=1e3;vec4 m=ride(home,gone);float e=min(1.,m.w);if(k>0.)ds=strand(home-uWeb.xy,1.,to,way);float stuck=k*(1.-.7*e);p=mix(p,home+to*smoothstep(40.,14.,ds)+d*.12,stuck);float held=stuck*smoothstep(26.,12.,ds);
 vec4 q=ride(p,gone);q.y+=(h*.55+2.)*(1.-.85*k);
 float low;vec2 way1=part(q.xz,low);q.xz+=way1;q.y-=3.5*low;float foot=min(1.,length(way1)/8.);float up=smoothstep(-.35,.95,crest),l=mix(.009+.058*up*up+.055*smoothstep(.95,2.1,crest),mix(.0,.012,held),k)+.13*e*(1.-.78*k)+.20*pressed+.135*foot*(1.-.5*k);
 // A point has no side: it is turned to the eye, and never smaller than a few of the picture's own.
 float size=(.80+.40*min(up,1.)*(1.-k)+.35*e*(1.-k)+.35*pressed+.30*foot)*2.;vec2 s=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;vec4 o=uPV*vec4(q.xyz,1.),x=uPV*vec4(q.x+size,q.y,q.z,1.);float px=max((x.x-o.x)/o.w,3.2/uRes.x);gl_Position=o;gl_Position.xy+=s*px*vec2(1.,uRes.x/uRes.y)*o.w;
 vS=s;vC=tone(l,e+pressed*.3,on*smoothstep(.15,1.3,T0))*dim(q.xz)*(1.-gone)*uCalm;}
