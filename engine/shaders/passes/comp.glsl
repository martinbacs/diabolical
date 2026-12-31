#include "../common/noise.glsl"
// Everything meets here: architecture, creature, player, light, smoke and the things crawling under the surface.
in vec2 uv;out vec4 o;
uniform sampler2D uW0,uW1,uW2,uS0,uS1,uS2,uH0,uH1,uH2,uL0,uL1,uL2,uF0,uF1,uF2;
uniform vec4 uView,uLP[8],uLC[8],uFBox;uniform vec3 uHazeIn,uHazeOut,uFire,uVeinA,uVeinB,uAmbC,uSmokeC;uniform vec2 uCam,uAlong,uWin,uRes;
uniform float uT,uAmb,uHaze,uShafts,uScat,uSmoke,uFlow,uFlowSpeed,uIrid,uWet,uRelief,uCel,uGrid,uGround,uSky,uHurt,uRim,uHeroLight,uFrame,uBeat,uCalm,uOpen;
vec3 film(float x){return .5+.5*cos(6.283*(x+vec3(0.,.33,.67)));}
vec2 swirl(vec2 p,float t){for(int i=0;i<3;i++){float f=float(i)+1.;p+=vec2(sin(p.y*1.3/f+t*.7+f*1.7),cos(p.x*1.1/f-t*.6+f*2.3))*.55/f;}return p;}
vec3 trip(float x){return mix(uVeinA,uVeinB,.5+.5*sin(x*6.283))+.35*film(x*.5+uT*.03)*length(uVeinA);}
#include "abyss.glsl"
// Four fingers as thick as towers, and a thumb, close over the window. Only their skin shows, where the light still finds it.
float shutOut=0.;
float bone(vec2 p,vec2 a,vec2 b,float r,float q,out float h){vec2 pa=p-a,ba=b-a;h=clamp(dot(pa,ba)/max(dot(ba,ba),1.),0.,1.);return length(pa-ba*h)-mix(r,q,h);}
vec3 fingers(vec2 p,vec3 c){float cr=cos(uOutside.y),sr=sin(uOutside.y);p=mat2(cr,-sr,sr,cr)*(p-vec2(0,uOutside.z))+vec2(0,uOutside.z);p=floor(p/.6)*.6;float k=uOutside.x,D=1e3;vec2 at=vec2(0);
 for(int i=0;i<5;i++){float f=float(i),late=clamp(k*1.45-(i<4?abs(f-1.)*.13:.16),0.,1.),up=late*late*(3.-2.*late),g=sin(uT*.8+f*1.7)*1.5;vec2 A,B,C,E;
  if(i<4){float Y=170.-f*29.;A=vec2(135.,Y-4.);B=vec2(mix(150.,26.-5.*f,up),Y+9.+g);C=vec2(mix(140.,-42.+8.*abs(f-1.),up),Y-3.+g);E=C+vec2(-17.,-13.);}else{A=vec2(-140.,20.);B=vec2(mix(-150.,-62.,up),44.);C=vec2(mix(-140.,-30.,up),72.+g);E=C+vec2(15.,15.);}
  float h1,h2,h3,d1=bone(p,A,B,12.,12.5,h1),d2=bone(p,B,C,12.5,10.,h2),d3=bone(p,C,E,8.,.6,h3),m=min(min(d1,d2),min(d3,min(length(p-B)-15.,length(p-C)-11.8)));
  if(m<D){D=m;vec2 n=normalize(C-B+1e-3);at=vec2(dot(p-B,vec2(-n.y,n.x))/14.,dot(p-B,n)/16.+f*7.);if(d3<min(d1,d2))at.y=-90.;}}
 shutOut=smoothstep(1.,-.4,D);if(D>0.)return c*(1.-.4*k*exp(-D*.12));float crease=pow(1.-abs(vn(vec2(at.x*.7,at.y*2.6))*2.-1.),5.),n=fbm(vec2(at.x*2.,at.y*4.)),lip=smoothstep(-3.5,-.3,D)*smoothstep(-.2,.9,at.x),round1=smoothstep(-.9,.9,at.x);if(at.y<-80.)return uHazeIn*.01;
 return (uHazeIn*(.014+.13*round1*n)*(1.-.75*crease)+uHazeIn*lip*(.35+.65*n)*.8)*(1.-.6*smoothstep(.75,1.,k));}
vec3 skyc(vec2 p){ // the light beyond, slowly marbling
 if(uSkyLens.x>0.)return abyss(p);
 float r=length((p-uWin)*vec2(1.,.85));vec3 c=mix(uHazeIn,uHazeOut,smoothstep(0.,mix(105.,220.,uSky),r));
 vec2 q=swirl(p*mix(.012,.0085,uSky),uT*.09);float m=fbm(q*1.6+vec2(uT*.015,0)),b=.5+.5*sin(m*22.+uT*.35);
 c*=.1+.62*m;c+=uSky*(mix(uVeinA,uVeinB,m)*pow(b,3.)*.3*smoothstep(20.,150.,p.y)+uHazeOut*b*.35);c*=1.-.35*(1.-uSky)*b*smoothstep(10.,70.,r);if(uOutside.x>0.)c=fingers(p,c);return c;}
