#include "../common/noise.glsl"
in vec2 uv; out vec4 o; uniform sampler2D uC; uniform vec2 uRes; uniform float uPx,uPxAmt,uQuant,uBits,uPal,uDither,uExpo,uFxAmt,uT,uSat,uCon,uWhite; uniform vec3 uPalC[40]; uniform int uFx;
vec3 tone(vec3 c){c*=uExpo;c=mix(vec3(lum(c)),c,uSat);c=max(c,0.);c=.16*pow(c/.16,vec3(uCon));vec3 h=.62+.38*tanh((c-.62)/.38);c=mix(c,h,step(.62,c));return pow(c,vec3(1./2.2));}
void main(){
 vec2 u=uv; if(uFx==5){vec2 q=u;q.x=q.x>.5?1.-q.x:q.x;q.x*=1.;u=mix(u,q+vec2(.18,0.),step(.5,uFxAmt)*1.);}
 vec2 g=uRes/uPx; vec2 cell=floor(u*g); vec2 cu=(cell+.5)/g;
 vec3 a=texture(uC,u).rgb,b=texture(uC,cu).rgb; vec3 c=mix(tone(mix(a,b,uPxAmt)),vec3(.93,.985,1.),uWhite);
 float d=(bayer(cell)-.5)*uDither;
 if(uFx==3){float s=lum(c);vec2 r=rot(.5)*(u*uRes/uPx/3.);float k=length(fract(r)-.5);vec3 ink=mix(c*.18,min(c*1.5+.06,1.),smoothstep(k-.08,k+.08,sqrt(s)*.68));c=mix(c,ink,uFxAmt);}
 if(uFx==4){float s=lum(c)*9.+uT*.25;float w=fwidth(s);float l=1.-smoothstep(0.,1.6,abs(fract(s)-.5)/max(w,.001));vec3 k=c*.3+l*(.4+c)*vec3(.7,1.1,1.05);c=mix(c,k,uFxAmt);}
 if(uPal>0.){vec3 q=c+d*.16;float m=9.;vec3 r=c;for(int i=0;i<40;i++){vec3 k=q-uPalC[i];float e=dot(k*k,vec3(.8,1.3,.7))+pow(lum(q)-lum(uPalC[i]),2.)*1.2;if(e<m){m=e;r=uPalC[i];}}c=mix(c,r,uPal);}
 if(uQuant>0.){float n=exp2(uBits)-1.;vec3 q=floor(c*n+.5+d)/n;c=mix(c,q,uQuant);}
 o=vec4(clamp(c,0.,1.),1);
}
