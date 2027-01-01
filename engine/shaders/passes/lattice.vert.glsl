#include "./field.glsl"
#include "./themes.glsl"
// One point of the lattice. Her blow presses them into rings; then each turns dark red and slides to the nearest strand of a web that was not there before.
uniform float uFine;/* 1: the points between the points. They are only there where a theme needs them */
uniform vec4 uGaze;/* the great eye, which has the place to itself: x, z, how big, how much */uniform float uTrace;/* how much of a figure is seen */uniform vec4 uGhosts[12];/* who has pulled the points to itself: where, how far, how hard */
out vec2 vS;out vec3 vC;
void main(){float S=STEP*(1.-.5*uFine);int wide=int(ceil(uSize.x*uAt.z/S));vec2 c=floor(uAt.xy*uAt.z/S)+vec2(gl_InstanceID%wide,gl_InstanceID/wide),home=(c+.5)*S,d;float crest=swell(home,d),h=crest*18.5*uBreath;d*=uBreath;vec2 away;float kick=dance(home,away);
 float T0=since(home),on=uWeb.z>0.?1.:0.,k=on*smoothstep(.5,2.6,T0),gone;vec2 p=home+d+away*2.6;
 vec2 rad=normalize(home-uWeb.xy+.01);float ring=on*smoothstep(0.,.10,T0)*exp(-max(T0,0.)*1.5),beat=T0*8.5;p+=rad*ring*15.*sin(beat);float pressed=ring*max(0.,cos(beat));
 if(uRing.w>0.){vec2 z=home-uRing.xy;float r=length(z)+.01,t=uRing.z-r/300.,a=smoothstep(0.,.1,t)*exp(-max(t,0.)*2.2)*uRing.w;p+=z/r*a*13.*sin(t*9.);pressed+=a*max(0.,cos(t*9.))*.8;}
 vec2 to=vec2(0.),way;float ds=1e3;vec4 m=ride(home,gone);float e=min(1.,m.w);if(k>0.)ds=strand(home-uWeb.xy,1.,to,way);float stuck=k*(1.-.7*e);p=mix(p,home+to*smoothstep(40.,14.,ds)+d*.12,stuck);float held=stuck*smoothstep(26.,12.,ds);
 Form F=none();if(max(uOld.x,uNew.x)>.5&&k<1.){F=become(home,uHero.xy);F.on*=1.-k;F.blade*=1.-k;F.lift*=1.-k;p=mix(p,home+F.to,min(1.,F.on*1.6)*(1.-.6*e));}
 float drawn=0.;for(int i=0;i<12;i++){vec4 g=uGhosts[i];if(g.w<=0.)continue;vec2 z=p-g.xy;float r=length(z)+.01,a=g.w*smoothstep(g.z,g.z*.15,r);a*=.75+.25*sin(r*.35+float(i)+uT*5.);p-=z*a*.72;p+=vec2(-z.y,z.x)*a*.22;drawn=max(drawn,a);}
 vec4 q=ride(p,gone);q.y+=(h*.55*(1.-.7*min(1.,F.on))+2.)*(1.-.85*k)+F.lift+kick*7.*(1.-.6*k);

 /* It trembles, and then it is among what flies, see cross.vert.glsl. */float left=1.;if(uLeave>0.){float t=min(uLeave,1.)*1.9-length(home-uWeb.xy)/620.-.32*h21(home);q.y+=9.*smoothstep(-.12,0.,t)*sin(uT*70.+h21(home+3.)*6.);left=uLeave>1.5?smoothstep(.0,.5,T0)*on:1.-smoothstep(0.,.06,t);}
 float low;vec2 way1=part(q.xz,low);q.xz+=way1;q.y-=3.5*low;float foot=min(1.,length(way1)/8.);float up=smoothstep(-.35,.95,crest),l=mix(.009+.058*up*up+.055*smoothstep(.95,2.1,crest),mix(.0,.012,held),k)+.13*e*(1.-.78*k)+.20*pressed+.135*foot*(1.-.5*k)+.10*drawn;l=mix(l,l*.55,min(1.,F.on*2.))*(1.-uFine)+F.on*uTrace*(.085+.16*min(1.,pressed)+.05*min(1.,abs(F.lift)*.08));
 l*=1.-min(1.,uGaze.w)*smoothstep(1.12,.84,length((home-uGaze.xy)/(vec2(285.,128.)*max(uGaze.z,.01))));
 // A point has no side: it is turned to the eye, and never smaller than a few of the picture's own.
 float size=(.80+.40*min(up,1.)*(1.-k)+.35*e*(1.-k)+.35*pressed+.30*foot)*2.;vec2 s=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;vec4 o=uPV*vec4(q.xyz,1.),x=uPV*vec4(q.x+size,q.y,q.z,1.);float px=max((x.x-o.x)/o.w,3.2/uRes.x);if(uFine>.5&&F.on<.02)px=0.;
 // A blade stands on its point and leans; he and the herd bend it.
 if(F.blade>.1&&s.y>0.){float H=F.blade*(1.-.75*foot);o=uPV*vec4(q.x+F.lean.x*H*.6+way1.x*.5,q.y+H,q.z+F.lean.y*H*.6+way1.y*.5,1.);px*=.35;}
 gl_Position=o;gl_Position.xy+=s*px*vec2(1.,uRes.x/uRes.y)*o.w;
 vS=F.blade>.1?vec2(s.x,s.y*.62+.1):s;vC=tone(l,e+pressed*.3,on*smoothstep(.15,1.3,T0))*mix(vec3(1.),F.tint*1.25,min(1.,F.on*2.))*dim(q.xz)*(1.-gone)*uCalm*left;}
