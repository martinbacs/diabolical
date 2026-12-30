#include "../../../../engine/shaders/common/noise.glsl"
// Before the smack: black, metal and gold dust. After it: everything else.
in vec2 uv;out vec4 o;
uniform sampler2D uM0,uM1,uM2,uG0,uG1,uG2,uS0,uS1,uS2,uH0,uH1,uH2,uT0,uT1,uT2;
uniform vec4 uMB,uGB,uSB,uHB,uTB,uMarbac,uGames,uSlop,uHand,uThumb;
uniform vec2 uView,uFade,uLook,uEyes,uShake;uniform float uT,uSquash,uSweep,uFlash,uParty,uTypo,uSplat,uStrings,uDing,uDim,uSpin;
vec2 local(vec2 p,vec4 m){p=(p-m.xy)/m.z;float c=cos(m.w),s=sin(m.w);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
bool take(sampler2D A,sampler2D B,sampler2D C,vec4 b,vec2 l,out vec4 n,out vec4 m,out vec4 x){
 vec2 k=(l-b.xy)/b.zw*.5+.5;n=textureLod(A,k,0.);m=textureLod(B,k,0.);x=textureLod(C,k,0.);bool on=n.a>.5&&all(greaterThan(k,vec2(.002)))&&all(lessThan(k,vec2(.998)));m/=max(n.a,.01);x/=max(n.a,.01);n/=max(n.a,.01);return on;}
vec3 normal(vec4 g,float ang){float c=cos(ang),s=sin(ang);vec2 a=vec2(c*g.x-s*g.y,s*g.x+c*g.y);return normalize(vec3(a,sqrt(max(.02,1.-dot(a,a)))));}
// A photographer's studio, for metal to reflect.
vec3 room(vec3 r,float sweep){float y=r.y+.12*r.x;vec3 c=mix(vec3(.05,.035,.03),vec3(.5,.36,.22),smoothstep(-.9,-.05,y));c=mix(c,vec3(.03,.035,.06),smoothstep(-.04,.03,y));c=mix(c,vec3(.75,.8,.95),smoothstep(.1,.95,y));
 c+=vec3(1.,.93,.8)*smoothstep(.12,.0,abs(y-.52))*.7;c+=vec3(1.,.95,.88)*2.4*exp(-pow((r.x*.9-r.y*.35-sweep)*3.2,2.));return c;}
vec3 metal(vec4 g,vec4 x,vec2 p,float ang){vec3 n=normal(g,ang);vec3 r=reflect(vec3(0,0,-1),n);float s=(uSweep*2.-1.)*2.4-p.x*.009;vec3 c=room(r,s)*vec3(1.,.93,.84);c*=.35+.65*x.y;if(uParty>.5)c=vec3(1.,.9,.62)*(.62+.45*n.y+.2*n.z)+c*.35;return c;}
vec3 toy(vec4 g,vec4 m,vec4 x,vec2 p,float ang){ // jelly, skin and cloth under a very cheerful lamp
 vec3 n=normal(g,ang),al=m.rgb*m.rgb,L=normalize(vec3(-.45,.7,.65)),h=normalize(L+vec3(0,0,1));float id=floor(x.x*16.+1.5),ao=x.y,k=max(0.,dot(n,L)),gl=m.a;
 if(id<1.5)return room(reflect(vec3(0,0,-1),n),0.)*vec3(1.,.85,.4);
 vec3 c=al*(.3+.95*k)*(.4+.6*ao);c+=al*al*vec3(.9,.5,.8)*.5*(1.-n.z);float sp=pow(max(0.,dot(n,h)),id<3.5?70.:28.);c+=vec3(1.)*sp*gl*(id<3.5?.95:.3);
 if(id<3.5){c+=vec3(.25,.55,1.)*pow(max(0.,dot(n,normalize(vec3(.8,-.45,.12)))),3.)*.55;c+=smoothstep(.35,.6,vn(n.xy*3.+vec2(uT*.2,4.)))*pow(max(0.,n.y),2.)*.12;}
 return c;}
float star(vec2 v,float s){v=abs(v)/s;return max(0.,1.-pow(pow(v.x,.5)+pow(v.y,.5),2.));}
vec4 over(vec4 a,vec3 c,float k){return vec4(mix(a.rgb,c,k),1);}
// A thick dark line around a name, so it survives the wallpaper.
float ink(sampler2D A,vec4 b,vec2 l,float w){float a=0.;for(int i=0;i<12;i++){float f=float(i)*.5236;vec2 k=(l+w*vec2(cos(f),sin(f))-b.xy)/b.zw*.5+.5;a=max(a,textureLod(A,k,0.).a);}return a;}
void main(){
 vec2 p=(uv*2.-1.)*uView*(1.-uFlash*.05)+uShake*uView.x;float px=uView.y*2./float(textureSize(uM0,0).y);vec4 n,m,x;vec3 c;
 if(uParty<.5){ // ---- respectable
  float r=length(p*vec2(.6,1.));c=vec3(.002,.0025,.006)+vec3(.016,.013,.026)*exp(-r*r*.00012)*(.7+.5*fbm(p*.012+uT*.06))*uFade.x;
  for(int i=0;i<3;i++){float f=float(i),s=30.+22.*f;vec2 q=p/s+vec2(uT*.05*(f+1.),uT*.07+f*5.);vec2 id=floor(q),l=fract(q)-.5,j=(h22(id+f*17.)-.5)*.6;float d=length(l-j)*s,R=.55+f*1.1;c+=vec3(1.,.72,.36)*smoothstep(R,R*.35,d)*(.75-.24*f)*(.5+.5*sin(uT*1.5+h21(id)*40.))*step(.45,h21(id+3.));}
  // the lens is also expensive
  float sx=(uSweep*2.-1.)*250.,on=sin(uSweep*3.1416);c+=vec3(.55,.68,1.)*exp(-abs(p.y-2.)*.42)*exp(-abs(p.x-sx)*.011)*.75*on;c+=vec3(1.,.93,.85)*exp(-length((p-vec2(sx,2.))*vec2(.5,1.))*.13)*on;
 }else{ // ---- not respectable
  vec2 q=p-vec2(0,4);float a=atan(q.y,q.x)+uT*.35*uSpin+.12*sin(length(q)*.03-uT*3.*uSpin),r=length(q),w=max(.01,.8/max(r,1.)*8.);float ray=smoothstep(-w,w,sin(a*12.));c=mix(vec3(.02,.36,.62),vec3(.06,.72,.78),ray);c*=1.12-.0021*r;c=mix(c,vec3(.75,1.,.95),.35*exp(-r*.012));
  float dots=length(fract(rot(.6)*p/11.)-.5);c*=1.-.13*smoothstep(.02,-.02,dots-.36*smoothstep(60.,250.,r));
 }
 // a soft shadow under everything
 if(uParty>.5){vec2 l=local(p+vec2(-7,9),uSlop);l*=1.+vec2(uSquash,-uSquash);vec2 k=(l-uSB.xy)/uSB.zw*.5+.5;float s=0.;for(int i=0;i<4;i++)s+=textureLod(uS0,k+(vec2(i&1,i>>1)-.5)*.02,0.).a*.25;if(all(greaterThan(k,vec2(0)))&&all(lessThan(k,vec2(1))))c*=1.-.45*s;}
 if(uParty>.5){
  // flying slop: beads that shoot out, stick to the screen and run down it
  {float d=1e3;vec2 g=vec2(0);for(int i=0;i<16;i++){float f=float(i),a=f*2.399+.4,sp=125.+150.*h11(f+3.),e=1.-exp(-uSplat*9.),R=(3.5+8.*h11(f*3.+7.));float run=max(0.,uSplat-.35)*(5.+22.*h11(f+21.));vec2 A=vec2(cos(a)*1.25,sin(a)*.8)*sp*e+vec2(0,4),B=A-vec2(0,run);
    vec2 ba=B-A-vec2(0,.01),v=p-A;float h=clamp(dot(v,ba)/dot(ba,ba),0.,1.),k=length(v-ba*h)-R*mix(1.-.58*min(1.,run/9.),1.,h*h);if(k<d){d=k;g=(v-ba*h)/R;}}
   if(d<0.){vec3 N=normalize(vec3(g,sqrt(max(.05,1.-dot(g,g)))));c=vec3(1.,.03,.2)*(.4+.8*max(0.,dot(N,normalize(vec3(-.45,.7,.65)))))+pow(max(0.,dot(N,normalize(vec3(-.25,.4,.9)))),50.);}}
 }
 // the names
 for(int s=1;s>=0;s--){float sh=float(s);vec2 q=p+vec2(-4,5)*sh;
  if(uFade.x>0.){vec2 l=local(q,uMarbac);float i=clamp(floor(l.x/1.22+3.),0.,5.),f=smoothstep(0.,1.,uFade.x*2.2-i*.24);l.x-=(1.-f)*.25;if(s==0&&uParty>.5&&abs(l.x)<3.7)c=mix(c,vec3(.03,.01,.09),ink(uM0,uMB,l,.095));if(take(uM0,uM1,uM2,uMB,l,n,m,x))c=mix(c,s==1?c*.35:metal(n,x,p,uMarbac.w),f*(s==1?uParty*.8:1.));}
  if(uFade.y>0.){vec2 l=local(q,uGames);float i=clamp(floor(l.x/1.22+2.5),0.,4.),f=smoothstep(0.,1.,uFade.y*2.2-i*.24);l.x-=(1.-f)*.25;
   if(uTypo>.5){if(i==2.)l.x+=1.22;else if(i==3.)l.x-=1.22;} // it was generated, after all
   if(s==0&&uParty>.5&&abs(l.x)<3.1)c=mix(c,vec3(.03,.01,.09),ink(uG0,uGB,l,.095));if(take(uG0,uG1,uG2,uGB,l,n,m,x))c=mix(c,s==1?c*.35:metal(n,x,p,uGames.w),f*(s==1?uParty*.8:1.));}}
 if(uParty>.5){
  // the slop itself, wobbling
  vec2 l=local(p,uSlop);l*=1.+vec2(uSquash,-uSquash);l+=vec2(sin(l.y*3.+uT*4.),sin(l.x*2.4+uT*3.4))*(.018+abs(uSquash)*.25);
  if(take(uS0,uS1,uS2,uSB,l,n,m,x))c=toy(n,m,x,p,uSlop.w);
  // eyes, on top, where eyes go
  for(int i=0;i<2;i++){float s=i==0?-1.:1.,e=i==0?uEyes.x:uEyes.y;if(e<=.02)continue;vec2 q=l-vec2(s*(i==0?.86:1.12)-.02,i==0?1.42:1.3);float R=(i==0?.44:.34)*e,r=length(q);
   if(r<R+.045)c=vec3(.35,.0,.09);if(r<R){float z=sqrt(max(0.,1.-r*r/(R*R)));c=vec3(1.)*(.55+.45*z)*(1.-.12*smoothstep(.0,-1.,q.y/R));vec2 P=q-uLook*vec2(.42,.4)*R-vec2(0,-.05*R);float pr=length(P);c=mix(c,vec3(.015),smoothstep(.5*R,.5*R-.015,pr));c=mix(c,vec3(1.),smoothstep(.15*R,.15*R-.015,length(P-vec2(-.16,.18)*R)));}}
  // strings between palm and slop
  if(uStrings>0.&&uStrings<.8)for(int i=0;i<7;i++){float f=float(i),X=-54.+18.*f,h=uHand.y-10.,k=(p.y-h)/(-20.-h);if(k>0.&&k<1.){float w=(5.5-uStrings*6.5)*(1.-.8*sin(k*3.1416));if(abs(p.x-X-6.*sin(k*3.+f))<w)c=vec3(1.,.04,.22)*(.6+.4*k);}}
 }
 for(int s=1;s>=0;s--){vec2 q=p+vec2(-9,11)*float(s);
  if(uHand.y>-330.&&take(uH0,uH1,uH2,uHB,local(q,uHand),n,m,x))c=s==1?c*.55:toy(n,m,x,p,uHand.w);
  if(uThumb.y>-262.&&take(uT0,uT1,uT2,uTB,local(q,uThumb),n,m,x))c=s==1?c*.6:toy(n,m,x,p,uThumb.w);}
 if(uDing>0.){float a=uThumb.w;vec2 T=uThumb.xy+uThumb.z*vec2(cos(a)*-.3-sin(a)*1.45,sin(a)*-.3+cos(a)*1.45);vec2 v=p-T;c+=vec3(1.,1.,.85)*(star(v,74.*uDing)*2.5+star(rot(.785)*v,34.*uDing));}
 c+=uFlash*vec3(1.,.75,.9)*.8;o=vec4(max(c,0.)*uDim,1);
}
