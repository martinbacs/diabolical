#include "kit.glsl"
// The Saint's children. Every organ does another organ's job. All face right (+x).
// 0 husk: runs. 1 wing and 2 moth: a hand-winged lung. 3 stalk and 4 petal: a throat that spits. 5 cocoon. 6 lobe: half of a lung in the road.
uniform int uPiece;
vec2 husk(vec3 p){ // a ribcage that learned to run; its open end is the mouth. Drawn small, so it has few and large parts: jaws, one eye, two ribs, three spines
 // the body: one smooth wedge, heavy at the shoulders and thin at the back
 vec2 r=vec2(smin(ell(p-vec3(.12,.1,.05),vec3(.56,.4,.36)),cone(p,vec3(0,.1,.05),vec3(-1.05,.0,.1),.34,.1),.2),CABLE); // black behind, so that the eye goes to the head
 for(int i=0;i<2;i++){float f=float(i),x=p.x+.34-.42*f+.16*(p.y-.1),R=.35+.05*f;float rib=length(vec2(length(p.yz-vec2(.08,.05))-R,x))-.085;rib=smax(rib,-(p.y+.34),.05);r=SU(r,vec2(rib*.75,BONE),.03);}
 for(int i=0;i<3;i++){float f=float(i);vec3 k=vec3(-.6+.38*f,.34+.1*f,.05);r=SU(r,vec2(cone(p,k,k+vec3(-.3,.34+.05*f,0),.1,.008),f>1.?BONE:CABLE),.04);}
 // the head: a skull that is mostly jaw, split wide
 float h=smin(ell(p-vec3(.66,.36,-.05),vec3(.33,.27,.3)),cone(p,vec3(.72,.4,-.08),vec3(1.32,.62,-.08),.2,.09),.12);
 h=smin(h,cone(p,vec3(.62,.05,-.05),vec3(1.2,-.3,-.08),.17,.08),.1);h=smin(h,cone(p,vec3(.55,.56,-.05),vec3(.1,.95,.0),.12,.01),.06);
 h=smax(h,-ell(p-vec3(.74,.46,-.36),vec3(.13,.11,.16)),.03);r=SU(r,vec2(h,BONE),.03);
 for(int i=0;i<3;i++){float f=float(i);vec3 a=vec3(.88+.19*f,.36+.07*f,-.14),c=vec3(.86+.16*f,-.02-.1*f,-.14);r=U(r,vec2(cone(p,a,a+vec3(.03,-.24-.03*f,0),.065,.006),TOOTH));if(i>0)r=U(r,vec2(cone(p,c,c+vec3(.06,.2,0),.055,.006),TOOTH));}
 r=U(r,vec2(ell(p-vec3(.75,.46,-.24),vec3(.07,.06,.05)),FIRE));r=U(r,vec2(ell(p-vec3(.66,.14,-.02),vec3(.16,.12,.16)),FIRE));
 if(r.x<.06&&r.y!=FIRE)r.x+=(fbm3(p*4.)-.5)*.03;return r;
}
vec2 wing(vec3 p){ // shoulder at the origin, a flayed hand opening to +x and up
 vec2 r=vec2(cone(p,vec3(0),vec3(.62,.34,0),.075,.055),BONE);float m=9.;vec2 w=vec2(.62,.34);
 for(int i=0;i<4;i++){float f=float(i),a=1.15-.62*f;vec2 d=vec2(cos(a),sin(a));vec3 k0=vec3(w,0),k1=vec3(w+d*.55,-.06),k2=k1+vec3(d*.5+vec2(.1,-.16),.05),k3=k2+vec3(d*.3+vec2(.02,-.24),0);float g=smin(cone(p,k0,k1,.045,.035),length(p-k1)-.05,.02);g=smin(g,cone(p,k1,k2,.035,.025),.02);g=smin(g,cone(p,k2,k3,.025,.003),.02);r=SU(r,vec2(g,BONE),.02);}
 {vec2 c=p.xy-w;float an=atan(c.y,c.x),l=length(c),ph=(an+.75)/.62,sc=abs(fract(ph)-.5)*2.;float L=.62+.62*pow(sc,1.6)+.05*sin(l*30.);float d=max(max(abs(p.z)-.012,l-L),max(-an-.75,an-1.2));r=SU(r,vec2(d*.6,MEMB),.03);
  vec2 e=p.xy-vec2(.3,.0);float in2=max(max(abs(p.z)-.012,dot(p.xy-vec2(0,.05),normalize(vec2(-.34,.62)))-.03),length(e*vec2(.9,1.3))-.42);r=SU(r,vec2(in2*.6,MEMB),.03);}
 r=U(r,vec2(muscle(p,vec3(.03,-.03,-.05),vec3(.55,.28,-.04),.05,.08,.02,8.),SINEW));return r;
}
vec2 moth(vec3 p){ // two lungs, a windpipe for a tail, a beak of teeth
 vec3 q=vec3(p.x,p.y,abs(p.z));vec2 r=vec2(ell(p-vec3(0,.02,-.12),vec3(.42,.3,.26))-.03*fbm3(p*8.),SINEW);r=SU(r,vec2(ell(p-vec3(-.1,.16,.14),vec3(.4,.26,.22)),MEMB),.05);
 r=SU(r,vec2(hose(p,vec3(-.3,.0,0),vec3(-.72,-.2,0),.11,.08,9.,.2),CABLE),.06);r=SU(r,vec2(hose(p,vec3(-.72,-.2,0),vec3(-1.12,-.62,0),.08,.015,11.,.2),CABLE),.05);
 {vec3 c=p-vec3(.46,.02,-.02);c.xy=rot(.25)*c.xy;float d=ell(c,vec3(.3,.24,.22));d=smin(d,cone(c,vec3(.12,.1,0),vec3(.68,-.02,0),.11,.02),.08);d=smin(d,cone(c,vec3(.08,-.12,0),vec3(.5,-.3,0),.08,.012),.06);d=smax(d,-ell(c-vec3(.05,.07,-.2),vec3(.11,.09,.12)),.03);d=smin(d,cone(c,vec3(-.1,.18,0),vec3(-.5,.5,0),.08,.006),.05);d=smin(d,cone(c,vec3(.02,.2,0),vec3(-.12,.62,0),.06,.005),.05);r=SU(r,vec2(d,BONE),.03);r=U(r,vec2(ell(c-vec3(.05,.06,-.12),vec3(.06,.05,.05)),FIRE));
  for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.2+.09*f,.06-.018*f,-.05);r=U(r,vec2(cone(c,a,a+vec3(.02,-.17-.05*sin(f*4.),0),.024,.003),TOOTH));}}
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(.18-.16*f,-.2,-.12);r=SU(r,vec2(cone(p,a,a+vec3(-.12,-.42-.1*sin(f*3.),0),.04,.004),BONE),.03);}
 if(r.x<.08&&r.y!=FIRE)r.x+=(fbm3(p*10.)-.5)*.035;return r;
}
vec2 stalk(vec3 p){ // floor at y=0, throat opens upward at y=1.15
 float x=p.x+.1*sin(p.y*2.4);vec3 u=vec3(x,p.yz);vec2 r=vec2(hose(u,vec3(0,-.2,0),vec3(0,1.1,0),.3,.27,8.,.14),SINEW);r=SU(r,vec2(ell(u-vec3(0,.2,0),vec3(.5,.42,.4)),SINEW),.12);
 r=SU(r,vec2(length(vec2(length(u.xz)-.29,u.y-1.12))-.075,BONE),.05);r=U(r,vec2(ell(u-vec3(0,1.1,0),vec3(.22,.09,.22)),FIRE));
 for(int i=0;i<6;i++){float f=float(i),a=f*1.047+.4;vec3 d=vec3(cos(a),0,sin(a));r=SU(r,vec2(smin(cone(p,d*.3+vec3(0,.35,0),d*.75+vec3(0,.05,0),.11,.08),cone(p,d*.75+vec3(0,.05,0),d*1.15+vec3(0,-.12,0),.08,.02),.05),mod(f,2.)<.5?CABLE:SINEW),.06);r=SU(r,vec2(cone(u,vec3(d.x*.27,.45+.1*f,d.z*.27),vec3(d.x*.6,.62+.1*f,d.z*.6),.05,.004),BONE),.04);}
 if(r.x<.08&&r.y!=FIRE)r.x+=(fbm3(p*9.)-.5)*.045;return r;
}
vec2 petal(vec3 p){ // half of a lidless mouth, hinged at the origin, closing over +y
 vec3 c=p-vec3(.02,.42,0);float d=ell(c,vec3(.36,.52,.4));d=smax(d,-ell(c-vec3(-.2,-.04,0),vec3(.4,.5,.36)),.05);vec2 r=vec2(d,BONE);r=SU(r,vec2(ell(c-vec3(.12,-.2,0),vec3(.2,.32,.3)),SINEW),.06);
 for(int i=0;i<6;i++){float f=float(i);float t=f/5.;vec3 a=vec3(.2-.2*t*t,.22+.68*t,-.2+.08*t);r=U(r,vec2(cone(p,a,a+vec3(-.34+.1*t,.08,-.02),.035,.004),TOOTH));}
 for(int i=0;i<3;i++){float f=float(i);vec3 a=vec3(.33-.03*f,.3+.22*f,-.05);r=SU(r,vec2(cone(p,a,a+vec3(.3-.06*f,.2,0),.055,.005),BONE),.04);}
 if(r.x<.08)r.x+=(fbm3(p*10.)-.5)*.035;return r;
}
vec2 cocoon(vec3 p){ // hangs from the origin; something is folded inside
 vec3 c=p-vec3(0,-1.05,0);float d=ell(c,vec3(.44+.05*sin(p.y*4.),.86,.42));float n=.03*sin(p.y*21.+3.*fbm3(p*4.));vec2 r=vec2(d+n,MEMB);r=SU(r,vec2(hose(p,vec3(0,.2,0),vec3(0,-.3,0),.07,.13,9.,.2),CABLE),.08);
 for(int i=0;i<5;i++){float f=float(i);float a=f*1.25+p.y*1.2;vec3 q=vec3(cos(a),0,sin(a))*(.44*sqrt(max(.02,1.-c.y*c.y/.8)));r=SU(r,vec2((length(vec2(c.x-q.x,c.z-q.z))-.035)*.6+max(0.,abs(c.y)-.85),SINEW),.05);}
 {vec3 u=c-vec3(.08,.3,-.28);u.x=abs(u.x);float f=ell(u,vec3(.17,.21,.16));f=smax(f,-ell(u-vec3(.065,.0,-.14),vec3(.05,.055,.08)),.02);r=SU(r,vec2(f,BONE),.05);}
 for(int i=0;i<3;i++){float f=float(i);r=SU(r,vec2(cone(c,vec3(-.26+.2*f,-.05-.1*f,-.32),vec3(-.05+.15*f,-.5,-.3),.045,.02),BONE),.06);}
 r=U(r,vec2(cone(c,vec3(0,-.8,0),vec3(.03,-1.12,0),.07,.004),SINEW));return r;
}
vec2 lobe(vec3 p){ // half of a lung that grows out of the road, with half the windpipe; its mirror image completes it
 vec3 c=p-vec3(.60,.50,0);float d=ell(c,vec3(.60,.50,.52));d=smin(d,ell(c-vec3(-.12,.26,-.05),vec3(.44,.30,.42)),.14);d=smin(d,ell(c-vec3(.20,-.26,-.02),vec3(.46,.30,.46)),.12);
 // two deep clefts between its lobes, and a wet skin of branching vessels
 {float a=c.y-.10+.32*c.x+.03*sin(c.x*17.),b=c.y+.24-.22*c.x+.03*sin(c.x*13.+2.);d+=.07*exp(-a*a*420.)+.055*exp(-b*b*420.);}d-=.035*fbm3(c*vec3(5.,6.,5.));
 vec2 r=vec2(d,MEMB);{float v=9.;for(int i=0;i<5;i++){float f=float(i),y=.34-.17*f;vec3 a=vec3(-.52,.12,-.42),b=vec3(.22+.1*sin(f*2.),y,-.50+.12*abs(y)),e=vec3(.50,y*1.25-.04,-.22);v=smin(v,cone(c,a,b,.05,.026),.03);v=smin(v,cone(c,b,e,.026,.008),.03);}r=SU(r,vec2(v,SINEW),.035);}
 // the windpipe, ringed, with a soft lip: nothing sharp where he lands
 r=SU(r,vec2(hose(p,vec3(0,-.3,-.12),vec3(0,.98,-.14),.17,.15,8.,.2),CABLE),.05);r=SU(r,vec2(length(vec2(length((p-vec3(0,1.,-.14)).xz)-.16,p.y-1.))-.075,SINEW),.05);r=SU(r,vec2(hose(p,vec3(.05,.72,-.12),vec3(.42,.62,-.36),.11,.05,5.,.2),CABLE),.05);
 // fingers of the road hold it down
 for(int i=0;i<3;i++){float f=float(i);vec3 a=vec3(.34+.36*f,-.12,-.42+.05*f),b=vec3(.46+.40*f,.18+.03*f,-.60+.16*f),e=vec3(.34+.34*f,.46-.06*f,-.56+.12*f);r=SU(r,vec2(smin(cone(p,a,b,.085,.06),cone(p,b,e,.06,.008),.03),BONE),.03);}
 if(r.x<.08)r.x+=(fbm3(p*10.)-.5)*.03;return r;
}
vec2 map(vec3 p){return uPiece==0?husk(p):uPiece==1?wing(p):uPiece==2?moth(p):uPiece==3?stalk(p):uPiece==4?petal(p):uPiece==5?cocoon(p):lobe(p);}
#include "skin.glsl"
#include "bake.glsl"
