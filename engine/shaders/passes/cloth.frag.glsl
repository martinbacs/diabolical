#include "../common/noise.glsl"
#include "../common/tender.glsl"
// The field is not drawn. What is drawn is the light that comes through it: bent where it moves, gathered into soft threads where it is folded, and nothing at all where it is at rest.
in vec2 vP,vQ;out vec4 o;uniform sampler2D uStill,uLens,uFlow;uniform float uT;uniform vec4 uHero,uAt,uBurst,uFeet[4],uStrand[4],uTaut[4];uniform float uLeak,uEmber,uHush;uniform vec2 uSize;uniform vec3 uRose,uBack;uniform vec2 uRest;
#include "../common/noise.glsl"
#include "./hers.glsl"
uniform vec3 uEye;uniform vec4 uLane;/* the middle of her web, how much of it is there, how wide it is */uniform vec4 uRay[16];/* x cos a - z sin a = c; how tight, under 0 how slack it hangs since it was cut; how hard it burns */uniform vec4 uKnot[16];/* where, how open, under 0 it is gone; how hurt */
// Her harp: two fans of strands that burn like lasers. Each begins as a hair of light, swells while it is drawn tight and flares when it snaps. Light and harm have one shape (Harp.light): where no light falls he is safe. When it snaps it also whips up, higher than he could jump.
const vec3 HOT=vec3(1.,.90,.92);float hash1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 harp(vec2 P){vec2 q=P-uLane.xy;vec3 c=vec3(0.);float px=max(fwidth(q.x),fwidth(q.y)),e=length(q)*(1.+.11*abs(cos(4.*atan(q.y,q.x))))-uLane.w,in1=smoothstep(3.,-1.,e);
 if(e<4.)for(int n=0;n<16;n++){vec4 R=uRay[n];float a=cos(R.x),b=sin(R.x),off=q.x*a-q.y*b-R.y,u=q.x*b+q.y*a,k=max(R.z,0.),x=k*k,id=float(n);
  if(R.z<0.){/* cut: it falls slack and goes out */float g=-R.z,l=abs(off-g*9.*sin(u*.045+id*2.3)*(.6+.4*sin(u*.11+id)));c+=uRose*.22*(1.-g)*exp(-l*l/(px*px+.3));continue;}
  float l=abs(off-(1.-.6*k)*3.5*min(1.,k*9.)*sin(u*.05+id*1.7)*sin(uT*47.+id*2.1)*step(R.w,.01));if(l>46.)continue;
  float w=max(.45+.9*x+1.3*R.w,px*.75),r=mix(3.+11.*k,16.5,R.w),flow=.9+.1*sin(u*.09-uT*19.+id*2.);
  c+=(uRose*(exp(-l*l/(r*r))*(.07*smoothstep(0.,.06,k)+.40*x+.66*R.w)+exp(-l/(r*.28))*(.10*k+.35*x+.6*R.w))+mix(uRose,HOT,.35+.65*max(x,R.w))*exp(-l*l/(w*w))*(.045+.13*smoothstep(0.,.06,k)+1.1*x+2.1*R.w))*flow;
  if(R.w>0.)for(int j=1;j<3;j++){vec2 o=mix(P,uEye.xz,float(j)*9./uEye.y)-uLane.xy;float d=o.x*a-o.y*b-R.y;c+=mix(uRose,HOT,.4)*R.w*exp(-d*d/max(1.2,px*px))*(.55-.18*float(j));}}
 c*=in1;/* Its edge burns all the time, and beyond it everything does. */float y=max(e,0.);c+=uRose*(.16*exp(-y/20.)+.005)*smoothstep(-1.5,1.5,e)+uRose*.26*exp(-e*e/20.)+HOT*.50*exp(-e*e/max(.45,px*px));
 // Its knots: brown, wet, tied flesh. Shut they are small and dark; open they swell and beat, and a shot goes in.
 vec2 g=(floor(P/.8)+.5)*.8;if(e<20.)for(int n=0;n<16;n++){vec4 K=uKnot[n];if(K.z<0.)continue;vec2 m=(g-K.xy)/vec2(1.,1.12);float id=float(n),d=length(m);if(d>14.)continue;float an=atan(m.y,m.x),r=mix(4.,10.4+.7*sin(uT*9.+id),K.z)*(1.+.05*sin(an*4.+id*1.9)+.06*sin(an*7.-id*3.1));if(d>r)continue;
  vec3 N=vec3(m/r,sqrt(max(0.,1.-d*d/(r*r))));vec4 w=cords(N*1.9+id*3.7,uT);float L=clamp(dot(normalize(N+w.xyz*vec3(5.,5.,0.)),normalize(vec3(-.45,-.65,.6))),0.,1.);L=floor(L*5.+.5)/5.;
  vec3 t=flesh(w.w,hash1(vec2(id,3.)))*mix(vec3(.17,.12,.12),vec3(.95,.30,.34)*(.18+1.15*L),K.z)*(.25+.75*N.z);t+=vec3(.75,.55,.45)*.30*K.z*step(.95,L)*step(.6,w.w);c=mix(t,vec3(1.3),K.w*.8);}
 return c*uLane.z;}
