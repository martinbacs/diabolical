#include "kit.glsl"
// A cathedral grown instead of built. uPiece 0: the nave, 1: the ledge you fight on, 2: what frames the view.
uniform int uPiece;uniform float uRuin,uFlesh;
float spine(vec3 p,float s){ // along y, processes toward -z
 float id=round(p.y/s);vec3 v=vec3(abs(p.x),p.y-id*s,p.z)/s;float d=ell(v,vec3(.62,.36,.55));d=smin(d,cone(v,vec3(.3,0,0),vec3(1.25,.25,.1),.22,.06),.2);d=smin(d,cone(v,vec3(0,0,-.3),vec3(0,-.4,-1.25),.2,.05),.2);d=smin(d,length(v.xz)-.3,.15);return d*s*.85;}
vec2 nave(vec3 p){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 float cell=clamp(round((p.z-2.)/4.2),0.,4.);vec3 c=vec3(q.x,p.y,p.z-2.-cell*4.2);float hh=h11(cell*7.+sx*3.+9.);
 // floor: tendons running toward the altar, crossed by vertebrae
 float fx=abs(fract(p.x/.62+.5)-.5)*.62;float fl=p.y-.1*sqrt(max(0.,1.-pow(fx/.31,2.)))-.03*sin(p.z*9.+floor(p.x/.62+.5)*2.);fl-=.45*smoothstep(3.,6.5,q.x)+.1*fbm(p.xz*1.3);
 vec2 r=vec2(fl*.7,STONE);
 // pillars: twisted bundles that flare into the vault
 {vec3 k=c-vec3(4.3+.25*sin(p.y*.5+hh*6.),0,0);float fr=.36+.42*exp(-p.y*.9)+.05*sin(p.y*2.3+hh*9.)+.32*smoothstep(3.6,6.2,p.y);float a=atan(k.z,k.x)+p.y*.22*sx+hh*6.;float n=9.,s=2.*PI/n;float ai=round(a/s);float aa=a-ai*s;float rr=length(k.xz);vec2 e=vec2(rr*cos(aa)-fr,rr*sin(aa));float tr=fr*.36;float ring=mod(ai,3.)<.5?.15*abs(sin(p.y*17.)):.04*sin(p.y*7.+ai);
  float d=length(e)-tr*(1.-ring);d=min(d,rr-fr);d=max(d,p.y-6.6-uRuin*(-3.6+3.4*hh+.5*sin(k.x*7.)+.3*sin(k.z*9.)));r=SU(r,vec2(d*.62,mod(ai,3.)<.5?CABLE:mix(BONE,SINEW,step(.5,uFlesh))),.12);
  vec3 sp=k-vec3(-fr-.18,0,-.18);sp.xz=rot(-.75)*sp.xz;float ss=spine(sp,.4);ss=max(ss,p.y-6.2+uRuin*(3.2-3.*hh));r=SU(r,vec2(ss,BONE),.09);
  // hollow faces of bone in the pillars
  vec3 f=k-vec3(-.12,2.35+.5*hh,-fr-.12);f.x=abs(f.x);float fc=ell(f,vec3(.3,.66,.24));fc=smax(fc,-ell(f-vec3(.14,.06,-.2),vec3(.09,.16,.16)),.05);fc=smax(fc,-ell(f-vec3(0,-.34,-.2),vec3(.1,.27,.18)),.05);fc=smax(fc,-ell(f-vec3(0,-.08,-.24),vec3(.035,.08,.1)),.03);r=SU(r,vec2(fc*.8,BONE),.12);}
 // vault: great ribs, thin ribs between them
 if(uRuin<.5||hh>.55){vec3 k=vec3(q.x,p.y-4.4,c.z);float a=atan(k.y,k.x);float R=4.35+.5*sin(a*2.);float w=length(k.xy)-R;float th=.2+.07*abs(sin(a*20.));float d=length(vec2(w,k.z))-th;d=max(d,-k.y-.1);r=SU(r,vec2(d*.7,BONE),.14);
  float tz=c.z-clamp(round(c.z/.7),-3.,3.)*.7;float d2=length(vec2(w-.35,tz))-.075-.02*sin(a*34.);d2=max(d2,-k.y);if(uRuin>.5)d2=max(d2,-(sin(a*5.+cell*3.)-.2));r=SU(r,vec2(d2*.7,uFlesh>.5?SINEW:BONE),.05);
  if(uRuin<.5){float sk=-(length(k.xy)-R-.62-.12*fbm3(p*1.4))*.8;r=U(r,vec2(max(sk,-k.y),SINEW));}}
 // side walls of pipe and rib
 {float wx=q.x-6.1-.25*sin(p.y*.6+cell);float id=round(p.z/.46);float z=p.z-id*.46;float d=length(vec2(wx,z))-.21*(1.-.12*abs(sin(p.y*(9.+4.*h11(id)))));float hr=length(vec2(wx+.12,p.y-round(p.y/1.1)*1.1-.1*sin(p.z*1.4)))-.08;d=smin(d,hr,.07);d=max(d,p.y-7.+uRuin*(3.6+2.*sin(p.z*.9)+.6*sin(p.z*3.)));r=SU(r,vec2(d*.7,CABLE),.08);}
 // slack cables across the nave
 for(int i=0;i<4;i++){float f=float(i),z=3.2+f*3.1,h=5.7-.45*f+.4*sin(f*3.);float y=h-.9*(1.-pow(q.x/4.6,2.))*(.6+.5*h11(f+3.))-.0;float d=length(vec2(p.y-y,p.z-z-.3*sin(p.x+f)))-.045-.01*abs(sin(p.x*22.));d=max(d,q.x-4.6);r=U(r,vec2(d*.7,CABLE));}
 // altar window: a wheel of ribs
 {vec3 k=p-vec3(0,5.1,20.);float rr=length(k.xy),a=atan(k.y,k.x);float R1=4.3;float d=length(vec2(rr-R1,k.z))-.42-.07*abs(sin(a*24.));float s=2.*PI/18.;float ai=round(a/s);vec2 e=rot(ai*s)*k.xy;float sw=.35*sin(rr*1.4);float sp=length(vec2(abs(e.y-sw*.4),k.z))-.075-.07*abs(sin(rr*5.));sp=max(sp,rr-R1);sp=max(sp,1.-rr);d=smin(d,sp,.12);d=smin(d,length(vec2(rr-1.15,k.z))-.2,.1);d=smin(d,length(vec2(rr-2.7,k.z))-.1,.1);if(uRuin>.5)d=max(d,k.y-1.+k.x*.8+.5*sin(k.x*4.));r=U(r,vec2(d*.7,BONE));
  float wl=max(abs(k.z-.4)-.3,R1-rr);wl=max(wl,p.y-9.+uRuin*(5.+3.*sin(p.x*.8)));r=U(r,vec2(wl*.8+.05*fbm3(p*2.),STONE));}
 if(r.x<.12)r.x+=(fbm3(p*4.5)-.5)*.075;return r;
}
vec2 ledge(vec3 p){ // top at y=0, front face toward viewer, repeats along x
 float s=1.45;float id=round(p.x/s);vec3 c=vec3(p.x-id*s,p.yz);float hh=h11(id+31.);
 float top=max(max(abs(c.x)-.69,abs(c.z)-.9),abs(p.y+.17)-.15)-.03;top+=.04*step(.8,sin(p.x*3.+p.y*9.)*.5+.5*fbm(p.xy*4.));
 vec2 r=vec2(top*.8,STONE);
 vec3 k=vec3(p.x,p.y+.36,p.z+.88);float vr=length(k.yz)-.085*(1.-.25*abs(sin(p.x*13.)));r=SU(r,vec2(vr*.8,BONE),.03);
 // carved relief: pelvis arches with a skull nested in each
 {vec3 q=vec3(abs(c.x),p.y+.86,p.z+.8);float R=length(q.xy*vec2(1.,.92));float ar=length(vec2(R-.52,q.z))-.09-.02*sin(atan(q.y,q.x)*16.);r=SU(r,vec2(ar*.8,BONE),.05);float fc=ell(q-vec3(0,-.02,.05),vec3(.27,.46,.2));float cl=ell(q-vec3(0,-.02,-.12),vec3(.1+.03*sin(id*2.),.37,.2));fc=smax(fc,-cl,.05);r=SU(r,vec2(fc*.8,SINEW),.05);
  // a sealed mouth, stitched shut with its own teeth
  float n=clamp(round(q.y/.075),-4.,4.);vec3 t=vec3(c.x*(mod(n,2.)<.5?1.:-1.),q.y-n*.075+.02,q.z);r=U(r,vec2(cone(t,vec3(.13,.012,-.05),vec3(-.05,-.015,-.13),.028,.004),TOOTH));}
 float back=max(p.y+.3,-(p.z+.62))+.0;back+=.12*fbm3(p*vec3(3.,1.,3.));r=SU(r,vec2(back*.7,SINEW),.1);
 // roots and gut hanging below
 {float t=.21;float n=round(p.x/t);float x=p.x-n*t+.06*sin(p.y*2.5+n*1.7);float L=1.5+1.7*h11(n+5.);float d=length(vec2(x,p.z+.82+.06*sin(p.y*3.+n)))-.055*(1.-.2*abs(sin(p.y*(14.+n))));d=max(d,p.y+1.35);r=SU(r,vec2(d*.6,mod(n,3.)<.5?SINEW:CABLE),.05);}
 if(r.x<.1)r.x+=(fbm3(p*7.)-.5)*.05;return r;
}
vec2 frame(vec3 p){ // heavy growth at the edges of sight
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);vec2 r=vec2(9.,CABLE);
 for(int i=0;i<6;i++){float f=float(i),w=.42-.045*f;vec3 a=vec3(4.35+.1*f+.3*sx*sin(f),-3.4,.3*f),b=vec3(5.15-.33*f+.2*sin(f*3.+sx),-.6+.25*f,-.1+.2*f),c=vec3(4.3-.75*f+.3*sx,3.5,.2*f);r=SU(r,vec2(smin(hose(q,a,b,w,w*.8,17.,.16),hose(q,b,c,w*.8,w*.75,19.,.16),.15),mod(f,2.)<.5?CABLE:SINEW),.08);}
 {vec3 k=q-vec3(4.7+.4*sin(p.y*.7),0,-.45);float s=spine(k,.42);r=SU(r,vec2(s,BONE),.08);}
 {float n=round(p.x/.5);float x=p.x-n*.5;float L=.35+1.*h11(n+2.)*smoothstep(1.,4.5,abs(n*.5))+.1;float yy=3.05-p.y;float d=length(vec2(x+.12*sin(yy*2.+n),p.z-.2))-mix(.13,.0,clamp(yy/L,0.,1.))*(1.-.15*abs(sin(yy*24.)));d=max(d,yy-L);r=SU(r,vec2(d*.6,mod(n,2.)<.5?BONE:SINEW),.08);}
 if(r.x<.1)r.x+=(fbm3(p*5.)-.5)*.07;return r;
}
vec2 map(vec3 p){return uPiece==0?nave(p):uPiece==1?ledge(p):frame(p);}
#include "skin.glsl"
#include "bake.glsl"
