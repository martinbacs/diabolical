#include "light.glsl"
// A man eats spaghetti, the way a computer once imagined it. Two carved moments melt into each other, features drift,
// and strands go where strands do not go.
in vec2 uv;out vec4 o;
uniform sampler2D uA0,uA1,uA2,uB0,uB1,uB2,uF0,uF1,uF2,uP0,uP1,uP2;uniform vec4 uManB,uFB,uPB,uMan,uFork,uPlate;uniform vec2 uView,uMouth;uniform float uT,uMix,uSlurp;
vec2 flow(vec2 l,float s){return vec2(vn(l*s+vec2(uT*1.3,3.)),vn(l*s+vec2(8.,-uT*1.2)))-.5;}
vec3 strand(vec3 c,vec2 v,float w){float e=v.x/w;if(abs(e)>1.)return c;vec3 N=vec3(e,.25*sin(v.y*.35),sqrt(1.-e*e));return vec3(.9,.56,.2)*(.22+.95*max(0.,dot(N,normalize(vec3(-.5,.5,.6)))))+vec3(1.,.9,.7)*pow(max(0.,dot(normalize(N),normalize(vec3(-.25,.3,.9)))),30.)*.5;}
void main(){
 vec2 p=(uv*2.-1.)*uView;p+=flow(p*.012,1.)*7.;vec4 n,m,x;
 // a restaurant, more or less
 vec2 q=p*.011+flow(p*.008+3.,1.)*.5;vec3 c=mix(vec3(.05,.018,.012),vec3(.2,.075,.03),fbm(q*1.6+uT*.1));for(int i=0;i<9;i++){float f=float(i);vec2 a=vec2(-210.+52.*f+9.*sin(uT*.8+f*2.),62.+34.*sin(f*2.3));float d=length((p-a)*vec2(1.,.9+.3*sin(f+uT)));c+=mix(vec3(1.,.55,.18),vec3(1.,.8,.5),h11(f))*(.34*smoothstep(15.+8.*h11(f+4.),9.,d)+.12*exp(-d*.045));}
 // table
 if(p.y<-82.){vec2 t=vec2(p.x/(140.+(-82.-p.y)*1.6)*7.,-(p.y+82.)*.09);t+=flow(t,1.3)*.35;c=mix(vec3(.55,.03,.025),vec3(.75,.68,.58),step(.5,fract(t.x))*.5+step(.5,fract(t.y))*.5)*(.45+.004*(p.x+120.)*.3);}
 vec2 h=local(p,uMan);float busy=uMix*(1.-uMix)*4.;vec2 w=flow(h,2.2)*(.045+.2*busy)+flow(h+5.,6.)*.022;
 // a third ear of light, a drifting jaw: the lower face slides on its own
 w.x+=.05*sin(uT*4.+h.y*3.)*smoothstep(.2,-.4,h.y)*smoothstep(-1.1,-.6,h.y);
 float pick=vn(h*3.+uT*.7)*.6+vn(h*9.)*.4,k=smoothstep(pick-.14,pick+.14,uMix*1.28-.14);vec3 a=c,b=c;
 if(take(uA0,uA1,uA2,uManB,h+w,n,m,x))a=warm(n,m,x,uMan.w,1.);if(take(uB0,uB1,uB2,uManB,h+w*vec2(-.8,1.),n,m,x))b=warm(n,m,x,uMan.w,1.);c=mix(a,b,k);
 if(take(uP0,uP1,uP2,uPB,local(p,uPlate)+flow(p*.03,1.)*.09,n,m,x))c=warm(n,m,x,0.,1.);
 // strands from plate to mouth. Two of them have other plans.
 for(int i=0;i<12;i++){float f=float(i),s=h11(f*3.+2.);vec2 A=uMouth+vec2((f-6.)*1.5,2.*sin(f*2.)),B=vec2(uPlate.x-46.+f*8.4,uPlate.y+34.+8.*sin(f*3.));if(i==11){A=uMan.xy+uMan.z*vec2(.72,.34);B=uFork.xy+vec2(0,60.);}if(i==4)A=uMan.xy+uMan.z*vec2(-.42,.02);
  float t=(p.y-B.y)/(A.y-B.y);if(t<0.||t>1.)continue;float X=mix(B.x,A.x,t*t*(3.-2.*t))+(9.*sin(t*7.+f*1.9+uT*(uSlurp>.5?16.:2.5))+4.*sin(t*15.-uT*5.+f))*t*(1.-t)*(uSlurp>.5?1.5:2.4);if(i%3==0&&uSlurp<.5&&t<.55+.1*s&&i!=11)continue;c=strand(c,vec2(p.x-X,p.y+uT*90.*uSlurp),1.8+.6*s);}
 vec2 l=local(p,uFork);l+=flow(l,2.6)*.13;if(take(uF0,uF1,uF2,uFB,l,n,m,x))c=warm(n,m,x,uFork.w,1.);
 o=vec4(max(c,0.),1);
}
