#include "light.glsl"
// The serious part, the smack, and the serious part again.
in vec2 uv;out vec4 o;
uniform sampler2D uM0,uM1,uM2,uG0,uG1,uG2,uA0,uA1,uA2,uS0,uS1,uS2,uH0,uH1,uH2;
uniform vec4 uMB,uGB,uAB,uSB,uHB,uMarbac,uGames,uAislop,uSlop,uHand;
uniform vec3 uFade;uniform vec2 uView,uShake,uSwap;uniform float uT,uTrack,uSquash,uSweep,uFlash,uSplat,uStrings,uDim,uHot,uBars;
// A dark photographer's studio for metal to reflect: one softbox, one strip light, and the sweep.
vec3 room(vec3 r,float sweep){float y=r.y+.1*r.x;vec3 c=mix(vec3(.02,.016,.013),vec3(.34,.25,.16),smoothstep(-.95,-.08,y));c=mix(c,vec3(.006,.007,.012),smoothstep(-.06,.02,y));c=mix(c,vec3(.52,.56,.66),smoothstep(.12,1.,y));
 c+=vec3(1.,.94,.84)*smoothstep(.1,.0,abs(y-.5))*.6;c+=vec3(1.,.95,.86)*2.6*exp(-pow((r.x*.9-r.y*.35-sweep)*3.4,2.));return c;}
vec3 metal(vec4 g,vec4 x,vec2 p,float ang){vec3 n=normal(g,ang),r=reflect(vec3(0,0,-1),n);vec3 c=room(r,(uSweep*2.-1.)*2.6-p.x*.0095)*vec3(1.,.93,.83)*(.35+.65*x.y);if(uHot>.5)c=c*1.5+vec3(1.,.86,.66)*(.3+.3*n.y+.12*n.z);else c*=1.65;return c;}
// One word. Letters arrive one after another; while two of them trade places the picture cannot decide which is where.
void word(inout vec3 c,vec2 p,vec4 at,sampler2D A,sampler2D B,sampler2D C,vec4 box,float n,float fade,float swap,float first,float dark){
 vec2 l=local(p,at);float w=1.22*uTrack,i=floor(l.x/w+n*.5);if(i<0.||i>=n||abs(l.y)>.9)return;float f=smoothstep(0.,1.,fade*(1.+n*.13)-i*.13);if(f<=0.)return;l.x-=(i+.5-n*.5)*(w-1.22);
 float busy=swap*(1.-swap)*4.;if(i==first||i==first+1.){l+=(vec2(vn(l*4.+uT*3.),vn(l*4.+9.-uT*3.))-.5)*busy*.5;if(vn(l*7.+uT)*.8+.1<swap)l.x+=i==first?1.22:-1.22;}
 if(uHot>.5)l+=(vec2(vn(l*2.3+uT*1.1),vn(l*2.3+5.-uT*1.2))-.5)*.05;
 vec4 a,b,x;if(take(A,B,C,box,l,a,b,x))c=mix(c,metal(a,x,p,at.w)*dark,f);}
void names(inout vec3 c,vec2 p,float dark){
 word(c,p,uMarbac,uM0,uM1,uM2,uMB,6.,uFade.x,uSwap.y,4.,dark);word(c,p,uGames,uG0,uG1,uG2,uGB,5.,uFade.y,uSwap.x,2.,dark);if(uFade.z>0.)word(c,p,uAislop,uA0,uA1,uA2,uAB,7.,uFade.z,0.,-9.,dark);}
