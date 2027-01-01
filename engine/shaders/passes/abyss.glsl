// The sky over the giants: a black sun, a storm that turns around it, and a sea of cloud with no ground under it. d: which way we look, in the world.
// Four skies, and each is a shader of its own (STORM, THROAT, RIFT, UNSEEN), made only when its zone needs it: together they took Windows browsers over ten seconds to translate.
uniform mat3 uSkyCam;uniform vec4 uSkyLens;uniform vec3 uSun;/* How far the black sun has opened its eye, and how much it burns. */uniform vec2 uLook;
vec3 ahead(vec2 p){vec2 s=(p-uView.xy)/uView.zw;return normalize(uSkyCam*vec3(s*uSkyLens.xy,-1.));}
#if defined(RIFT)
#include "rift.glsl"
vec3 abyss(vec2 p){return rift(p);}
vec3 gloom(vec2 p){return riftAir(p);}
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){return riftLight(g0,al,g2,gloss,p);}
#elif defined(UNSEEN)
#include "unseen.glsl"
vec3 abyss(vec2 p){return unseen(p);}
vec3 gloom(vec2 p){return unseenAir(p);}
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){return unseenLight(g0,al,g2,gloss,p);}
#elif defined(SHAFT)
#include "shaft.glsl"
#elif defined(CHOSEN)
#include "chosen.glsl"
#elif defined(THROAT)
// Inside him there is no sun: only what glows at the bottom, a sick green nothing else in the game has.
const vec3 BILE=vec3(1.05,.27,.03);
float pit(vec2 p){return acos(clamp(-ahead(p).z,-1.,1.));}
vec3 below(vec2 p){float a=pit(p),t=uT;vec3 d=ahead(p);float g=atan(d.y,d.x),f=fbm(vec2(g*1.6+a*5.-t*.1,a*7.-t*.7)),beat=.8+.2*sin(t*1.9);return (BILE*(exp(-a*15.)*5.+exp(-a*5.)*.5*(.1+1.4*f))+vec3(1.,.72,.34)*exp(-a*30.)*5.)*beat+vec3(.028,.003,.014)*(.4+f);}
vec3 abyss(vec2 p){return below(p);}
vec3 gloom(vec2 p){return below(p)*.55;}
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){// lit from far below, in slow swallows that travel up past him
  vec3 n=vec3(g0.xy,sqrt(max(0.,1.-dot(g0.xy,g0.xy)))),l=vec3(0,0,-1)*uSkyCam;vec2 c=uView.xy+l.xy/max(.1,-l.z)/uSkyLens.xy*uView.zw;vec2 to=normalize(c-p+1e-3);float f=max(0.,dot(n.xy,to)),dep=max(0.,-g0.z),wave=pow(.5+.5*sin(dep*.022-uT*2.4),6.),ed=pow(1.-n.z,1.6),near=.35+.65*smoothstep(1.1,.15,pit(p));
  vec3 H=normalize(vec3(to,.35)+vec3(0,0,1));float wet=pow(max(0.,dot(n,H)),mix(14.,60.,gloss));vec3 fl=normalize(vec3(-.3,.6,.7));
  float pale=abs(g2.z*8.-4.)<.5?1.:smoothstep(.55,.8,al.g/max(al.r,.002))*smoothstep(.02,.1,al.r);vec3 meat=mix(vec3(3.1,.14,.4),vec3(.55,.46,.38),pale),skin=al/(al+.22)*.5;
  return (BILE*mix(1.,.3,pale)*(skin*f*.1+wet*gloss*gloss*(.04+.22*wave)+f*ed*(.16+.12*wave))*near+meat*(skin*(max(0.,dot(n,fl))*1.1+f*(.9+2.6*wave))+pow(max(0.,dot(n,normalize(fl+vec3(0,0,1)))),40.)*gloss*.22)*exp(-dep*.0035)*mix(1.,.1,smoothstep(-6.,45.,g0.z)))*g2.y*(.4+.6*g2.y)*(1.-step(.25,g2.x));}
