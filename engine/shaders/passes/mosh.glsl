#include "../common/noise.glsl"
in vec2 uv; out vec4 o; uniform sampler2D uC,uPrev,uH; uniform float uT,uCor,uTrail,uTear,uRot,uNoise,uGuard; uniform vec2 uRes;
void main(){
 vec2 u=uv; vec4 c=texture(uC,u);
 float tk=floor(uT*9.); vec2 b=floor(uv*vec2(56.,32.)); float big=h21(floor(uv*vec2(9.,6.))+floor(uT*1.7)*3.1); float n=h21(b+tk*7.);
 vec4 raw=c;
 if(uTear>0.){float row=floor(uv.y*70.),band=floor(uv.y*7.+uT*.6),on=step(1.-uTear*.45,h21(vec2(row,tk))),sh=step(1.-uTear*.6,h21(vec2(band,floor(uT*3.))));u.x+=(on*(h11(row+tk)-.5)*.16+sh*(h11(band+floor(uT*3.))-.5)*.22)*uTear;c=texture(uC,u);}
 if(uCor>0.){
    float on=step(1.-uCor*.5,big)*step(1.-uCor*.85,n); vec2 j=(h22(b+tk)-.5)*vec2(.09,.05)*uCor;
  c=texture(uC,u+on*j); vec4 pv=texture(uPrev,uv+on*j*.6+vec2(0,.0025)*on); c=mix(c,pv,on*.86);
 }
 if(uRot>0.){ // rot: colour turns to something the palette never held
  float r=fbm(uv*vec2(9.,5.)+vec2(vn(uv*6.+uT*.2),uT*.12)); float rot_=smoothstep(.66-.3*uRot,.7-.28*uRot,r)*uRot; float edge=exp(-abs(r-(.67-.3*uRot))*70.)*uRot;
  vec3 q=c.rgb; q=mix(q,vec3(q.b*1.1,q.r*.8,q.g*1.15),rot_*.8); q*=1.-rot_*.45*(.5+.5*sin(uv.y*260.+r*40.-uT*2.)); c.rgb=q+edge*vec3(.25,1.,.85)*.55;
 }
 if(uNoise>0.){float s=h21(floor(uv*uRes*.5)+floor(uT*24.)*13.7),b=vn(vec2(uv.y*18.,uT*5.));c.rgb=mix(c.rgb,vec3(s*s)*(.12+c.rgb*1.6),uNoise*.85*smoothstep(.75-.6*uNoise,1.,b*.6+s*.4));}
 if(uTrail>0.){ vec2 f=vec2(vn(uv*7.+uT*.3),vn(uv*7.-uT*.25+4.))-.5; vec4 pv=texture(uPrev,uv+f*.006+vec2(0,-.0012)); c.rgb=mix(c.rgb,max(c.rgb*.75,pv.rgb*.985),uTrail*.94); }
 c=mix(c,raw,step(.5,texture(uH,uv).a)*uGuard); o=min(c,vec4(20.));
}