void main(){
 vec2 p=(uv*2.-1.)*uView*(1.-uFlash*.04)+uShake*uView.x;vec4 n,m,x;float r=length(p*vec2(.55,1.)),on=sin(uSweep*3.1416),sx=(uSweep*2.-1.)*260.,floorY=-24.;
 vec3 c=vec3(.0004,.0004,.0007)+vec3(.0042,.0037,.0058)*exp(-r*r*.00016)*(.5+fbm(p*.011+vec2(uT*.05,-uT*.03)))*max(uFade.x,uFade.z);
 // a polished black floor
 if(p.y<floorY){vec2 q=vec2(p.x+(vn(vec2(p.x*.05,p.y*.7+uT*.3))-.5)*3.,2.*floorY-p.y);float d=floorY-p.y;if(uHot<.5){vec3 k=c;names(k,q,1.);c=mix(c,k,.2*exp(-d*.045));}c+=vec3(.5,.44,.36)*.02*exp(-d*.06)*exp(-abs(p.x-sx)*.012)*on;}
 for(int i=0;i<2;i++){float f=float(i),s=44.+30.*f;vec2 q=p/s+vec2(uT*.03*(f+1.),uT*.04+f*5.);vec2 id=floor(q),l=fract(q)-.5,j=(h22(id+f*17.)-.5)*.6;float d=length(l-j)*s,R=.5+f*.9;c+=vec3(1.,.8,.5)*smoothstep(R,R*.3,d)*(.4-.16*f)*(.5+.5*sin(uT*1.1+h21(id)*40.))*step(.6,h21(id+3.))*uFade.x;}
 c+=(vec3(.6,.7,1.)*exp(-abs(p.y-6.)*.7)*exp(-abs(p.x-sx)*.009)*.4+vec3(1.,.93,.85)*exp(-length((p-vec2(sx,6.))*vec2(.4,1.))*.16)*.55)*on*(1.-uHot);
 if(uHot>.5)c+=vec3(.05,.022,.008)*exp(-r*r*.00012);
 names(c,p,1.);
 if(uHot>.5){
  // sauce on the lens
  {float d=1e3;vec2 g=vec2(0);for(int i=0;i<15;i++){float f=float(i),a=f*2.399+.4,sp=120.+150.*h11(f+3.),e=1.-exp(-uSplat*11.),R=1.6+4.6*h11(f*3.+7.)*h11(f+1.);float run=max(0.,uSplat-.25)*(3.+16.*h11(f+21.));vec2 A=vec2(cos(a)*1.25,sin(a)*.8)*sp*e+vec2(0,4),ba=vec2(0,-run-.01),v=p-A;float h=clamp(dot(v,ba)/dot(ba,ba),0.,1.),k=length(v-ba*h)-R*mix(1.-.55*min(1.,run/9.),1.,h*h);if(k<d){d=k;g=(v-ba*h)/R;}}
   if(d<0.){vec3 N=normalize(vec3(g,sqrt(max(.05,1.-dot(g,g)))));c=vec3(.5,.035,.006)*(.25+.9*max(0.,dot(N,normalize(vec3(-.5,.62,.6)))))+vec3(1.,.9,.75)*pow(max(0.,dot(N,normalize(vec3(-.25,.4,.9)))),50.)*.8;}}
  // the spaghetti, which does not keep still
  vec2 l=local(p,uSlop);l*=1.+vec2(uSquash,-uSquash);l+=(vec2(vn(l*2.6+vec2(uT*1.6,0)),vn(l*2.6+vec2(7.,-uT*1.5)))-.5)*(.05+.05*smoothstep(.5,1.5,uSplat));
  if(take(uS0,uS1,uS2,uSB,l,n,m,x)){c=warm(n,m,x,uSlop.w,1.);if(floor(x.x*16.+1.5)==3.)c*=1.28;else c*=.72;}
  if(uStrings>0.&&uStrings<.9)for(int i=0;i<8;i++){float f=float(i),X=-56.+16.*f,h=uHand.y-6.,k=(p.y-h)/(-16.-h);if(k>0.&&k<1.){float w=2.1-uStrings*.8,e=(p.x-X-9.*sin(k*4.+f*2.)*(1.-uStrings*.7))/w;if(abs(e)<1.){vec3 N=vec3(e,0.,sqrt(1.-e*e));c=vec3(.85,.5,.16)*(.2+.9*max(0.,dot(N,normalize(vec3(-.5,.4,.6)))));}}}
  for(int s=1;s>=0;s--)if(take(uH0,uH1,uH2,uHB,local(p+vec2(-9,11)*float(s),uHand),n,m,x))c=s==1?c*.35:warm(n,m,x,uHand.w,1.);
  c+=uFlash*vec3(1.,.8,.6)*.6;}
 c*=uDim;c*=1.-uBars*smoothstep(100.5,101.5,abs(p.y));o=vec4(max(c,0.),1);
}