// Her web in black space: one huge web near enough to be read, two more far below, all of silk that is nearly out. It is brighter where it runs square to the light, and a slow pulse goes out along it from the middle.
vec3 blood(vec2 P,float e,vec2 bend){vec3 c=vec3(0.);for(int i=0;i<3;i++){float D=float[3](6.,170.,520.)[i],z=(uEye.y+D)/uEye.y,S=float[3](1.,2.3,4.6)[i],fi=float(i);vec2 p=uEye.xz+(P+bend-uEye.xz)*z;float T0=since(p)-D/300.,k=uWeb.z>0.?smoothstep(.7,3.,T0):0.;if(k<=0.)continue;
  float px=max(fwidth(p.x),fwidth(p.y)),far=float[3](1.,.30,.12)[i];vec2 hub=uWeb.xy+float[3](0.,150.,-330.)[i]*vec2(1.,-.7),to,way;float d=strand((p-hub)/S,fi+1.,to,way)*S,r=length(p-hub);
  vec2 L=uHero.xy+vec2(sin(uT*.17+fi),cos(uT*.13+fi*2.))*150.*z;float sq=abs(dot(way,normalize(p-L+.01))),gl=pow(1.-sq,3.),sure=.10+.90*smoothstep(.22,.74,vn(p*.009/S+vec2(uT*.05,-uT*.04)));
  float w=max(.62*S,px*.9),core=w*w/(d*d+w*w);core*=core*min(1.,.62*S/px+.3);float glow=exp(-d/(5.5*S)),pu=pow(.5+.5*sin(r*.020/S-uT*1.15+fi),5.),heat=clamp(.25+.55*gl+.75*pu,0.,1.3);
  vec3 dark=vec3(.070,.0022,.0060),lit=vec3(.36,.020,.032);c+=(mix(dark,lit,heat*.8)*core*(.35+.9*heat)*1.15+vec3(.030,.0006,.0020)*glow*(.12+.95*pu)+vec3(.7,.22,.18)*core*e*.35)*sure*k*far;}
 return c;}
