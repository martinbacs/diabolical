#include "../common/noise.glsl"
in vec4 vM;in vec3 vN;in vec2 vP;in float vEdge,vS;out vec4 o;uniform vec4 uHero;uniform vec3 uRose,uBack;uniform float uDots,uT,uStorm;
void main(){float far=length(vP-uHero.xy),near=exp(-far*far/3000.),side=max(0.,dot(vN,normalize(vec3(-.62,.42,-.45)))),front=max(0.,dot(vN,normalize(vec3(.1,.3,.95)))),steep=1.-vN.y,graze=pow(1.-max(0.,dot(vN,uBack)),2.);
 float form=smoothstep(.02,.4,steep),light=vM.y,hole=max(smoothstep(.25,.7,vM.w),smoothstep(-22.,-62.,vM.x));
 if(uDots<.5){float a=fbm(vP*.012+vec2(uT*.014,0.)),b=fbm(vP*.03-vec2(uT*.02,3.)+a*2.);vec3 c=vec3(.0028,.003,.004)+vec3(.010,.0105,.013)*smoothstep(.4,.9,a*.6+b*.6)*(1.+uStorm);c+=vec3(.6,.62,.68)*(form*(.045*side+.018*front)+light*light*.06)+uRose*vM.z*vM.z*.32;c+=vec3(.004,.035,.042)*near;o=vec4(c*(1.-hole*.9)*vEdge,1.);return;}
 vec2 d=gl_PointCoord-.5;float r=length(d)*(vS+1.),k=clamp(vS*.5+.5-r,0.,1.);float b=.075+.22*near+form*(.1+.85*side+.25*front)+.95*light+.1*uStorm;
 vec3 c=mix(vec3(.86,.88,.95),vec3(.35,.8,.9),near*.55)*b;c=mix(c,uRose*1.7,clamp(vM.z*1.4,0.,1.));o=vec4(c*(1.-hole)*vEdge,0.)*k;}
