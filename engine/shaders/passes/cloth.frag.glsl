#include "../common/noise.glsl"
in vec4 vM;in vec3 vN;in vec2 vP;in float vEdge,vS;out vec4 o;uniform vec4 uHero;uniform vec3 uRose,uBack;uniform float uDots,uT,uStorm,uHell;uniform vec2 uRest;
void main(){float far=length(vP-uHero.xy),near=exp(-far*far/3000.),side=max(0.,dot(vN,normalize(vec3(-.62,.42,-.45)))),front=max(0.,dot(vN,normalize(vec3(.1,.3,.95)))),steep=1.-vN.y,graze=pow(1.-max(0.,dot(vN,uBack)),2.);
 float form=smoothstep(.02,.4,steep),light=vM.y,hole=max(smoothstep(.25,.7,vM.w),smoothstep(-9.,-30.,vM.x));
 if(uDots<.5){float a=fbm(vP*.012+vec2(uT*.014,0.)),b=fbm(vP*.03-vec2(uT*.02,3.)+a*2.);vec3 c=vec3(.0028,.003,.004)+vec3(.010,.0105,.013)*smoothstep(.4,.9,a*.6+b*.6)*(1.+uStorm)*(1.-.6*uHell);
  // Far below the net the black hole turns: a deeper hell than fire. Black in the middle, a thin burning ring, and long arms that wind into it. It follows him slowly, and is nearer in every part. It stays far below the rose of danger.
  vec2 z=(vP-uHero.xy)+uHero.xy/(1.+length(uHero.xy)/260.)*.45+vec2(0.,22.);float R=mix(38.,128.,uHell*uHell),q=length(z*vec2(1.,1.12))/R;vec2 way=z/max(length(z),.01);float w=2.6*log(q+.05)-uT*.10,cs=cos(w),sn=sin(w);vec2 arm=vec2(way.x*cs-way.y*sn,way.x*sn+way.y*cs);
  float thread=fbm(arm*5.+q*.35),dust=fbm(arm*17.+vec2(q*.6,uT*.03)),out1=max(q-1.,0.),disc=step(1.,q)*exp(-out1*.85);float hell=disc*(.10+1.5*smoothstep(.45,.8,thread)*(.35+dust))+.95*exp(-pow((q-1.02)*13.,2.));
  c*=mix(1.,smoothstep(.55,1.05,q),.85*uHell);c+=vec3(.034,.0018,.0055)*hell*(1.-.3*uRest.x-.3*uRest.y)*(.35+.75*uHell)*(1.-.35*near);c+=vec3(.6,.62,.68)*(form*(.045*side+.018*front)+light*light*.06)+uRose*vM.z*vM.z*.32;c+=vec3(.004,.035,.042)*near;o=vec4(c*(1.-hole*.9)*vEdge,1.);return;}
 vec2 d=gl_PointCoord-.5;float r=length(d)*(vS+1.),k=clamp(vS*.5+.5-r,0.,1.);// At rest the net is all but invisible. It shows itself where something moves, gathers or wakes, and faintly around him.
 float b=.011+.065*near+form*(.1+.85*side+.25*front)+.95*light+.1*uStorm;b*=1.-uRest.x*.62*(1.-near)*(1.-smoothstep(.1,.5,b));b/=1.+uRest.y*.9*b;
 vec3 c=mix(mix(vec3(.86,.88,.95),mix(vec3(.90,.60,.62),vec3(1.,.92,.87),smoothstep(.12,.5,b)),min(1.,uHell*1.4)),vec3(.35,.8,.9),near*.55)*b;c=mix(c,uRose*1.7,clamp(vM.z*1.4,0.,1.));o=vec4(c*(1.-hole)*vEdge,0.)*k;}
