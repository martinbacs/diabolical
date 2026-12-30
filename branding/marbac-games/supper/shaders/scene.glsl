#include "../../spaghetti/shaders/light.glsl"
// One tall picture: a plate on a table, and above it a man, the way a computer once imagined him. The camera moves over it.
in vec2 uv;out vec4 o;
uniform sampler2D uA0,uA1,uA2,uB0,uB1,uB2,uF0,uF1,uF2,uP0,uP1,uP2,uQ0,uQ1,uQ2;uniform vec4 uManB,uFB,uPB,uMan,uFork,uPlate;uniform vec2 uView,uMouth;uniform float uT,uTime,uMix,uSlurp,uCamera,uZoom,uLight,uSwap,uReach,uOdd;
const float EDGE=-80.; // where the table begins
vec2 flow(vec2 l,float s){return vec2(vn(l*s+vec2(uT*1.3,3.)),vn(l*s+vec2(8.,-uT*1.2)))-.5;}
vec2 ease(vec2 l,float s){return vec2(vn(l*s+vec2(uTime*.9,3.)),vn(l*s+vec2(8.,-uTime*.8)))-.5;}
vec3 strand(vec3 c,vec2 v,float w){float e=v.x/w;if(abs(e)>1.)return c;vec3 N=vec3(e,.25*sin(v.y*.35),sqrt(1.-e*e));return vec3(.9,.56,.2)*(.22+.95*max(0.,dot(N,normalize(vec3(-.5,.5,.6)))))+vec3(1.,.9,.7)*pow(max(0.,dot(normalize(N),normalize(vec3(-.25,.3,.9)))),30.)*.5;}
void main(){
 vec2 s=(uv*2.-1.)*uView,p=s/uZoom+vec2(0,uCamera);p+=flow(p*.012,1.)*7.*uOdd;vec4 n,m,x;vec3 c;
 if(p.y>EDGE){
  // a restaurant, more or less
  vec2 q=p*.011+flow(p*.008+3.,1.)*.5;c=mix(vec3(.05,.018,.012),vec3(.2,.075,.03),fbm(q*1.6+uT*.1));for(int i=0;i<9;i++){float f=float(i);vec2 a=vec2(-210.+52.*f+9.*sin(uT*.8+f*2.),62.+34.*sin(f*2.3));float d=length((p-a)*vec2(1.,.9+.3*sin(f+uT)));c+=mix(vec3(1.,.55,.18),vec3(1.,.8,.5),h11(f))*(.34*smoothstep(15.+8.*h11(f+4.),9.,d)+.12*exp(-d*.045));}
  vec2 h=local(p,uMan);float busy=uMix*(1.-uMix)*4.;vec2 w=flow(h,2.2)*(.045+.2*busy)+flow(h+5.,6.)*.022;
  w.x+=.05*sin(uT*4.+h.y*3.)*smoothstep(.2,-.4,h.y)*smoothstep(-1.1,-.6,h.y);
  float pick=vn(h*3.+uT*.7)*.6+vn(h*9.)*.4,k=smoothstep(pick-.14,pick+.14,uMix*1.28-.14);vec3 a=c,b=c;
  if(take(uA0,uA1,uA2,uManB,h+w,n,m,x))a=warm(n,m,x,uMan.w,1.);if(take(uB0,uB1,uB2,uManB,h+w*vec2(-.8,1.),n,m,x))b=warm(n,m,x,uMan.w,1.);c=mix(a,b,k);
 }else{
  // the table: a checked cloth, and one candle's worth of light on the plate
  float dn=EDGE-p.y;vec2 t=vec2(p.x/(150.+dn*.42)*4.6,dn*(.05-.00006*dn));t+=ease(t,1.1)*.05+flow(t,1.3)*.3*uOdd;vec2 g=smoothstep(-.03,.03,abs(fract(t)-.5)-.25);
  float weave=.93+.07*sin(p.x*2.6)*sin(p.y*2.6),fold=.85+.3*vn(p*vec2(.011,.02)+4.);c=mix(vec3(.4,.018,.016),vec3(.62,.52,.42),(g.x+g.y)*.5)*weave*fold;
  vec2 d=(p-uPlate.xy)*vec2(.62,1.);c*=.035+.5*exp(-dot(d-vec2(-30,40),d-vec2(-30,40))*.00009);
  float sh=length((p-uPlate.xy-vec2(9,-9))/vec2(4.35,2.72)/uPlate.z);c*=mix(.25,1.,smoothstep(.93,1.16,sh));}
 // the plate. While two letters trade places the picture cannot decide which is where.
 vec2 l=local(p,uPlate),lw=l+ease(l*1.4,1.6)*(.02+.05*uOdd+.14*uSwap*(1.-uSwap));bool wrong=vn(l*5.+uTime*.6)*.8+.1<uSwap;
 if(wrong?take(uQ0,uQ1,uQ2,uPB,lw,n,m,x):take(uP0,uP1,uP2,uPB,lw,n,m,x)){c=warm(n,m,x,0.,.7);float id=floor(x.x*16.+1.5);c*=id==3.?1.4:id==1.?.42:.62;c*=.6+.55*exp(-dot(l-vec2(-1.,.8),l-vec2(-1.,.8))*.09);}
 if(p.y<=EDGE)c*=mix(vec3(1.32,1.06,.82),vec3(1),uOdd);
 // strands from the plate to his mouth. Two of them have other plans.
 if(uReach>0.)for(int i=0;i<12;i++){float f=float(i),r=h11(f*3.+2.);vec2 A=uMouth+vec2((f-6.)*1.5,2.*sin(f*2.)),B=vec2(uPlate.x-62.+f*11.,uPlate.y+88.+5.*sin(f*3.));if(i==11){A=uMan.xy+uMan.z*vec2(.72,.34);B=uFork.xy+vec2(0,60.);}if(i==4)A=uMan.xy+uMan.z*vec2(-.42,.02);
  float t=(p.y-B.y)/(A.y-B.y);if(t<0.||t>uReach*(1.15-.15*r))continue;float X=mix(B.x,A.x,t*t*(3.-2.*t))+(9.*sin(t*7.+f*1.9+uT*(uSlurp>.5?16.:2.5))+4.*sin(t*15.-uT*5.+f))*t*(1.-t)*(uSlurp>.5?1.5:2.4);if(i%3==0&&uSlurp<.5&&t<.55+.1*r&&i!=11&&uReach>=1.)continue;if(i==11&&uOdd<1.)continue;c=strand(c,vec2(p.x-X,p.y+uT*90.*uSlurp),1.8+.6*r);}
 l=local(p,uFork);l+=flow(l,2.6)*.13;if(take(uF0,uF1,uF2,uFB,l,n,m,x))c=warm(n,m,x,uFork.w,1.);
 // steam
 {vec2 q=vec2(p.x*.018,p.y*.009-uTime*.22);float v=fbm(q+vec2(fbm(q*1.7+3.),0.)*.9);c+=vec3(1.,.86,.7)*.035*smoothstep(.45,.8,v)*exp(-p.x*p.x*.00006)*(1.-uOdd);}
 c*=uLight*step(abs(s.y),135.);o=vec4(max(c,0.),1);
}
