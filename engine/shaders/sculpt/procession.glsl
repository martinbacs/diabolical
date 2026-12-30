#include "kit.glsl"
// The road to the Saint, and what lives on it. uPiece 0: the far choir, 1: the near columns, 2: a hanging slab, 3: the gate.
// 0 and 1 repeat sideways, so everything in them is placed by cell and read from two neighbouring cells.
uniform int uPiece;
float spine(vec3 p,float s){float id=round(p.y/s);vec3 v=vec3(abs(p.x),p.y-id*s,p.z)/s;float d=ell(v,vec3(.62,.36,.55));d=smin(d,cone(v,vec3(.3,0,0),vec3(1.25,.25,.1),.22,.06),.2);d=smin(d,cone(v,vec3(0,0,-.3),vec3(0,-.4,-1.25),.2,.05),.2);d=smin(d,length(v.xz)-.3,.15);return d*s*.85;}
// A bowed colossus: horned skull, open ribs, arms that became roots. h: its own number, 0..1.
vec2 figure(vec3 p,float h,float w){
 float lean=(h-.5)*.5;p.x-=lean*smoothstep(1.,5.,p.y);float s=.86+.3*h;p/=s;float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 vec2 r=vec2(muscle(p,vec3(0,1.7,.2),vec3(0,-.6,.3),.42,.5,1.05,20.),SINEW);
 {float yy=p.y-2.55;float a=atan(-p.z,q.x),R=.86-.16*yy*yy,yr=yy+.3*(a+.4),n=clamp(round(yr/.25),-3.,3.),ry=yr-n*.25;float rib=length(vec2(length(vec2(q.x*.95,p.z*1.2))-R*(1.-.035*n*n*.6),ry))-.055*(1.2-.3*a);rib=smax(rib,a-1.2-.1*sin(n*2.+sx+h*9.),.05);r=SU(r,vec2(rib*.7,BONE),.07);}
 r=SU(r,vec2(spine((p-vec3(0,0,.35)),.24)+max(0.,p.y-4.2),BONE),.05);
 {vec3 c=p-vec3(0,1.62,-.18);r=SU(r,vec2(ell(c,vec3(.46,.5,.36))+.02*sin(c.y*19.+3.*fbm3(p*3.)),MEMB),.05);}
 float sh=smin(muscle(q,vec3(.1,3.35,.12),vec3(1.22,3.12,.05),.26,.24,.27,14.),ell(q-vec3(1.2,3.1,.02),vec3(.34,.36,.32)),.1);r=SU(r,vec2(sh,SINEW),.08);
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(.5+f*.25,3.42-.04*f,.1);r=SU(r,vec2(cone(q,a,a+vec3(.14+.1*f,.62-.1*f,.05),.09,.005),BONE),.06);}
 // arms: folded in one, reaching down in the next
 {float k=step(.5,fract(h*7.));vec3 e=mix(vec3(1.5,1.9,-.1),vec3(1.62,1.75,0),k),w=mix(vec3(.2,2.35,-.95),vec3(1.25,.35,-.25),k);float arm=smin(muscle(q,vec3(1.22,3.05,0),e,.2,.23,.12,10.),muscle(q,e,w,.13,.16,.07,10.),.06);r=SU(r,vec2(arm,SINEW),.06);
  for(int i=0;i<4;i++){float f=float(i);vec3 d=mix(vec3(-.04-.03*f,.5-.06*f,-.03),vec3((f-1.4)*.2,-.62,-.1),k);r=SU(r,vec2(cone(q,w+vec3(0,0,-.04*f),w+d,.055,.015),BONE),.04);}}
 // the bowed head, crowned with its own hip bone
 {vec3 c=p-vec3(0,4.15,-.22);c.yz=rot(-.28)*c.yz;c.xy=rot(lean*.7)*c.xy;if(w>.5&&w<1.5)c.y=-c.y-.25;if(w>1.5)c.xy=rot(.32*sx)*(c.xy-vec2(sx*.34,0));vec3 u=vec3(abs(c.x),c.yz);float d=ell(u,vec3(.42,.54,.46));d=smin(d,ell(u-vec3(0,-.42,-.12),vec3(.25,.34,.3)),.12);d=smax(d,-ell(u-vec3(.17,-.06,-.42),vec3(.115,.13,.2)),.05);d=smax(d,-ell(u-vec3(0,-.28,-.46),vec3(.05,.1,.14)),.03);
  d=smin(d,smin(cone(u,vec3(.3,.28,0),vec3(.82,.62,.0),.15,.1),cone(u,vec3(.82,.62,0),vec3(.72+.3*h,1.35+.3*h,-.1),.1,.008),.06),.08);for(int i=0;i<3;i++){float f=float(i);d=smin(d,cone(u,vec3(.08+.12*f,.45-.05*f,-.05),vec3(.1+.2*f,.95-.12*f,.0),.05,.005),.04);}
  r=SU(r,vec2(d,BONE),.04);float n=clamp(round(u.x/.075),0.,3.);r=U(r,vec2(cone(u,vec3(n*.075,-.58,-.36),vec3(n*.075,-.86-.08*h11(n+h*9.),-.38),.03,.004),TOOTH));}
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(.2+.1*f,.9-.1*f,-.1),b=vec3(.7+.24*f,.1,-.2-.1*sin(f*2.+sx)),c=vec3(1.05+.38*f,-.7,-.2);r=SU(r,vec2(smin(hose(q,a,b,.15,.12,13.,.13),hose(q,b,c,.12,.07,13.,.13),.06),mod(f,2.)<.5?CABLE:SINEW),.06);}
 r.x*=s;return r;
}
const float CELL=5.;
vec2 choir(vec3 p){
 vec2 r=vec2(p.y+.28+.12*fbm(p.xz*2.)-.2*smoothstep(.2,1.6,p.z),STONE);float b=floor(p.x/CELL);
 for(int i=0;i<2;i++){float id=b+float(i)+(fract(p.x/CELL)<.5?-1.:0.)+0.;id=b+(i==0?0.:(fract(p.x/CELL)<.5?-1.:1.));float w=mod(id,3.),h=h11(w*13.7+2.);vec3 c=p-vec3((id+.5)*CELL,0,.5*h);r=SU(r,figure(c,h,w),.1);
  // a broken spire of pipes behind each pair
  vec3 k=c-vec3(CELL*.5,0,2.1);float top=3.2+2.6*h11(w*3.+5.);float a=atan(k.z,k.x),n=round(a/.785),aa=a-n*.785,rr=length(k.xz);vec2 e=vec2(rr*cos(aa)-.42,rr*sin(aa));float d=length(e)-.17*(1.-.14*abs(sin(k.y*(11.+n))));d=max(d,k.y-top+.6*h11(n+w*9.));r=SU(r,vec2(d*.65,CABLE),.1);
  // cables from horn to horn
  for(int j=0;j<3;j++){float f=float(j),x=clamp(k.x,-CELL*.5,CELL*.5),y=4.9+.35*f-(1.-pow(x/(CELL*.5),2.))*(.9+.5*h11(w+f*3.));r=U(r,vec2((length(vec2(p.y-y,p.z-.6-.4*f))-.035-.01*abs(sin(p.x*20.)))*.6+max(0.,abs(k.x)-CELL*.5)*.7,CABLE));}}
 if(r.x<.12)r.x+=(fbm3(p*5.)-.5)*.06;return r;
}
const float COL=6.;
vec2 columns(vec3 p){
 vec2 r=vec2(9.,STONE);float b=floor(p.x/COL);
 for(int i=0;i<2;i++){float id=b+(i==0?0.:(fract(p.x/COL)<.5?-1.:1.)),w=mod(id,3.),h=h11(w*5.1+8.);vec3 k=p-vec3((id+.5)*COL+.5*(h-.5),0,0);k.x+=.16*sin(p.y*.9+h*7.);
  float fr=.3+.45*exp(-p.y*1.3)+.4*smoothstep(4.4,6.2,p.y)+.04*sin(p.y*2.3+h*9.),a=atan(k.z,k.x)+p.y*.25+h*6.,s=2.*PI/8.,ai=round(a/s),aa=a-ai*s,rr=length(k.xz);vec2 e=vec2(rr*cos(aa)-fr,rr*sin(aa));float d=length(e)-fr*.38*(1.-(mod(ai,3.)<.5?.15*abs(sin(p.y*17.)):.04*sin(p.y*7.+ai)));d=min(d,rr-fr);r=SU(r,vec2(d*.6,mod(ai,3.)<.5?CABLE:mod(ai,3.)<1.5?SINEW:BONE),.1);
  vec3 sp=k-vec3(.12*sin(h*20.),0,-fr-.12);r=SU(r,vec2(spine(sp,.36),BONE),.08);
  // faces grown into the bone
  for(int j=0;j<2;j++){float f=float(j);vec3 u=k-vec3((f-.5)*.5,1.5+2.*f+h,-fr-.1);u.xy=rot((h-.5)*.8)*u.xy;u.x=abs(u.x);float fc=ell(u,vec3(.25,.42,.22));fc=smax(fc,-ell(u-vec3(.1,.05,-.2),vec3(.075,.11,.15)),.04);fc=smax(fc,-ell(u-vec3(0,-.24,-.18),vec3(.08,.2,.16)),.04);r=SU(r,vec2(fc*.8,BONE),.1);}
  // half ribs reaching across the road
  for(int j=0;j<3;j++){float f=float(j);for(int m=0;m<2;m++){float g=m==0?1.:-1.;vec3 u=vec3(k.x*g,k.yz);float y0=3.6+.75*f,R=1.5-.2*f;vec2 c=u.xy-vec2(.1,y0-.2*f);float an=atan(c.y,c.x),l=length(c-vec2(R,0.));float an2=atan(c.y,c.x-R);float dd=length(vec2(l-R,u.z+.05))-.1*(.35+.65*smoothstep(-.1,2.4,an2))*(1.+.1*sin(an2*22.));dd=max(dd,-c.y);dd=max(dd,-(an2-.5-.4*h));r=SU(r,vec2(dd*.7,BONE),.1);}}
  // a hanging cage with someone still in it
  {vec3 u=p-vec3((id+1.)*COL+.6*(h-.5)-COL*step(1.,0.),3.3+.9*h11(w+4.),.25);if(u.x>COL*.5)u.x-=COL;float cy=length(vec2(length(u.xz)-.03,0.));float rope=max(length(u.xz)-.03,-u.y);float an3=atan(u.z,u.x),m=round(an3/.628),am=an3-m*.628,R=.34*sqrt(max(.02,1.-u.y*u.y/.72));vec2 ce=vec2(length(u.xz)*cos(am)-R,length(u.xz)*sin(am));float bars=max(length(ce)-.026,abs(u.y)-.8);float ring=length(vec2(length(u.xz)-.34*sqrt(max(.02,1.-.09/.72)),abs(u.y)-.3))-.03;float who=smin(ell(u-vec3(0,.3,0),vec3(.13,.17,.13)),muscle(u,vec3(0,.15,0),vec3(0,-.6,0),.13,.17,.05,9.),.05);r=U(r,vec2(min(rope,min(bars,ring))*.6,CABLE));r=U(r,vec2(who,SINEW));}
  // heads heaped at its feet
  for(int j=0;j<5;j++){float f=float(j);vec3 u=k-vec3((f-2.)*.42+.1*sin(f*9.+h*9.),.0+.18*h11(f+w*7.),-.55-.12*mod(f,2.));u.xy=rot(sin(f*4.+h*8.)*.6)*u.xy;u.x=abs(u.x);float fc=smin(ell(u,vec3(.22,.25,.24)),ell(u-vec3(0,-.2,-.05),vec3(.14,.17,.17)),.06);fc=smax(fc,-ell(u-vec3(.085,-.03,-.2),vec3(.06,.07,.12)),.03);r=SU(r,vec2(fc,BONE),.04);}
 }
 if(r.x<.12)r.x+=(fbm3(p*6.)-.5)*.05;return r;
}
vec2 slab(vec3 p){ // a row of vertebrae you can stand on; top at y=0
 float n=clamp(round(p.x/.42),-2.,2.);vec3 c=vec3(p.x-n*.42,p.y+.2,p.z);float d=max(max(abs(c.x)-.2,abs(c.z)-.62),abs(c.y)-.17)-.035;d=smin(d,ell(c-vec3(0,-.12,-.55),vec3(.2,.17,.18)),.06);vec2 r=vec2(d*.8,STONE);
 r=SU(r,vec2(cone(c,vec3(0,-.15,-.5),vec3(.1*n*.4,-.62-.12*h11(n+4.),-.35),.09,.008),BONE),.06);r=SU(r,vec2(hose(p,vec3(-1.05,-.36,-.42),vec3(1.05,-.36,-.42),.075,.075,17.,.2),CABLE),.04);
 vec3 q=vec3(abs(p.x),p.yz);r=SU(r,vec2(smin(cone(q,vec3(.98,-.2,-.2),vec3(1.24,.0,-.25),.14,.1),cone(q,vec3(1.24,0,-.25),vec3(1.2,.3,-.25),.1,.03),.05),BONE),.06);
 for(int i=0;i<6;i++){float f=float(i);float x=(f-2.5)*.33+.06*sin(p.y*7.+f*2.),L=.5+.55*h11(f+2.);float t=length(vec2(p.x-x,p.z+.3))-.03;r=SU(r,vec2(max(max(t,p.y+.3),-p.y-L-.2)*.6,SINEW),.05);}
 if(r.x<.1)r.x+=(fbm3(p*9.)-.5)*.035;return r;
}
vec2 gate(vec3 p){ // the way in: a pelvis the size of a church, opened. Floor at y=0
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);vec2 r=vec2(9.,BONE);
 // wall of flesh and pipe with a tall opening
 float hole=length(vec2(q.x,max(0.,p.y-1.05)*.8))-.92;float wall=max(max(p.z-.6,-p.z-.05-.1*sin(p.y*3.)),-(hole));{float n=round(p.y/.2+1.4*q.x);wall=max(wall,q.x-2.3-.5*h11(n*1.7+sx*5.));wall-=.05*abs(sin((p.y/.2+1.4*q.x)*PI));}r=U(r,vec2(wall*.6,SINEW));
 for(int i=0;i<5;i++){float f=float(i);vec3 a=vec3(1.05+.32*f,-.3,-.1-.05*f),b=vec3(1.25+.34*f+.1*sin(f*3.+sx),2.2+.2*f,-.25),c=vec3(.5+.42*f,4.7+.3*f,-.1);float w=.2-.015*f;r=SU(r,vec2(smin(hose(q,a,b,w,w*.9,15.,.15),hose(q,b,c,w*.9,w*.6,17.,.15),.1),mod(f,2.)<.5?CABLE:SINEW),.08);}
 // hip bones as gate leaves, spread like wings
 {vec3 w=q-vec3(1.25,3.25,-.35);w.xy=rot(.5)*w.xy;w.xz=rot(-.4)*w.xz;float g=ell(w,vec3(.72,1.15,.3));g=smax(g,-ell(w-vec3(-.05,.1,-.3),vec3(.6,.95,.3)),.07);g=smax(g,-(length(w-vec3(-.12,-.62,-.05))-.2),.05);r=SU(r,vec2(g,BONE),.1);}
 r=SU(r,vec2(smin(cone(q,vec3(.95,2.4,-.35),vec3(1.05,1.1,-.45),.2,.13),cone(q,vec3(1.05,1.1,-.45),vec3(.86,-.1,-.4),.13,.17),.1),BONE),.09);
 r=SU(r,vec2(spine(p-vec3(0,0,-.35)-vec3(0,0,.25*sin(p.y)),.42)+max(0.,2.55-p.y)*1.3,BONE),.1);
 // a sleeping face above, horned; its lower jaw is missing, the door is its throat
 {vec3 c=p-vec3(0,3.15,-.62);vec3 u=vec3(abs(c.x),c.yz);float d=ell(u,vec3(.62,.78,.55));d=smin(d,ell(u-vec3(.38,-.45,-.1),vec3(.24,.4,.3)),.14);d=smax(d,-ell(u-vec3(.26,-.1,-.5),vec3(.19,.13,.24)),.05);d=smax(d,-ell(u-vec3(0,-.42,-.52),vec3(.07,.16,.2)),.04);d=smin(d,cone(u,vec3(.05,.1,-.55),vec3(.5,.18,-.38),.07,.08),.08);
  d=smin(d,smin(cone(u,vec3(.42,.5,0),vec3(1.25,.95,-.1),.24,.16),cone(u,vec3(1.25,.95,-.1),vec3(1.5,2.1,-.3),.16,.01),.1),.12);for(int i=0;i<4;i++){float f=float(i);d=smin(d,cone(u,vec3(.07+.13*f,.68-.07*f,-.1),vec3(.1+.26*f,1.5-.2*f,-.1),.07,.006),.05);}r=SU(r,vec2(d,BONE),.05);
  for(int i=0;i<7;i++){float f=float(i);vec3 a=vec3(.06+.115*f,-.78+.012*f*f,-.32+.05*f);float L=.25+.6*pow(h11(f*5.3+sx*2.),1.5);r=U(r,vec2(cone(u,a,a+vec3(.02,-L,-.03),.05,.005),TOOTH));}
  r=U(r,vec2(ell(u-vec3(.26,-.12,-.3),vec3(.05,.035,.06)),FIRE));}
 // steps of bowed heads
 for(int i=0;i<4;i++){float f=float(i);vec3 u=q-vec3(1.25+.38*f,.08+.1*h11(f+sx*2.),-.75);u.xy=rot(sin(f*4.+sx)*.5)*u.xy;float x=abs(u.x);u.x=x;float fc=smin(ell(u,vec3(.24,.28,.26)),ell(u-vec3(0,-.22,-.05),vec3(.15,.18,.18)),.06);fc=smax(fc,-ell(u-vec3(.095,-.03,-.22),vec3(.065,.08,.13)),.03);r=SU(r,vec2(fc,BONE),.04);}
 if(r.x<.1&&r.y!=FIRE)r.x+=(fbm3(p*6.)-.5)*.06;return r;
}
vec2 map(vec3 p){return uPiece==0?choir(p):uPiece==1?columns(p):uPiece==2?slab(p):gate(p);}
#include "skin.glsl"
#include "bake.glsl"