void main(){vec4 m=texture(uStill,vQ),l=texture(uLens,vQ);vec2 g=l.xy;float bend=length(g),far=length(vP-uHero.xy),near=exp(-far*far/3400.);
 float hole=smoothstep(-3.,-15.,m.x);vec2 e=min(vQ,1.-vQ);float edge=smoothstep(0.,.13,min(e.x,e.y));
 vec4 fl=texture(uFlow,vQ);vec3 c=vec3(.0004,.0004,.0006);
 vec3 n=normalize(vec3(-g.x,1.6,-g.y));float key=max(0.,dot(n,normalize(vec3(-.55,.5,-.55))));
 float back=exp(-far*far/90000.);
 // The glow a blow leaves behind, soft and blue, until the current has carried it off.
 c+=vec3(.0035,.0036,.0046)*fl.z*fl.z/(1.+fl.z*fl.z)*.7*back;
 c+=vec3(.0006,.0042,.0055)*near;
 if(uWeb.z>0.)c+=blood(vP,fl.z,fl.xy*.10-g*9./(1.+.5*bend))*uWeb.w*(.25+.75*back)*(1.-hole);
 // The softer pictures: what nothing stands on steps back, and bright threads give up some of their light.
 c*=1.-uRest.x*.35*(1.-near)-uRest.y*.15;
 // The ridge: a wall of clear glass. Its flanks throw the light aside, and the one colour that hurts burns in its edge.
 float up=smoothstep(7.,20.,m.x),r=clamp(m.z,0.,1.),face=max(0.,dot(n,normalize(vec3(-uBack.x,.55,-uBack.z)))),turn=1.-n.y;
 float flank=up*smoothstep(.02,.22,turn);c*=1.+1.6*flank;c+=(vec3(.040,.042,.052)*(.25+face*face)+vec3(.20,.24,.38)*pow(key,5.))*flank+uRose*.16*up*up*up;
 c=mix(c,c*.5+uRose*(.10+.45*r),smoothstep(.04,.5,r)*.9);c+=uRose*.95*smoothstep(.34,.80,r)+vec3(1.,.80,.84)*smoothstep(.52,1.,r)*.7;
 // One great light where it stands, when a form breaks out of another. Its legs stand in the way of it and throw long shadows; before that it only gets out between them.
 if(uBurst.w+uLeak>0.){vec2 q=vP-uBurst.xy;float d=length(q),S=1.;for(int i=0;i<4;i++)for(int j=0;j<2;j++){vec2 F=(j==0?uFeet[i].xy:uFeet[i].zw)-uBurst.xy;float L=max(length(F),1.),along=dot(q,F)/L,off=abs(q.x*F.y-q.y*F.x)/L,w=1.2+3.4*max(along,0.)/L;S*=1.-.86*smoothstep(w*1.35,w*.6,off)*smoothstep(L*.35,L*.7,along);}
  float in1=smoothstep(uBurst.z,uBurst.z*.72,d),lip=exp(-pow((d-uBurst.z*.9)/16.,2.)),web=smoothstep(.0,.05,dot(c,vec3(.33)));vec3 cold=mix(vec3(.62,.52,.86),vec3(1.,.93,.90),exp(-d*d/16000.)),hot=mix(vec3(1.,.13,.07),vec3(1.,.84,.70),exp(-d*d/14000.)*smoothstep(.16,.5,uBurst.w)),tint=mix(cold,hot,uEmber);
  c+=tint*uBurst.w*(in1*(mix(.16,.50,uEmber)+.35*web+mix(1.1,.5,uEmber)*exp(-d*d/mix(16000.,9000.,uEmber)))*S+.8*lip)+uRose*.25*uBurst.w*exp(-max(0.,d-uBurst.z)/40.)*(1.-in1);
  if(uLeak>0.){vec2 e1=q/max(d,1.);float gap=vn(e1*2.3+vec2(uT*.35,7.))*.65+vn(e1*6.1-vec2(3.,uT*.8))*.35,ray=smoothstep(.74-.34*uLeak,.86-.24*uLeak,gap);c+=mix(vec3(.95,.05,.03),vec3(1.,.80,.62),exp(-d/34.))*uLeak*S*(ray*exp(-d/105.)*1.5+.5*exp(-d*d/500.));}}
 c*=1.-.97*hole*(1.-.75*min(1.,uBurst.w));c*=1.-.72*uHush*(1.-.6*near);
 // The strands of its web. They tremble before they tear.
 for(int i=0;i<4;i++){vec4 A=uStrand[i],Q=uTaut[i];if(Q.x<=0.)continue;vec2 D=A.zw-A.xy;float L=max(length(D),1.);D/=L;vec2 q=vP-A.xy;float u=dot(q,D),s=q.x*D.y-q.y*D.x,in1=smoothstep(0.,12.,u)*smoothstep(L,L-12.,u),b=Q.z*sin(u*.11-uT*46.)*sin(3.14159*clamp(u/L,0.,1.)),d=abs(s-b*(1.-Q.y)),w=max(.7,fwidth(s)*.8);
  c+=in1*Q.x*(mix(vec3(.88,.80,.76)*.75,vec3(1.,.86,.88),Q.y)*w/(d*d/w+w)+uRose*(.05*exp(-d/7.)*(1.-Q.y)+Q.y*(1.1*smoothstep(10.,4.,d)+.5*exp(-d/10.)))+vec3(1.,.8,.84)*Q.y*smoothstep(5.,1.,d));}
 if(uLane.z>0.)c=c*(1.-.90*uLane.z)+harp(vP);
 o=vec4(c*edge,1.);}