vec3 shade(vec4 g0,vec4 g1,vec4 g2,vec2 p,float live,float k0){
 vec3 n=vec3(g0.xy*uRelief,0.);float l=length(n.xy);if(l>.985)n.xy*=.985/l;n.z=sqrt(max(.03,1.-dot(n.xy,n.xy)));vec3 P=vec3(p,g0.z),al=g1.rgb*g1.rgb,V=vec3(0,0,1);float ao=g2.y,gl=g1.a*uWet;
 vec4 s0=texture(uL0,uv),s1=texture(uL1,uv);float sh[8]=float[8](s0.x,s0.y,s0.z,s0.w,s1.x,s1.y,s1.z,s1.w);
 vec3 df=uAmbC*uAmb*(.35+.65*n.y*.5+.3)*(.3+.7*ao),sp=vec3(0);float dz=bayer(floor(uv*uGrid*vec2(uRes.x/uRes.y,1.)))-.5;
 for(int i=0;i<8;i++){if(uLC[i].w<=0.)continue;vec3 L=uLP[i].xyz-P;float d=length(L),a=max(0.,1.-d/uLP[i].w);if(a<=0.)continue;a*=a;L/=d;float nl=dot(n,L);float w=max(0.,(nl+.12)/1.12);w=mix(w,(floor(w*5.+.5+dz))/5.,uCel);vec3 c=uLC[i].rgb*a*sh[i];
  df+=c*w*(.35+.65*ao);vec3 h=normalize(L+V);float s=pow(max(0.,dot(n,h)),mix(9.,52.,clamp(gl,0.,1.)));if(L.z<.1)s=pow(max(0.,nl),3.)*pow(1.-n.z,1.5)*2.2;s=mix(s,step(.42+dz*.3,s)*.75,uCel*.7);sp+=c*s*gl*ao;}
 vec3 c=al*df*2.1+sp*.55*mix(vec3(1),film(n.z*1.1+g2.w*2.+uT*.04)*1.7,uIrid);
 // veins of light creep along the grain of every surface
 float ph=g2.w*13.-uT*uFlowSpeed*.22,band=pow(.5+.5*cos(6.283*ph),60.)*(1.-.8*ao);float gate=smoothstep(.5,.85,vn(p*.021+vec2(uT*.11,-uT*.08)));
 if(uSkyLens.x<=0.)c+=trip(g2.w*2.+uT*.05)*band*gate*uFlow*k0*.5*(.25+.75*pow(.5+.5*sin(p.y*.09+p.x*.03+uT*1.6),3.));
 float em=g2.x;c+=em*(k0<.5?vec3(.09,.8,1.):uFire)*(live>.5?(.75+.35*sin(uT*2.2+g2.w*30.)+uBeat*.9):1.1)*mix(.55,2.6,smoothstep(.5,1.,em));c+=(uHurt*.35)*live*.5*uFire*(1.-n.z);
 return c;}
