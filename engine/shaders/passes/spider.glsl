#include "../common/noise.glsl"
// Sketch of the boss that ends the level seen from above, worked out per pixel. Too heavy for the game: there it becomes carved meshes. It also fills its arena with crimson air.
in vec2 uv;out vec4 o;uniform mat4 uPV;uniform vec3 uRight,uUp,uBack,uEye,uRose;uniform vec4 uView,uAt;uniform vec3 uLeg[32];uniform float uHot[8],uT,uLens,uAsp,uGrid,uNear,uGhost,uHell,uSpin,uGape,uForm;uniform vec2 uHero,uTurn;
const float BIG=1e4;vec3 loc;/* where on the body a point is, so that cracks go with it */
void U(inout vec2 a,float d,float m){if(d<a.x)a=vec2(d,m);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float k=length(p/r),j=length(p/(r*r));return k*(k-1.)/max(j,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s,out float h){vec3 d=b-a;h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
/** A limb wound of thick cords, in plates that lie over each other towards the foot. */
float limb(vec3 p,vec3 a,vec3 b,float r,float s,float n,out float h){vec3 d=b-a;float L=length(d);d/=L;vec3 q=p-a;float t=dot(q,d);h=clamp(t/L,0.,1.);q-=d*h*L;vec3 x=normalize(cross(d,vec3(.2,.31,.93))),y=cross(x,d);float w=atan(dot(q,x),dot(q,y)),R=mix(r,s,h),f=fract(h*n);R*=1.+.13*sin(w*4.+h*L*.16)+.07*sin(w*7.-h*L*.31)+.26*f*f-.08;return (length(q)-R)*.72;}
float tusk(vec3 p,vec3 a,vec3 b,vec3 c,float r){float h,g=BIG;b=b*2.-(a+c)*.5;vec3 q=a;for(int i=1;i<5;i++){float t=float(i)*.25;vec3 n=mix(mix(a,b,t),mix(b,c,t),t);g=min(g,cap(p,q,n,r*(1.04-t+.25)*.8,r*(1.04-t)*.8,h));q=n;}return g;}
/** materials: 1 black flesh, 2 bone, 3 what hurts, 4 the light inside it, 5 iron ring, 6 the eye, 7 the roots round the field */
vec2 legs(vec3 p){vec2 a=vec2(BIG,0);for(int i=0;i<8;i++){vec3 h=uLeg[i*4],k=uLeg[i*4+1],n=uLeg[i*4+2],f=uLeg[i*4+3];vec3 c=(h+f)*.5;float r=max(length(h-f),length(k-c)*2.)*.5+22.;if(length(p-c)-r>max(a.x,8.)){a.x=min(a.x,length(p-c)-r+8.);continue;}float t,u;
 float q=limb(p,h,k,9.5,6.6,3.,t),g=limb(p,k,n,7.4,4.6,3.,u);q=smin(q,g,5.);q=smin(q,length(p-k)-7.4,5.);
 vec3 up=normalize(normalize(k-h)+normalize(k-n)),d2=normalize(n-k),o2=normalize(up-d2*dot(up,d2));float v;q=min(q,cap(p,mix(k,n,.36)+o2*3.,mix(k,n,.5)+o2*17.,3.2,.2,v));q=min(q,cap(p,mix(k,n,.68)+o2*2.,mix(k,n,.82)+o2*13.,2.6,.2,v));q=min(q,cap(p,mix(h,k,.62)+o2*4.,mix(h,k,.78)+o2*17.,3.4,.2,v));
 if(q<a.x)loc=vec3(float(i)*31.+(p-c)*.0)+vec3(length(p-h),length(p-k),length(p-n));U(a,q,1.);
 U(a,tusk(p,k-up*3.,k+up*10.-d2*3.,k+up*23.+d2*9.,5.2),2.);
 vec3 m=mix(n,f,.45)+o2*5.;float b=min(cap(p,n-(m-n)*.15,m,5.,4.,t),cap(p,m,f,4.,.2,u));U(a,b,uHot[i]>.5?3.:2.);
 }return a;}
vec3 fold(vec3 p){p-=uAt.xyz;return vec3(p.x*uTurn.y-p.z*uTurn.x,p.y,p.x*uTurn.x+p.z*uTurn.y);}
vec2 body(vec3 w){vec3 p=fold(w);vec2 a=vec2(BIG,0);float B=length(p-vec3(0,14,-22))-112.;if(B>12.)return vec2(B,0);vec3 S=vec3(abs(p.x),p.yz);float t;
 // The mass: a chest of knots, a neck, and behind it the great sack under plates.
 float m=ell(p,vec3(25,17,29));m=smin(m,ell(S-vec3(15,4,13),vec3(13,11,12)),9.);m=smin(m,ell(S-vec3(17,4,-10),vec3(13,11,13)),9.);m=smin(m,ell(p-vec3(0,7,27),vec3(16,12,17)),8.);
 vec3 q=p-vec3(0,14,-62);float z=(q.z+44.)/88.,f=fract(z*5.),l=1.+.13*f*f;float s=ell(q,vec3(37,30,45)*l)*.8;s-=2.2*sin(q.x*.21+sin(q.z*.13)*2.)*sin(q.y*.19+q.z*.08);m=smin(m,s,12.);
 m-=.9*sin(p.x*.5+p.z*.24)*sin(p.z*.42-p.y*.3);
 // It is split along its back, and one sees what burns in it.
 float gap=max(abs(p.x+2.4*sin(p.z*.17)+1.3*sin(p.z*.41))-(1.5+3.4*uGape)*smoothstep(-108.,-66.,p.z)*smoothstep(-12.,-38.,p.z),-(p.y-18.));U(a,max(m,-gap)*.8,1.);U(a,max(m+4.5,gap-2.),4.);
 for(int i=0;i<5;i++){float g=float(i),y=36.-g*g*1.7,X=9.+5.*sin(g*1.3+.6);vec3 b=vec3(X+3.,y+3.,-38.-g*14.);U(a,tusk(S,b,b+vec3(6.,13.,-5.),b+vec3(5.,23.-g*1.6,-19.),4.4-.3*g),i==1||i==3?2.:1.);}
 // Its face: a well in the skull with a fire in it, held by a broken crown.
 vec3 E=vec3(0,17.,33.),ax=vec3(0,.80,.60),uu=vec3(0,.60,-.80);vec3 e=p-E,k=vec3(abs(e.x),dot(e,uu),dot(e,ax));float hole=length(vec3(k.x*.86,k.y*1.12,k.z-6.))-13.;a.x=max(a.x,-hole*.85);U(a,length(e)-9.6,6.);
 // Two brows that meet low over it, two cheeks that run down to the fangs, and three broad horns: one shape, a face cut like an arrow.
 float br=cap(k,vec3(0.,9.5,8.5),vec3(20.,22.,-1.),4.8,2.4,t);br=min(br,cap(k,vec3(13.5,7.,4.),vec3(20.,22.,-1.),3.4,2.6,t));float ch=cap(k,vec3(14.,6.,4.),vec3(9.5,-11.,6.),3.6,3.6,t);ch=smin(ch,cap(k,vec3(9.5,-11.,6.),vec3(2.4,-24.,2.),3.6,1.2,t),3.);br=smin(br,ch,2.5);float cl=abs(k.x-1.2*sin(k.y*.6))-.7;br=max(br,-max(cl,-(k.y-4.)));U(a,br*.85,2.);
 vec3 hq=vec3(k.x,k.y,k.z*2.1);U(a,tusk(hq,vec3(0,12,10),vec3(0,31,16),vec3(0,58,10),7.2)*.5,2.);hq=vec3(k.x,k.y,k.z*1.7);U(a,tusk(hq,vec3(15,18,0),vec3(33,32,8),vec3(27,61,16),6.4)*.6,2.);U(a,tusk(k,vec3(18,9,0),vec3(33,8,1),vec3(41,22,8),4.),2.);
 U(a,tusk(S,vec3(13,6,40),vec3(24,2,56),vec3(12,-8,74),5.4),1.);U(a,tusk(S,vec3(5,4,44),vec3(8,-6,55),vec3(3,-20,58),3.2),2.);
 loc=a.y==1.?p:loc;
 // The rings it turns time with: heavy iron, broken, lit from inside.
 // The ring it turns time with stands behind its crown: heavy iron, broken in three places, lit from inside.
 {vec3 r=p-vec3(0,40.,-26.);r.yz=rot(1.02)*r.yz;float R=57.,an2=atan(r.z,r.x)+uSpin,br=abs(fract(an2/(2.*PI)*3.+.5)-.5)-.05;vec2 c=vec2(length(r.xz)-R,r.y);float n=3.4+2.6*step(.72,fract(an2/(2.*PI)*24.)),d=max(max(abs(c.x-n*.4)-n,abs(c.y)-2.2),-br*R);U(a,d*.8,5.);U(a,max(max(abs(c.x+3.4)-.9,abs(c.y)-1.),-br*R-1.)*.8,4.);}
 return a;}
vec2 map(vec3 p){vec2 b=legs(p);vec3 k=loc;vec2 a=body(p);if(b.x<a.x){a=b;loc=k;}return a;}
vec3 nor(vec3 p,float w){vec2 e=vec2(w,-w);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
/** Cracks: near 1 on the borders between cells. */ float crack(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+vec3(h31(i+g),h31(i+g+17.3),h31(i+g+41.7))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return 1.-smoothstep(.015,.11,sqrt(b)-sqrt(a));}
void main(){vec2 g=vec2(uGrid*uAsp,uGrid),s=(floor(uv*g)+.5)/g*2.-1.;vec3 d=normalize(-uBack+uRight*s.x*uLens*uAsp+uUp*s.y*uLens),e=uEye;
 float t=max(0.,(e.y-uAt.w)/-d.y),end=(e.y+3.)/-d.y;vec2 h=vec2(0);bool hit=false;for(int i=0;i<130;i++){h=map(e+d*t);if(h.x<.14+t*.0005){hit=true;break;}t+=h.x*.9;if(t>end)break;}
 vec3 p=e+d*t,body0=uAt.xyz;if(uNear>0.&&(!hit||-dot(p-e,uBack)>uNear-6.))discard;vec3 blood=vec3(.60,.010,.035),crim=vec3(.95,.022,.045);
 // The air: crimson, thick behind it and low, thin where he fights.
 vec3 q=e+d*(e.y/-d.y),mid=e+d*((e.y-30.)/-d.y);vec2 away=mid.xz-uAt.xz;float n1=fbm(mid.xz*.014+vec2(uT*.06,-uT*.04)),n2=fbm(mid.xz*.03+vec2(-uT*.1,uT*.07)+n1*2.),round=exp(-dot(away,away)/9500.);float air=uHell*uForm*round*(.2+1.8*n1*n2);vec3 hz=blood*air*.34;float ha=clamp(air*.4,0.,.7);
 vec4 pe=uPV*vec4(uAt.xyz+vec3(uTurn.x*34.+0.,18.,uTurn.y*34.),1);vec2 es=pe.xy/pe.w-s;es.x*=uAsp;
 if(!hit){if(uGhost>0.)discard;vec3 l=normalize(vec3(-.2,.95,-.2));float sh=1.,u=4.;for(int i=0;i<16;i++){float k=map(q+l*u).x;sh=min(sh,.5+.5*k/(u*.2));if(sh<0.)break;u+=clamp(k,5.,20.);if(u>150.)break;}sh=smoothstep(0.,1.,sh);
  gl_FragDepth=0.;float a=1.-(1.-ha)*(1.-(1.-sh)*.8);vec3 c=hz*(.25+.75*sh);c+=uRose*uHell*uForm*(exp(-abs(es.y)*170.)*exp(-abs(es.x)*7.)*.55+exp(-abs(es.x)*170.)*exp(-abs(es.y)*10.)*.4);o=vec4(c,a);return;}
 vec4 c4=uPV*vec4(p,1);gl_FragDepth=clamp(c4.z/c4.w*.5+.5,0.,1.);vec3 n=nor(p,.16);vec3 L0=loc;map(p);L0=loc;vec3 wide=nor(p,2.);float edge=smoothstep(.16,.55,length(n-wide)),m=h.y;vec3 v=-d;
 float ao=0.;for(int i=1;i<5;i++){float f=float(i)*3.4;ao+=(f-map(p+n*f).x)/f*.42/float(i);}ao=clamp(1.-ao,0.,1.);
 vec3 K=normalize(vec3(-.5,.8,-.1)),R=normalize(vec3(.35,.35,-.9));float key=max(0.,dot(n,K)),rim=pow(1.-max(0.,dot(n,v)),2.2),bk=max(0.,dot(n,R)),sp=pow(max(0.,dot(reflect(-K,n),v)),14.);
 // It is a pattern in the waves first and a body second: where they don't add up to enough, it is only points of light.
 if(uGhost<=0.){vec3 z=p-uAt.xyz;float a=length(z.xz-vec2(70.,-40.)),b=length(z.xz+vec2(70.,40.)),wv=.5+.25*sin(a*.19-uT*7.)+.25*sin(b*.17+uT*5.5)+.12*sin(p.y*.3+uT*3.);float have=uForm*1.35-.20-.85*smoothstep(62.,150.,-fold(p).z+.35*abs(fold(p).x))*(1.2-uForm*.55);if(wv>have){vec2 px=floor(uv*g);if(mod(px.x,3.)>.5||mod(px.y,3.)>.5)discard;float k=smoothstep(have+.75,have,wv);o=vec4((vec3(.80,.74,.82)*(.18+.6*key)+crim*(.5*rim+.7*step(wv,have+.10)))*k*(m==6.||m==4.?1.8:1.),1.);if(k<.05||uForm<.03)discard;return;}}
 vec3 him=vec3(uHero.x,24.,uHero.y)-p;float near=max(0.,dot(n,normalize(him)))*exp(-dot(him,him)/4200.),gr=vn3(L0*.35)*.6+vn3(L0*.9)*.4,low=smoothstep(26.,-4.,p.y);vec3 c;
 if(uGhost>0.){float k=(.10+1.1*rim+.5*edge)*uGhost;o=vec4(crim*k*.55,clamp(k*.35,0.,.6));return;}
 if(m==1.||m==7.){float cr=crack(L0*vec3(.062,.062,.045)+.15*vn3(L0*.2)),pu=.55+.45*sin(uT*2.6-length(L0)*.06);
  c=vec3(.004,.002,.004)+vec3(.20,.15,.22)*(floor(pow(key,2.2)*5.+gr*1.2-.5)/5.)*.17+vec3(.8,.55,.65)*sp*.20*gr;c=max(c,vec3(.003));c+=crim*(rim*(.10+bk)*.55+edge*key*.10)+vec3(.55,.45,.55)*edge*pow(key,2.)*.16;c*=.12+.88*ao;
  float lit=cr*smoothstep(.56,.72,vn3(L0*.040+3.));c*=1.-.8*cr;c+=(crim*.95+vec3(.45,.10,.16)*lit*lit*step(.93,cr))*lit*pu*(.4+.6*ao);if(m==7.)c=c*.45;}
 else if(m==2.){float l=clamp(key*.85+.16*dot(n,v)+.12*edge,0.,1.);l=floor(l*6.+gr*1.1-.3)/6.;float cr=crack(p*0.+fold(p)*.16+2.);c=mix(vec3(.030,.008,.020),vec3(.74,.60,.62),clamp(l*l*1.05,0.,1.));c*=mix(.42,1.,smoothstep(-.1,.7,dot(n,normalize(vec3(-.4,.6,.3)))));c*=1.-.6*cr*step(.45,gr);c+=crim*(rim*(.2+bk)*.45+max(0.,-n.y)*.10);c*=.22+.78*ao;}
 else if(m==5.){c=vec3(.007,.004,.007)+vec3(.30,.18,.26)*floor(key*4.+gr)/4.*.12+crim*rim*.22+vec3(.6,.5,.6)*edge*key*.35;c*=.3+.7*ao;}
 else if(m==4.){float f=vn3(p*.09+vec3(0,uT*2.,0));c=mix(crim*.9,vec3(1.,.34,.36)*1.2,smoothstep(.45,.75,f));}
 else if(m==6.){vec3 k=fold(p)-vec3(0,17.,33.);vec3 w=normalize(k),ax=normalize(vec3(0,.8,.6));vec2 r=vec2(w.x,dot(w,vec3(0,.6,-.8)));float y=length(r),sl=abs(r.x)/(.05+.15*sqrt(max(0.,1.-r.y*r.y*1.3)));float fb=vn(vec2(atan(r.y,r.x)*9.,y*5.-uT*1.4));c=crim*(.25+1.5*fb*fb)*smoothstep(1.02,.55,y);c+=vec3(1.,.30,.16)*.8*smoothstep(1.9,1.,sl)*smoothstep(.9,.5,abs(r.y));c=mix(c,vec3(1.,.90,.80)*1.9,smoothstep(1.05,.7,sl)*smoothstep(.86,.7,abs(r.y)));}
 else c=uRose*1.9+vec3(1.,.8,.85)*pow(max(0.,dot(n,v)),2.)*1.2;
 if(m<3.)c+=vec3(.04,.5,.6)*near*(m==2.?.30:.10);
 if(m!=3.&&m!=6.&&m!=4.){float far=clamp(ha*(.35+.65*low)*smoothstep(-20.,-190.,p.z)+low*.18*uHell,0.,.8);c=mix(c,hz*1.1,far);}
 c+=uRose*uHell*uForm*(exp(-abs(es.y)*170.)*exp(-abs(es.x)*7.)*.55+exp(-abs(es.x)*170.)*exp(-abs(es.y)*10.)*.4);o=vec4(c,1.);}