#else
#include "gaze.glsl"
float sunAngle(vec2 p){return acos(clamp(dot(ahead(p),uSun),-1.,1.));}
vec3 abyss(vec2 p){
 vec3 d=ahead(p);float up=d.y,t=uT;
 vec3 sx=normalize(cross(vec3(0,1,0),uSun)),sy=cross(uSun,sx);vec2 q=vec2(dot(d,sx),dot(d,sy));float ang=acos(clamp(dot(d,uSun),-1.,1.)),g=atan(q.y,q.x),R=uSkyLens.w,x=ang-R;
 // Storm: rings of cloud dragged round the sun, slower further out. Only its edges catch light.
 float turn=t*.05/(.35+ang)+2.8*exp(-ang*1.5);vec2 h=vec2(cos(g+turn),sin(g+turn))*ang;float a=fbm(h*3.2+vec2(t*.01,0.)),b=fbm(h*7.5+a*2.6-vec2(0.,t*.015)),m=a*.6+b*.5;
 float near=exp(-max(x,0.)*3.4),edge=smoothstep(.42,.62,m)*smoothstep(.86,.6,m);vec3 deep=mix(uHazeOut,vec3(.32,.012,.03),near);
 vec3 c=uHazeOut*.05+deep*(.05+edge*edge*(.42+.9*near));
 // Lines of force: thin, slow, and gone where the cloud is thick.
 c+=mix(vec3(.5,.03,.05),uVeinB,smoothstep(.1,.9,ang))*pow(.5+.5*sin(m*26.+t*.35),8.)*.045*smoothstep(R*1.2,.7,ang);
 // Crown of fire: a white-hot thread round the black, and long tongues that lean with the storm.
 float lean=g+x*1.4,ray=fbm(vec2(lean*2.6,t*.06))+.5*fbm(vec2(lean*9.,t*.11-ang*2.)),tongue=smoothstep(.62,1.12,ray);float X=max(x,0.);
 c+=vec3(1.,.09,.03)*exp(-X*mix(17.,4.6,tongue))*(.1+.75*ray*ray)+uHazeIn*exp(-X*mix(48.,15.,tongue))*(.25+1.2*ray*ray)+vec3(1.,.86,.62)*exp(-X*210.)*3.4;
 c*=smoothstep(-.005,.003,x);if(uLook.x>0.&&ang<R)c+=gaze(q/max(sin(min(R,1.57)),.05),uLook,uHazeIn,t);
 // The sea of cloud: black, with the burning road of the sun over it and lightning far below.
 float low=smoothstep(.05,-.1,up);if(low>0.){float D=1./max(.06,-up+.06);vec2 w=vec2(dot(d,sx),dot(d,cross(sx,vec3(0,1,0))))*D;w+=uSkyLens.z*.0004;float e=fbm(w*.8+t*.012),f=fbm(w*2.3+e*2.-t*.02),glint=pow(max(0.,dot(normalize(vec2(d.x,d.z)),normalize(uSun.xz))),14.);
  vec3 k=uHazeOut*.05+uHazeOut*.5*smoothstep(.42,.85,f*.7+e*.4);k+=(vec3(.5,.03,.02)+uHazeIn*.55*smoothstep(.62,.8,f))*glint*smoothstep(.42,.72,f)*exp(up*3.4);float fl=step(.965,vn(vec2(floor(t*7.),3.)))*smoothstep(.5,.9,fbm(w*.35+floor(t*.7)*5.));k+=uVeinB*fl*.6;c=mix(c,k,low*smoothstep(R*.9,R*1.2,ang));}
 return c;}
// The colour of the air in front of the giant: the same dark without the sun, or it would shine through him.
vec3 gloom(vec2 p){vec3 d=ahead(p);float ang=acos(clamp(dot(d,uSun),-1.,1.));return mix(uHazeOut*.3,vec3(.06,.006,.014),exp(-ang*3.))*(.5+.5*smoothstep(-.4,.1,d.y));}
// The one burning light stands behind everything, so it draws edges; a cold breath of violet from above keeps the rest readable. open: how much of the way to the sun is free.
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){
 vec3 L=uSun*uSkyCam;vec2 s=L.xy;float back=smoothstep(.35,-.5,L.z),z=sqrt(max(0.,1.-dot(g0.xy,g0.xy))),e=pow(1.-z,2.2),f=max(0.,dot(normalize(g0.xy+1e-4),normalize(s+1e-4)));vec3 n=vec3(g0.xy,z);
 float side=max(0.,dot(n,L))*(1.-back),far=exp(min(0.,g0.z)*.004);vec3 c=(uHazeIn*(.18+1.2*e)*f*e*back*(.25+3.2*open)+uHazeIn*side*.22)*g2.y*(.25+.75*far);
 vec3 up=normalize(vec3(-.25*sign(s.x),.75,.6));float w=max(0.,dot(n,up)),h=pow(w,mix(8.,38.,gloss));c+=vec3(.34,.24,.8)*(al*w*1.5+h*gloss*.11)*g2.y*g2.y*far;return c*(1.-step(.25,g2.x));}
#endif
