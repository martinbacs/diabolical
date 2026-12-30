#include "kit.glsl"
// The Pelvic Saint: a pelvis worn as a skull, hung from its own spine.
uniform int uPiece;
float disp(vec3 p,float d,float k){return d<.12?d+k*(fbm3(p*9.)-.5)*.055+k*.03*(abs(fbm3(p*vec3(5.,3.,5.)+4.)-.5)-.1):d;}
vec2 skull(vec3 p){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 float d=cone(q,vec3(0,.66,.02),vec3(0,-.22,-.16),.3,.12);
 {float y=clamp(round((p.y-.1)/.17),-1.,3.)*.17+.1;d=smin(d,ell(vec3(p.x,p.y-y,p.z+.2+.02*y),vec3(.07,.075,.17)),.05);
  vec3 h=vec3(q.x-.15-.03*y,p.y-y-.05,p.z+.26);d=smax(d,-(length(h)-.042),.03);}
 vec3 w=q-vec3(.62,.46,.02);w.xy=rot(.42)*w.xy;w.xz=rot(-.5)*w.xz;
 float wing=ell(w,vec3(.42,.68,.2));wing=smax(wing,-ell(w-vec3(-.03,.07,-.19),vec3(.35,.55,.2)),.05);
 d=smin(d,wing,.12);
 {float k=-1.;float br=sx>0.?1.:0.; vec3 a=vec3(.86,.93,.02),b=vec3(1.24,1.16,-.06),c=vec3(1.46,1.62,-.2),e=vec3(1.3,2.15,-.42);
  float an=atan(q.z+.05,q.x-1.1);float hr=.93+.07*sin(length(q.xy-a.xy)*38.);
  float h=smin(cone(q,a,b,.17*hr,.125*hr),cone(q,b,c,.125*hr,.085*hr),.05);if(br<.5)h=smin(h,cone(q,c,e,.085*hr,.008),.04);else h=smax(h,(dot(q-c,normalize(vec3(.2,1,0)))+.14+.05*sin(q.x*50.)+.04*sin(q.z*70.)),.02);
  d=smin(d,h,.09);}
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(.36+f*.13,1.02-.02*f*f,.02);d=smin(d,cone(q,a,a+vec3(.02+.06*f,.34-.05*f,-.1),.055,.006),.04);}
 vec3 c=q-vec3(.8,-.04,-.02);d=smin(d,length(c)-.2,.08);d=smax(d,-(length(c-vec3(.1,-.02,-.13))-.15),.03);
 vec3 e=q-vec3(.37,-.27,-.16);e.xy=rot(.3)*e.xy;float ring=length(vec2(length(e.xy*vec2(.82,1.25))-.23,e.z+.2*e.x))-.095;
 d=smin(d,ring,.08);d=smax(d,-ell(e,vec3(.225,.18,.6)),.05);
 d=smin(d,cone(q,vec3(.1,-.02,-.33),vec3(.78,.05,-.22),.045,.11),.07);
 d=smin(d,cone(q,vec3(0,-.3,-.24),vec3(0,-.6,-.3),.085,.06),.07);
 d=smin(d,smin(cone(q,vec3(.58,-.42,-.1),vec3(.62,-.8,-.22),.12,.085),cone(q,vec3(.62,-.8,-.22),vec3(.5,-1.24,-.42),.085,.008),.05),.08);
 d=smin(d,cone(q,vec3(.03,-.6,-.28),vec3(.52,-.5,-.14),.065,.08),.06);
 d=smax(d,-cone(q,vec3(.2,.5,-.36),vec3(.3,.02,-.42),.05,.02),.05);d=smax(d,-cone(q,vec3(.9,.7,-.2),vec3(.72,.2,-.3),.045,.02),.05);
 vec2 r=vec2(disp(p,d,1.),BONE);
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.05+f*.1,-.6+f*.025,-.29+.03*f);float L=.08+.42*pow(h11(f*7.3+sx*2.),2.)+.1*step(3.5,f);r=U(r,vec2(cone(q,a,a+vec3(.015,-L,-.07),.038,.004),TOOTH));}
 {vec3 u=q-vec3(.35,-.26,.02);r=U(r,vec2(ell(u,vec3(.026,.1,.05)),FIRE));float y=clamp(round((p.y-.1)/.17),-1.,3.)*.17+.1;vec3 h=vec3(q.x-.15-.03*y,p.y-y-.05,p.z+.2);r=U(r,vec2(length(h)-.026,FIRE));}
 for(int i=0;i<3;i++){float f=float(i);r=SU(r,vec2(muscle(q,vec3(.3+.2*f,.2-.1*f,.18),vec3(.5+.16*f,1.2,.4),.05,.03,.07,8.),SINEW),.04);}
 return r;
}
vec2 jaw(vec3 p){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 float d=cone(q,vec3(.68,.42,.06),vec3(.62,-.02,.0),.07,.11);d=smin(d,cone(q,vec3(.62,-.02,.0),vec3(.34,-.36,-.22),.11,.1),.08);d=smin(d,cone(q,vec3(.34,-.36,-.22),vec3(0,-.5,-.34),.1,.12),.08);
 d=smin(d,cone(q,vec3(.0,-.5,-.36),vec3(.0,-.88,-.42),.09,.01),.07);d=smin(d,cone(q,vec3(.22,-.44,-.28),vec3(.28,-.72,-.36),.06,.008),.05);d=smin(d,cone(q,vec3(.46,-.26,-.14),vec3(.58,-.5,-.2),.06,.008),.05);
 vec2 r=vec2(disp(p,d,1.),BONE);
 for(int i=0;i<6;i++){float f=float(i),k=f/5.;vec3 a=mix(vec3(.05,-.42,-.36),vec3(.55,-.06,-.04),k);float L=.08+.38*pow(h11(f*5.7+sx*3.),1.6);r=U(r,vec2(cone(q,a,a+vec3(-.01,L,-.05),.036,.004),TOOTH));}
 for(int i=0;i<3;i++){float f=float(i);r=SU(r,vec2(muscle(q,vec3(.52-.1*f,-.05-.1*f,.08),vec3(.56-.13*f,.62,.16),.04,.022,.04,7.),SINEW),.03);}
 // a tongue that is a throat
 float s=hose(p,vec3(0,.25,.25),vec3(.04,-.3,-.1),.17,.1,9.,.16);r=U(r,vec2(s,SINEW));
 return r;
}
vec2 body(vec3 p){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 // hanging spine
 float zc=.42+.12*sin(p.y*.8);float id=round(p.y/.27);float y=p.y-id*.27;vec3 v=vec3(q.x,y,p.z-zc);
 float d=ell(v,vec3(.25,.115,.23));d=smin(d,cone(v,vec3(.1,0,0),vec3(.46,.07,.06),.075,.025),.06);d=smin(d,cone(v,vec3(0,0,-.1),vec3(0,-.11,-.4),.07,.018),.05);d=smin(d,length(v.xz)-.13,.05);
 vec2 r=vec2(d,BONE);
 // ribs opened like a gate
 {float yy=p.y+.15;float a=atan(-(p.z-.3),q.x);float R=1.05-.12*yy*yy+.09*sx*sin(yy*2.);float yr=yy+.34*(a+.4)-.0;float n=clamp(round(yr/.33),-3.,4.);float ry=yr-n*.33;float ln=length(vec2(q.x*(.92),(p.z-.3)*1.15));float th=.058*(1.1-.35*a);
  float rib=length(vec2(ln-R*(1.-.03*n*n*.6),ry))-th*(1.+.12*sin(a*30.));rib=smax(rib,a-1.12-.12*sin(n*2.3+sx),.05);r=SU(r,vec2(rib*.72,BONE),.07);}
 // shoulders
 float sh=muscle(q,vec3(.1,1.32,.32),vec3(1.5,1.12,.12),.3,.26,.24,16.);sh=smin(sh,muscle(q,vec3(.15,2.1,.4),vec3(1.4,1.2,.15),.14,.13,.16,10.),.12);sh=smin(sh,muscle(q,vec3(.3,.7,.0),vec3(1.42,1.08,.08),.12,.17,.16,12.),.1);
 r=SU(r,vec2(sh,SINEW),.08);
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.5+f*.25,1.42-.05*f,.2);r=SU(r,vec2(cone(q,a,a+vec3(.12+.08*f,.55-.07*f+.15*sin(f*4.+sx),.05),.1,.006),BONE),.07);}
 // the furnace it carries where a child would be
 {vec3 c=p-vec3(0,-.42,.12);float b=ell(c,vec3(.52,.66,.42));float k=fbm3(p*4.);b+=.05*sin(c.y*17.+5.*k)*.6;float cr=abs(vn3(p*4.2)-.5);r=SU(r,vec2(b*.8,cr<.035||length(c.xy*vec2(1.7,1.))<.1?FIRE:MEMB),.03);}
 // fibres across the ribs
 {float n=round(q.x/.15);float xx=q.x-n*.15+.03*sin(p.y*5.+n*2.);float zz=p.z+.25+.35*q.x*q.x-.1*sin(p.y*3.+n);float f=length(vec2(xx,zz))-.017-.012*sin(p.y*8.+n*3.);f=max(f,abs(p.y+.3)-1.15-.3*sin(n*5.));f=max(f,q.x-.85);f=max(f,.2-q.x);r=SU(r,vec2(f*.6,SINEW),.05);}
 // trunk melting into roots
 float tr=muscle(p,vec3(0,-.95,.35),vec3(0,-2.9,.4),.4,.36,.5,18.);r=SU(r,vec2(tr,SINEW),.15);
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.12+.1*f,-1.5-.12*f,.1),b=vec3(.5+.33*f,-2.35-.05*f,-.25-.1*sin(f*2.+sx)),c=vec3(.85+.5*f+.1*sx,-2.78,-.3);float w=.15-.012*f;r=SU(r,vec2(smin(hose(q,a,b,w,w*.85,13.,.13),hose(q,b,c,w*.85,.04,13.,.13),.06),mod(f,2.)<.5?CABLE:SINEW),.06);}
 // feed lines from the vault
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.3+.35*f,3.6,.5),b=vec3(.42+.3*f,2.-.12*f*f*.3,.35-.05*f),c=vec3(.3+.16*f,1.2,.0);r=U(r,vec2(min(hose(q,a,b,.065,.06,26.,.14),hose(q,b,c,.06,.05,17.,.14)),CABLE));}
 r.x=r.x<.1&&r.y!=FIRE&&r.y!=MEMB?r.x+(fbm3(p*8.)-.5)*.05:r.x;return r;
}
vec2 upper(vec3 p){ // shoulder at origin, elbow at y=-1.6
 float d=smin(length(p-vec3(0,0,.05))-.2,cone(p,vec3(0,0,0),vec3(0,-1.6,0),.1,.085),.1);d=smin(d,ell(p-vec3(0,-1.6,0),vec3(.2,.14,.15)),.08);
 d=smin(d,cone(p,vec3(-.1,-1.6,0),vec3(-.52,-1.42,.02),.1,.006),.06);vec2 r=vec2(disp(p,d,1.),BONE);
 r=SU(r,vec2(muscle(p,vec3(.1,.0,-.05),vec3(.05,-1.35,-.05),.12,.17,.04,14.),SINEW),.05);r=SU(r,vec2(muscle(p,vec3(-.14,.02,.05),vec3(-.08,-1.45,.05),.14,.13,.04,12.),SINEW),.05);
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(-.12,-.15-.3*f,0);r=SU(r,vec2(cone(p,a,a+vec3(-.34+.05*f,.16,.0),.07,.005),BONE),.05);}
 r=U(r,vec2(hose(p,vec3(.24,.1,-.05),vec3(.2,-1.5,-.12),.045,.04,24.,.16),CABLE));return r;
}
vec2 fore(vec3 p){ // elbow at origin, palm at y=-1.55, claws below
 float d=cone(p,vec3(-.09,0,0),vec3(-.05,-1.5,0),.095,.05);d=smin(d,cone(p,vec3(.1,-.05,.02),vec3(.07,-1.5,0),.07,.075),.02);
 vec2 r=vec2(disp(p,d,1.),BONE);r=SU(r,vec2(muscle(p,vec3(.02,-.05,-.08),vec3(.0,-1.2,-.07),.09,.12,.025,12.),SINEW),.04);
 for(int i=0;i<4;i++){float f=float(i);r=U(r,vec2(cone(p,vec3(-.1+.07*f,-.5,-.1),vec3(-.12+.085*f,-1.6,-.1),.016,.014),SINEW));}
 float h=ell(p-vec3(0,-1.6,0),vec3(.2,.16,.1));r=SU(r,vec2(h,BONE),.06);
 for(int i=0;i<5;i++){float f=float(i),a=(f-2.)*.42;vec2 u=vec2(sin(a),-cos(a));vec3 k0=vec3(u.x*.14,-1.62+u.y*.1,0),k1=k0+vec3(u*.36+vec2(u.x*.12,.1),-.16),k2=k1+vec3(u.x*.22,-.3,-.05),k3=k2+vec3(u.x*.02,-.33,.06);
  float g=smin(cone(p,k0,k1,.06,.05),length(p-k1)-.068,.03);g=smin(g,cone(p,k1,k2,.052,.038),.03);r=SU(r,vec2(g,BONE),.03);r=U(r,vec2(cone(p,k2,k3,.045,.003),CABLE));}
 return r;
}
vec2 map(vec3 p){return uPiece==0?body(p):uPiece==1?skull(p):uPiece==2?jaw(p):uPiece==3?upper(p):fore(p);}
#include "skin.glsl"
#include "bake.glsl"