// A cold key that follows the player everywhere, so armour stays steel and bone stays bone in any place.
vec3 heroLight(vec4 g0,vec4 g1,vec4 g2){vec3 n=vec3(g0.xy,sqrt(max(.03,1.-dot(g0.xy,g0.xy)))),al=g1.rgb*g1.rgb,L=normalize(vec3(-.38,.74,.56));float d=max(0.,dot(n,L)),s=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),34.)*g1.a;d=mix(d,floor(d*4.+.5)/4.,uCel);
 return (1.-step(.25,g2.x))*(al*(vec3(.92,1.,1.08)*d*1.02+vec3(.07,.08,.14))+vec3(.8,.92,1.)*s*.42)*(.3+.7*g2.y)*uHeroLight;}
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw;vec4 l2=texture(uL2,uv);ivec2 I=ivec2(gl_FragCoord.xy);vec4 w0=texelFetch(uW0,I,0);
 // The storm is only worked out where nothing stands in front of it.
 bool open=uSkyLens.x>0.;vec3 veil=open?gloom(p):vec3(0),sky=open&&w0.a>.5?veil:skyc(p),c=sky;if(!open)veil=sky;
 if(w0.a>.5){vec4 g2=texelFetch(uW2,I,0);if(uMind.w>0.&&g2.z<.06){vec4 b=texelFetch(uW1,I,0);c=b.rgb*b.rgb*(1.+g2.w*1.6);}else c=shade(w0,texelFetch(uW1,I,0),g2,p,0.,1.);if(uSkyLens.x>0.){vec4 b=texelFetch(uW1,I,0);c+=burn(w0,b.rgb*b.rgb,g2,b.a,l2.a,p);};float dep=max(0.,-w0.z);float h=1.-exp(-dep*uHaze*.0026);h*=.55+.45*smoothstep(250.,20.,p.y);c=mix(c,veil*(.55+.45*g2.y),clamp(h,0.,.97));}
 // smoke behind the creature
 vec2 sq=swirl(vec2((p.x+uAlong.x*.4)*.016-uT*.045,p.y*.034),uT*.13);float sm=fbm(sq*1.5),low=smoothstep(uGround+95.,uGround-8.,p.y);vec3 lit=uSmokeC*(.3+.5*l2.a)+l2.rgb*.55;
 bool front=w0.z>10.&&w0.a>.5;if(!front)c=mix(c,lit,clamp(smoothstep(.32,.85,sm)*low*uSmoke*.8,0.,.9));
 vec4 s0=texelFetch(uS0,I,0);float cov=0.;if(s0.a>.5&&!front){vec4 g2=texelFetch(uS2,I,0);vec3 k=shade(s0,texelFetch(uS1,I,0),g2,p,1.,1.);k=mix(k,veil,clamp(uHaze*.07*(1.-g2.x),0.,.4));k=mix(k,veil,(1.-exp(min(0.,s0.z+100.)*uHaze*.006))*(1.-.6*g2.x));// the fighting space stays quiet, so the hero and the shots stand out
  float q=uCalm*smoothstep(uGround+88.,uGround+4.,p.y);k=mix(k,mix(vec3(lum(k)),k,.6)*.5+sky*.1,q*(1.-.8*g2.x));c=k;cov=1.;}
 float s2=fbm(swirl(vec2(p.x*.021+uT*.07,p.y*.05+3.),-uT*.11)*1.4);if(!front)c=mix(c,lit*.85,clamp(smoothstep(.4,.9,s2)*smoothstep(uGround+48.,uGround-4.,p.y)*uSmoke*.75,0.,.8));
 vec4 h0=texelFetch(uH0,I,0);if(h0.a>.5){c=shade(h0,texelFetch(uH1,I,0),texelFetch(uH2,I,0),p,0.,0.);c=c*.8+heroLight(h0,texelFetch(uH1,I,0),texelFetch(uH2,I,0));
  // a hard rim keeps the player readable against anything
  float e=1.;for(int i=0;i<4;i++){ivec2 q=I+ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*int(ceil(uRes.y/uGrid*.5));e=min(e,texelFetch(uH0,q,0).a);}c+=(1.-e)*uRim*vec3(.3,.46,.56)*(1.-min(1.,lum(c)*2.))*(.25+.75*smoothstep(-.2,.5,h0.y));cov=1.;}
 c+=l2.rgb*uScat*.32*(1.-.72*cov);if(uTrip.x>=0.||uMind.w>0.);else if(uSkyLens.x>0.){float a=sunAngle(p),R=uSkyLens.w;c+=mix(uHazeOut,uHazeIn,.75)*uHazeIn*l2.a*uShafts*(1.-.8*cov)*(w0.a>.5?.03*exp(-a*2.):.5*smoothstep(R*.98,R*1.05,a)*exp(-a*1.5));}else c+=uHazeIn*l2.a*uShafts*(1.-.7*cov)*(1.-.93*shutOut*(1.-cov)*smoothstep(-300.,-420.,w0.a>.5?w0.z:-900.));
 // foreground growth, nearly black, catching only edges of light
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid);vec2 fp=uView.xy+(((floor(uv*g)+.5)/g)*2.-1.)*uView.zw;fp.x+=sin(fp.y*.03+uT*.4)*1.6;vec2 fu=vec2((fp.x-uView.x)/uView.z*.5+.5+uCam.x*.0011*sign(uv.x-.5)*0.,(fp.y-uView.y)/uView.w*.5+.5);fu=(fu-vec2(.5,.45))*(vec2(.66,.74)-uOpen*vec2(.12,.2))+vec2(.5,.45);fu.x+=uCam.x*.0007;
 vec4 f0=texture(uF0,fu);if(f0.a>.5&&uFrame>0.){vec4 f1=texture(uF1,fu),f2=texture(uF2,fu);vec2 n=f0.xy/f0.a;vec3 k=f1.rgb*f1.rgb*uAmbC*uAmb*.12;float side=max(0.,-n.x*sign(uv.x-.5));k+=(l2.rgb*1.2+uHazeIn*.12)*pow(side,1.6)*f2.y*(.3+f1.a*.6);k+=trip(f2.w*2.)*pow(.5+.5*cos(6.283*(f2.w*11.-uT*uFlowSpeed*.16)),30.)*(1.-f2.y)*smoothstep(.5,.8,vn(fp*.02+uT*.1))*uFlow*.12;c=mix(c,k,uFrame);cov*=1.-uFrame;}
 o=vec4(max(c,0.),cov);
}
