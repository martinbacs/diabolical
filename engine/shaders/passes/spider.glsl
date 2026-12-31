#include "../common/noise.glsl"
// Sketches of the boss that ends the level seen from above, worked out per pixel. KIND 0: the machine on eight legs. 1: the well with its legs round the field. 2: the one built of shards.
in vec2 uv;out vec4 o;uniform mat4 uPV;uniform vec3 uRight,uUp,uBack,uEye,uRose;uniform vec4 uView,uAt;uniform vec3 uLeg[32];uniform float uHot[8],uT,uLens,uAsp,uGrid,uNear,uOpen,uGhost;uniform vec2 uHero;
const float BIG=1e4;vec3 bc;float ghostly;
float cap(vec3 p,vec3 a,vec3 b,float r,float s,out float h){vec3 d=b-a;h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float disc(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float ring(vec3 p,float r,float w,float h){vec2 d=vec2(abs(length(p.xz)-r)-w,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
void U(inout vec2 a,float d,float m){if(d<a.x)a=vec2(d,m);}
float ell(vec3 p,vec3 r){float k=length(p/r),j=length(p/(r*r));return k*(k-1.)/max(j,1e-4);}
/** materials: 1 black iron, 2 bone, 3 what hurts, 4 cold light inside it, 5 black glass */
// A crystal between two points: four flat sides that meet in an edge.
float gem(vec3 p,vec3 a,vec3 b,float r,float mid){vec3 d=b-a;float L=length(d);d/=L;vec3 q=p-a;float t=dot(q,d);vec3 s=normalize(cross(d,vec3(.31,.2,.93))),u=cross(s,d);float w=abs(dot(q,s))*.86+abs(dot(q,u))*.62,k=t<mid*L?t/(mid*L):(L-t)/((1.-mid)*L);float side=min(r/(mid*L),r/((1.-mid)*L));return (w-r*k)/sqrt(1.+r*r/(L*L*.06));}
// Thorns along the outer side of a bone of the leg, all leaning towards its foot.
float thorns(vec3 p,vec3 a,vec3 b,float t,float n,float len,float r){vec3 d=b-a,x=normalize(d),u=normalize(vec3(0,1,0)+vec3(d.x,0,d.z)*.004-x*x.y);float h,c=clamp(floor(t*n),0.,n-1.);vec3 q=a+d*((c+.35)/n);return cap(p,q,q+(u+x*.75)*len*(.65+.35*sin(c*2.3+1.)),r,.12,h);}
vec2 legs(vec3 p){vec2 a=vec2(BIG,0);for(int i=0;i<8;i++){vec3 h=uLeg[i*4],k=uLeg[i*4+1],n=uLeg[i*4+2],f=uLeg[i*4+3];float t;
#if KIND==2
 vec3 c=(h+f)*.5;float r=max(length(h-f),length(k-c)*2.)*.5+14.;if(length(p-c)-r>max(a.x,6.)*1.5)continue;
 U(a,gem(p,mix(h,k,.06),mix(h,k,.90),4.8,.62),5.);U(a,gem(p,mix(k,n,-.12),mix(k,n,.93),5.6,.24),5.);U(a,gem(p,mix(n,f,.08),f,4.2,.2),uHot[i]>.5?3.:2.);
#else
 float S=KIND==1?1.75:1.;vec3 c=(h+f)*.5;float r=max(length(h-f),length(k-c)*2.)*.5+10.*S;if(length(p-c)-r>max(a.x,6.))continue;
 float q=cap(p,h,k,3.1*S,1.7*S,t);q=min(q,thorns(p,h,k,t,4.,8.5*S,1.5*S));U(a,q*.9,1.);
 q=cap(p,k,n,2.1*S,1.7*S,t);q=min(q,thorns(p,k,n,t,3.,8.*S,1.4*S));U(a,q*.9,1.);{vec3 u=normalize(normalize(k-h)+normalize(k-n));U(a,cap(p,k-u*S,k+u*13.*S,2.9*S,.15,t),2.);}
 q=cap(p,n,f,2.5*S,.25*S,t);U(a,q,uHot[i]>.5&&t>.1?3.:2.);U(a,length(p-n)-2.7*S,1.);
#endif
 }return a;}
#if KIND==0
vec2 body(vec3 p){vec2 a=vec2(BIG,0);if(length(p-vec3(0,0,-34))>104.)return vec2(length(p-vec3(0,0,-34))-98.,0);float s=abs(p.x),an=atan(p.z,p.x);
 // The front half: a stepped temple of three plates on pins, and its hanging heart below.
 float cut=.7*smoothstep(.62,.9,abs(sin(an*12.)));U(a,disc(p-vec3(0,-3,0),25.-cut*1.6,2.1)*.9,1.);U(a,disc(p-vec3(0,5,0),19.5-cut,1.7)*.9,1.);U(a,disc(p-vec3(0,12,0),13.5,1.6)*.9,1.);U(a,disc(p-vec3(0,3,0),9.,10.),4.);
 float g=floor(an/(PI/7.)+.5)*PI/7.;vec3 pin=p-vec3(cos(g)*16.5,1.,sin(g)*16.5);U(a,disc(pin,1.2,4.),2.);pin=p-vec3(cos(g)*11.,8.5,sin(g)*11.);U(a,disc(pin,1.,3.),2.);
 // The mask: one long narrow plate of bone, laid over the front, with its eight slits.
 vec3 m=p-vec3(0,15.5,9);m.yz=rot(uAt.w>0.?.42:.42)*m.yz;float ms=abs(m.x);float w=13.6-.40*max(0.,m.z+2.)-.62*max(0.,-m.z-9.);float pl=max(max(ms-w,abs(m.y+.20*ms)-2.),abs(m.z-3.)-26.);float row=floor(clamp((m.z+11.)/6.5,0.,3.)+.5),sl=max(abs(m.z+11.-row*6.5+.5*(ms-5.))-1.35,abs(ms-5.7+row*.75)-(3.6-row*.45));pl=max(pl,-max(sl,-m.y-.6))*.7;U(a,pl,2.);
 int id=int(row)+(p.x<0.?4:0);U(a,max(max(sl+.1,abs(m.y+.20*ms)-1.0),0.)+.02,uHot[id]>.5?3.:6.);
 float t;U(a,cap(vec3(s,p.yz),vec3(5.,-2.,24.),vec3(8.5,-7.,35.),2.6,1.8,t),1.);U(a,cap(vec3(s,p.yz),vec3(8.5,-7.,35.),vec3(3.2,-22.,41.),1.9,.2,t),2.);
 // The back half: the cold machine laid on its side. Seven plates on rods, each its own width, with light between them.
 vec3 q=p-vec3(0,5.,-24.);q.yz=rot(.26)*q.yz;float z=-q.z;U(a,max(length(q.xy)-4.5-1.5*sin(z*.6),abs(z-32.)-34.),4.);float i=clamp(floor(z/10.5+.5),0.,6.),R=i<.5?11.:i<1.5?21.:i<2.5?28.:i<3.5?30.:i<4.5?26.:i<5.5?18.:9.;float aa=atan(q.y,q.x),R2=R;vec3 dq=vec3(q.x,z-i*10.5+(R-length(q.xy))*.22,q.y);U(a,ring(dq,R2-1.7,1.9,1.1)*.9,1.);float gg=floor(aa/(PI/7.)+.5)*PI/7.;vec3 sp=vec3(cos(gg),sin(gg),0.);U(a,cap(vec3(q.xy,z-i*10.5),sp*(R-1.),sp*(R+7.)+vec3(0,0,6.),1.5,.12,t),2.);float rg=floor(aa/(PI/3.)+.5)*PI/3.;for(int k=0;k<2;k++){float rr=k==0?9.:18.;vec2 rc=vec2(cos(rg),sin(rg))*rr;U(a,max(length(q.xy-rc)-1.1,abs(z-(k==0?31.:31.))-(k==0?32.:20.)),1.);}
 U(a,cap(q,vec3(0,0,-62.),vec3(0,-3.,-88.),5.,.3,t),2.);return a;}
#elif KIND==1
vec2 body(vec3 p){vec2 a=vec2(BIG,0);if(p.y>16.)return vec2(p.y-12.,0);float l=length(p.xz),an=atan(p.z,p.x);
 // Looking down into it: rings that hang under each other, each smaller, turning against each other, and at the bottom what has been counting.
 for(int i=0;i<6;i++){float f=float(i),r=74.-f*11.,y=-6.-f*17.,b=an+uT*(mod(f,2.)<.5?.12:-.17)*(1.+f*.3);float cut=smoothstep(.78,.9,abs(sin(b*(12.-f))));vec3 q=p-vec3(0,y,(y+6.)*.55*-1.*-1.);U(a,ring(q,r,3.6-cut*1.6,2.2)*.85,i==0||i==3?2.:1.);float n=14.-f,g=floor(b/(2.*PI/n)+.5)*2.*PI/n-(b-an);U(a,disc(q-vec3(cos(g)*(r-4.5),-7.5,sin(g)*(r-4.5)),.8,7.5),4.);}
 vec3 e=p-vec3(0,-104,-54);U(a,length(e)-23.,7.);U(a,max(l-170.,abs(p.y+146.)-2.),6.);return a;}
#else
vec2 body(vec3 p){vec2 a=vec2(BIG,0);float s0=length(p-vec3(0,8,-26))-88.;if(s0>10.)return vec2(s0,0);
 // Two great stones, sliced, the slices kept apart by nothing. In the gaps one sees what it thinks with.
 float pul=.5+.5*sin(uT*1.6);{vec3 h=vec3(0,-22,14),t=vec3(0,46,-2);vec3 d=normalize(t-h);float z=dot(p-h,d),G=17.,i=floor(z/G),c=abs(z-(i+.5)*G)-(G*.5-2.4-1.1*pul);vec3 off=vec3(sin(i*2.4+uT*.7)*1.8,0,cos(i*3.1+uT*.6)*1.4);U(a,max(gem(p-off,h,t,21.,.5),c)*.8,5.);U(a,gem(p,mix(h,t,.12),mix(h,t,.88),13.5,.5),3.);}
 {vec3 h=vec3(0,6,-18),t=vec3(0,30,-104);vec3 d=normalize(t-h);float z=dot(p-h,d),G=14.5,i=floor(z/G),c=abs(z-(i+.5)*G)-(G*.5-2.-1.*pul);vec3 off=vec3(sin(i*1.9+uT*.5)*2.4,cos(i*2.6+uT*.4)*2.,0);U(a,max(gem(p-off,h,t,33.,.42),c)*.8,5.);U(a,gem(p,mix(h,t,.1),mix(h,t,.9),21.,.42),4.);}
 return a;}
#endif
vec2 map(vec3 p){vec2 a=body(p-uAt.xyz),b=legs(p);return a.x<b.x?a:b;}
vec3 nor(vec3 p,float w){vec2 e=vec2(w,-w);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
void main(){vec2 g=vec2(uGrid*uAsp,uGrid),s=(floor(uv*g)+.5)/g*2.-1.;s=s;vec3 d=normalize(-uBack+uRight*s.x*uLens*uAsp+uUp*s.y*uLens),e=uEye;
 float t=max(0.,(e.y-uAt.w)/-d.y),end=(e.y-(KIND==1?-145.:-3.))/-d.y;vec2 h=vec2(0);bool hit=false;for(int i=0;i<150;i++){h=map(e+d*t);if(h.x<.10+t*.0004){hit=true;break;}t+=h.x*.88;if(t>end)break;}
 vec3 p=e+d*t;
 if(uNear>0.&&(!hit||-dot(p-e,uBack)>uNear-6.))discard;
 if(!hit){// Its shadow on the cloth.
  vec3 q=e+d*(e.y/-d.y),l=normalize(vec3(-.35,.9,-.25));float sh=1.,u=4.;for(int i=0;i<22;i++){float k=map(q+l*u).x;sh=min(sh,.5+.5*k/(u*.16));if(sh<0.)break;u+=clamp(k,3.,16.);if(u>150.)break;}sh=smoothstep(0.,1.,sh);
#if KIND==1
  if(length(q.xz-uAt.xz)<80.)discard;
#endif
  if(uGhost>0.)discard;gl_FragDepth=0.;o=vec4(0,0,0,(1.-sh)*.82);return;}
 vec4 c4=uPV*vec4(p,1);gl_FragDepth=clamp(c4.z/c4.w*.5+.5,0.,1.);
#if KIND==1
 if(p.y<0.){vec3 q=e+d*(e.y/-d.y);if(length(q.xz-uAt.xz)>78.)discard;gl_FragDepth=0.;}
#endif
 vec3 n=nor(p,.12),v=-d;vec3 wide=nor(p,1.5);float edge=smoothstep(.10,.42,length(n-wide))*step(-.2,map(p-wide*1.2).x+1.4);float ao=1.;{float a=0.;for(int i=1;i<5;i++){float f=float(i)*2.6;a+=(f-map(p+n*f).x)/f*.42/float(i);}ao=clamp(1.-a,0.,1.);}
 vec3 L=normalize(vec3(-.62,.62,-.35)),F=normalize(vec3(.25,.55,.8));float m=h.y,sun=max(0.,dot(n,L)),fr=max(0.,dot(n,F)),rim=pow(1.-max(0.,dot(n,v)),3.),sp=pow(max(0.,dot(reflect(-L,n),v)),22.);
 vec3 him=vec3(uHero.x,24.,uHero.y)-p;float near=max(0.,dot(n,normalize(him)))*exp(-dot(him,him)/5200.);
 float gr=vn3(p*.22)*.65+vn3(p*.7)*.35,top=smoothstep(-.35,.8,dot(n,normalize(vec3(-.35,.85,-.2))));vec3 c;
 if(m==1.){c=vec3(.0035,.0035,.005)+vec3(.30,.32,.42)*(pow(sun,2.5)*.16*(.4+gr)+sp*.55)+vec3(.36,.39,.50)*edge*(.03+.34*top*top)+vec3(.20,.22,.30)*rim*.10;c*=.2+.8*ao;}
 else if(m==2.){float l=clamp(sun*1.05+fr*.20+edge*.25*top,0.,1.);l=floor(l*5.+gr*.9)/5.;c=mix(vec3(.030,.024,.030),vec3(.92,.86,.74),l*l*.9+.02)*(.25+.75*ao);}
 else if(m==5.){c=vec3(.004,.004,.006)+vec3(.50,.54,.70)*(pow(sun,5.)*.42+pow(fr,14.)*.10+sp*1.2)+vec3(.62,.66,.82)*edge*(.03+.34*top*top)+vec3(.20,.22,.30)*rim*.10+vec3(.006,.006,.009)*fr;c*=.3+.7*ao;}
 else if(m==4.){c=vec3(.62,.62,.72)*(KIND==0?2.:1.)*(.35+.65*smoothstep(.35,.7,vn3(p*.35+vec3(0,uT*1.2,0))))*(.4+.6*ao);}
 else if(m==6.)c=vec3(.004);
 else if(m==7.){vec3 q=n;float r=length(q.xz),a=atan(q.z,q.x);vec2 e2=normalize(vec2(uHero.x-uAt.x,uHero.y-uAt.z))*.34;vec2 w=q.xz-e2;float sl=abs(w.x)/(.10+.25*sqrt(max(0.,1.-w.y*w.y*2.2)));c=uRose*(1.5*smoothstep(1.1,.35,length(w))*(.5+.8*vn(vec2(a*9.,r*4.-uT*.4))))+vec3(1.,.75,.8)*smoothstep(.5,.3,length(w))*.9;c*=smoothstep(.32,.5,sl);}
 else c=uRose*(1.25+.6*max(0.,dot(n,v)))+vec3(.55,.42,.45)*pow(max(0.,dot(n,v)),4.);
 if(m!=3.&&m!=7.&&m!=4.)c+=vec3(.05,.55,.66)*near*(m==2.?.35:.12);
#if KIND==1
 if(p.y<-2.&&m!=7.){float dp=-p.y;c*=exp(-dp*.012);c+=uRose*max(0.,dot(n,normalize(uAt.xyz+vec3(0,-104,-54)-p)))*.30*exp(-distance(p,uAt.xyz+vec3(0,-104,-54))*.022);}
#endif
 float al=1.;if(uGhost>0.){vec2 cell=fract(gl_FragCoord.xy/ (720./uGrid*3.));al=step(.34,cell.x)*step(cell.x,.67)*step(.34,cell.y)*step(cell.y,.67);if(al<.5)discard;c=vec3(.62,.65,.76)*(.22+.75*sun+.9*edge)*uGhost;}
 o=vec4(c,1.);}
