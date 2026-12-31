#include "kit.glsl"
// What lives on the giant. Each is a piece of a body that left it. All face right (+x).
// 0 mound, 1 spike, 2 tick: tunnels under the skin. 3 sty, 4 orb, 5 lid: an eye in a boil. 6 lash, 7 barb: an eyelid with one long lash. 8 molar, 9 root: a tooth that walks. 10 blister: floats and drips.
uniform int uPiece;
vec2 rough(vec2 r,vec3 p,float k,float a){if(r.x<.08&&r.y!=FIRE)r.x+=(fbm3(p*k)-.5)*a;return r;}
vec2 mound(vec3 p){ // skin pushed up from below; a saw of spines has torn through its ridge
 float w=p.x+.12*sin(p.y*5.);float d=ell(p-vec3(-.05,-.1,0),vec3(.82,.56,.7));d=smin(d,ell(p-vec3(0,-.2,0),vec3(1.3,.16,.8)),.32);for(int i=0;i<5;i++){float f=float(i)-2.;d=smin(d,cone(p,vec3(-.05+f*.16,.42-.05*f*f,-.34),vec3(f*.5,-.14,-.66),.07,.045),.1);}
 float slit=length(vec2(p.y-.47+.32*p.x*p.x,p.z+.06))-.07;vec2 r=vec2(smax(d,-max(slit,abs(p.x)-.62),.06),SINEW);r=U(r,vec2(max(slit+.035,abs(p.x)-.5),FIRE));
 for(int i=0;i<7;i++){float f=float(i),x=-.58+.19*f,y=.36-.3*x*x;r=SU(r,vec2(cone(p,vec3(x,y,-.05),vec3(x-.17,y+.24+.13*sin(f*2.3+1.),-.05),.062,.006),BONE),.03);}
 return rough(r,p,8.,.05);
}
vec2 spike(vec3 p){ // a jaw grown long: origin at its root, tip at y=2.1, bent a little and barbed on one side
 vec3 u=vec3(p.x-.13*p.y*p.y*.35,p.yz);float d=cone(u,vec3(0,-.2,0),vec3(0,1.2,0),.17,.11);d=smin(d,cone(u,vec3(0,1.2,0),vec3(0,2.1,0),.11,.004),.05);d+=.018*sin(u.y*26.);vec2 r=vec2(d,TOOTH);
 for(int i=0;i<6;i++){float f=float(i),y=.35+.26*f;r=SU(r,vec2(cone(u,vec3(-.06,y,0),vec3(-.27+.025*f,y-.13,-.03),.045,.004),TOOTH),.025);}
 r=SU(r,vec2(muscle(u,vec3(0,-.3,0),vec3(.02,.55,-.05),.2,.17,.05,9.),SINEW),.05);return rough(r,p,12.,.02);
}
vec2 tick(vec3 p){ // a skull that drank until it burst its own seams; six finger legs
 vec3 c=p-vec3(-.28,.12,0);float d=ell(c,vec3(.78,.62,.6));d+=.05*sin(atan(c.y,c.z)*9.+c.x*4.)*smoothstep(.0,.5,.7-abs(c.x));vec2 r=vec2(d*.9,MEMB);
 for(int i=0;i<5;i++){float x=-.62+.27*float(i);float R=.63*sqrt(max(.05,1.-x*x/.62));float g=length(vec2(length(c.yz*vec2(1,1.03))-R,c.x-x+.1*c.y))-.045;r=SU(r,vec2(g*.7,BONE),.04);r=SU(r,vec2(cone(c,vec3(x,R*.96,0),vec3(x-.2,R+.26,0),.07,.006),BONE),.04);}
 {vec3 q=p-vec3(.62,.0,-.02);float s=ell(q,vec3(.34,.3,.3));s=smin(s,ell(q-vec3(.2,-.12,0),vec3(.22,.14,.2)),.08);s=smax(s,-ell(q-vec3(.12,.06,-.25),vec3(.1,.09,.13)),.03);r=SU(r,vec2(s,BONE),.05);r=U(r,vec2(ell(q-vec3(.12,.05,-.17),vec3(.055,.05,.05)),FIRE));
  for(int i=0;i<3;i++){float f=float(i)-1.;r=SU(r,vec2(smin(cone(q,vec3(.2,-.02+.1*f,-.1),vec3(.52,.05+.2*f,-.2),.06,.045),cone(q,vec3(.52,.05+.2*f,-.2),vec3(.85,-.02+.08*f,-.1),.045,.004),.03),TOOTH),.03);}}
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(-.6+.32*f,-.25,-.36),k=a+vec3(-.2+.14*f,-.12,-.26),e=vec3(-.98+.58*f,-.68,-.36);r=SU(r,vec2(smin(cone(p,a,k,.08,.06),cone(p,k,e,.06,.008),.04),BONE),.04);}
 return rough(r,p,9.,.035);
}
const vec3 EYE=vec3(0,1.42,0);
vec2 sty(vec3 p){ // floor at y=0. A boil on a neck of twisted nerves, open in front where the eye lies
 float x=p.x+.12*sin(p.y*3.1)*(1.-smoothstep(.7,1.2,p.y));vec3 u=vec3(x,p.yz);vec2 r=vec2(muscle(u,vec3(0,-.2,0),vec3(0,1.,0),.36,.2,.34,11.),SINEW);r=SU(r,vec2(ell(p-vec3(0,-.02,0),vec3(.82,.3,.6)),SINEW),.2);
 for(int i=0;i<3;i++){float f=float(i),a=f*2.1+u.y*4.2;r=SU(r,vec2((length(u.xz-vec2(cos(a),sin(a))*(.25+.12*abs(u.y-.5)))-.055)*.6+max(0.,abs(u.y-.45)-.65),CABLE),.04);}
 vec3 c=p-EYE;float d=length(c)-.66+.05*fbm3(c*6.);d=smax(d,-(length(c-vec3(0,0,-.2))-.56),.07);d=smax(d,-(ell(c-vec3(0,0,-.66),vec3(.75,.46,.6))),.08);r=SU(r,vec2(d,SINEW),.12);
 for(int i=0;i<9;i++){float a=-2.6+.33*float(i)+1.57+1.32;vec3 e=vec3(cos(a),sin(a),.1);r=SU(r,vec2(cone(c,e*.6,e*(.82+.16*abs(sin(float(i)*2.)))+vec3(0,0,.1),.07,.006),BONE),.05);}
 for(int i=0;i<5;i++){float f=float(i)-2.;vec3 a=vec3(f*.2,.18,-.28),e=vec3(f*.5,-.06,-.42);r=SU(r,vec2(cone(p,a,e,.09,.03),i%2==0?BONE:SINEW),.07);}
 return rough(r,p,9.,.045);
}
vec2 orb(vec3 p){ // the eye itself, looking to +x and a little towards us
 vec3 g=normalize(vec3(.8,0,-.6));float l=length(p),k=dot(p/max(l,1e-3),g);vec2 r=vec2(l-.5-.05*smoothstep(.72,.9,k),TOOTH);
 vec3 q=p-g*.1;float ring=acos(clamp(k,-1.,1.));if(ring<.46&&ring>.15)r.y=FIRE;if(ring<=.15){r.y=CABLE;r.x+=.05;}
 {float a=atan(p.y,dot(p,vec3(.6,0,.8)));float v=abs(sin(a*4.+3.*fbm3(p*4.)))*.12;if(ring>.6)r=SU(r,vec2(l-.505+v,SINEW),.02);}return r;
}
vec2 lid(vec3 p){ // the upper half; turned over it is the lower one
 float l=length(p);float d=abs(l-.585)-.045;d=smax(d,-p.y-.02+.05*sin(p.x*3.),.04);d=smax(d,p.z-.25,.05);d+=.02*sin(p.y*34.+3.*fbm3(p*5.));vec2 r=vec2(d*.8,SINEW);
 for(int i=0;i<7;i++){float f=float(i)-3.,a=f*.36;vec3 e=vec3(sin(a),.02,-cos(a))*.62;r=SU(r,vec2(cone(p,e,e*1.3+vec3(sin(a)*.12,-.2,0),.045,.004),BONE),.03);}return rough(r,p,11.,.03);
}
vec2 lash(vec3 p){ // floor at y=0. An eyelid that let go of its eye and holds on with its own fingers. The whip starts at (0,.62)
 vec3 c=p-vec3(0,.2,0);float d=ell(c,vec3(.95,.46,.6));d-=.04*sin(c.y*22.+c.x*c.x*7.+2.*fbm3(c*4.));vec2 r=vec2(d*.8,SINEW);
 float s=abs(c.y+.03-.2*c.x*c.x)-.06*(1.-c.x*c.x*1.3);r.x=smax(r.x,-max(max(s,c.z+.3),abs(c.x)-.78),.05);r=U(r,vec2(max(max(s+.02,abs(c.z+.36)-.09),abs(c.x)-.7),FIRE));
 for(int i=0;i<8;i++){float f=float(i)-3.5,x=f*.19;r=SU(r,vec2(cone(c,vec3(x,.02+.2*x*x,-.55+.35*x*x),vec3(x*1.25,-.24+.2*x*x,-.72+.3*x*x),.04,.004),TOOTH),.02);}
 r=SU(r,vec2(hose(p,vec3(0,.3,0),vec3(0,.66,0),.27,.18,3.,.2),CABLE),.12);
 for(int i=0;i<6;i++){float f=float(i),q=i<3?-1.:1.,n=mod(f,3.);vec3 a=vec3(q*.6,.3,-.1-.15*n),k=vec3(q*(1.02+.1*n),.42-.12*n,-.18-.17*n),e=vec3(q*(1.32-.12*n),-.08,-.2-.2*n);r=SU(r,vec2(smin(cone(p,a,k,.085,.065),cone(p,k,e,.06,.01),.03),BONE),.04);}
 return rough(r,p,9.,.04);
}
vec2 barb(vec3 p){ // one bone of the whip, from the origin to y=1
 float d=cone(p,vec3(0,0,0),vec3(0,.95,0),.22,.18);d=smin(d,ell(p-vec3(0,.08,0),vec3(.36,.16,.3)),.08);d=smin(d,ell(p-vec3(0,.92,0),vec3(.3,.14,.27)),.08);vec2 r=vec2(d,TOOTH);
 r=SU(r,vec2(cone(p,vec3(.15,.6,0),vec3(.62,.25,0),.15,.006),TOOTH),.05);r=SU(r,vec2(cone(p,vec3(-.15,.4,0),vec3(-.6,.05,0),.13,.005),BONE),.05);r=SU(r,vec2(muscle(p,vec3(-.12,0,-.2),vec3(.1,1.,-.18),.07,.1,.06,6.),SINEW),.04);return rough(r,p,12.,.02);
}
vec2 molar(vec3 p){ // the crown; its roots join at y=0. Rot has eaten a mouth into it
 vec3 c=p-vec3(0,.62,0);float d=length(max(abs(c)-vec3(.5,.34,.4),0.))-.26;d=smin(d,length(c-vec3(0,-.42,0))-.42,.2);
 for(int i=0;i<4;i++){float x=i%2==0?-.36:.36,z=i<2?-.3:.3;d=smin(d,ell(c-vec3(x,.48+.05*float(i%3),z),vec3(.3,.26,.28)),.12);}
 d=smax(d,-ell(c-vec3(.04,.72,0),vec3(.12,.36,.6)),.09);d+=.025*exp(-pow(c.x+.35-.12*sin(c.y*9.),2.)*900.)+.02*exp(-pow(c.x-.5-.08*sin(c.y*13.),2.)*900.);vec2 r=vec2(d*.9,fbm3(p*3.1+7.)>.53?STONE:TOOTH);for(int i=0;i<4;i++){float f=float(i);vec3 h=vec3(-.5+.42*f*step(f,2.5),.38-.5*fract(f*.6),-.68+.04*f);float k=length((c-h)*vec3(1,1.25,.8))-.1-.035*sin(f*4.);r=vec2(smax(r.x,-k,.05),k<.05?CABLE:r.y);}
 float m=ell(c-vec3(.3,-.02,-.62),vec3(.36,.27,.34))+.05*sin(atan(c.y,c.x-.3)*7.);r.x=smax(r.x,-m,.05);r=U(r,vec2(ell(c-vec3(.3,-.04,-.42),vec3(.27,.17,.12)),FIRE));
 for(int i=0;i<5;i++){float f=float(i)-2.;r=SU(r,vec2(cone(c,vec3(.3+.12*f,.22-.02*f*f,-.62),vec3(.31+.1*f,.0,-.64),.045,.005),BONE),.02);r=SU(r,vec2(cone(c,vec3(.32+.11*f,-.27+.02*f*f,-.6),vec3(.3+.1*f,-.1,-.64),.04,.005),BONE),.02);}
 {float g=length(vec2(length(c.xz*vec2(.86,1.))-.56,c.y+.42+.04*sin(atan(c.z,c.x)*7.)))-.13;r=SU(r,vec2(g*.8,SINEW),.08);}
 r=U(r,vec2(ell(c-vec3(0,-.72,-.02),vec3(.3,.18,.3)),FIRE));return rough(r,p,7.,.03);
}
vec2 root(vec3 p){ // a leg: from the origin down to y=-1.5, knee forward
 float d=smin(cone(p,vec3(0,.1,0),vec3(.24,-.62,0),.27,.19),cone(p,vec3(.24,-.62,0),vec3(.02,-1.5,0),.19,.03),.12);d+=.02*sin(p.y*19.+2.*p.x);vec2 r=vec2(d*.9,p.y<-.5+.3*fbm3(p*4.)?STONE:TOOTH);
 r=SU(r,vec2(muscle(p,vec3(-.12,.15,-.1),vec3(.1,-.85,-.12),.12,.14,.04,8.),SINEW),.06);r=SU(r,vec2(cone(p,vec3(.33,-.6,0),vec3(.62,-.42,0),.09,.006),BONE),.06);r=SU(r,vec2(cone(p,vec3(.04,-1.38,0),vec3(.3,-1.5,-.05),.06,.008),BONE),.04);return rough(r,p,9.,.03);
}
vec2 blister(vec3 p){ // a sack of burning water with a child's face pressed against it from inside; its neck is at y=.75, it drips at y=-.98
 float w=.05*sin(p.y*5.+1.);float d=ell(p-vec3(w,-.1,0),vec3(.72,.76,.68));d=smin(d,cone(p,vec3(w,-.7,0),vec3(0,-1.02,0),.24,.05),.2);vec2 r=vec2(d,MEMB);
 for(int i=0;i<6;i++){float f=float(i),a=f*.72-.35+.35*sin(p.y*3.+f);float R=.71*sqrt(max(.03,1.-(p.y+.1)*(p.y+.1)/.6));r=SU(r,vec2((length(p.xz-vec2(w,0)-vec2(cos(a),sin(a))*R)-.035)*.55+max(0.,abs(p.y+.02)-.62),SINEW),.05);}
 r=SU(r,vec2(ell(p-vec3(-.2,.72,0),vec3(.3,.26,.28)),MEMB),.06);r=SU(r,vec2(ell(p-vec3(.24,.7,.05),vec3(.25,.22,.24)),MEMB),.06);r=SU(r,vec2(ell(p-vec3(.03,.92,.02),vec3(.2,.2,.2)),MEMB),.05);
 for(int i=0;i<5;i++){float f=float(i)-2.;r=SU(r,vec2(cone(p,vec3(f*.17,.42,-.3),vec3(f*.33,.78+.05*f*f,-.36),.06,.005),BONE),.05);}
 {vec3 u=p-vec3(.12,.02,-.56);u.xy=rot(.25)*u.xy;vec3 q=vec3(abs(u.x),u.yz);float f=ell(q,vec3(.3,.36,.16));f=smax(f,-ell(q-vec3(.12,.07,-.13),vec3(.085,.08,.12)),.03);f=smax(f,-ell(q-vec3(0,-.19,-.13),vec3(.085,.12,.12)),.03);r=SU(r,vec2(f,BONE),.08);r=U(r,vec2(ell(q-vec3(.12,.06,-.02),vec3(.05,.05,.05)),FIRE));r=U(r,vec2(ell(q-vec3(0,-.19,.0),vec3(.05,.08,.05)),FIRE));}
 return rough(r,p,8.,.03);
}
vec2 map(vec3 p){return uPiece==0?mound(p):uPiece==1?spike(p):uPiece==2?tick(p):uPiece==3?sty(p):uPiece==4?orb(p):uPiece==5?lid(p):uPiece==6?lash(p):uPiece==7?barb(p):uPiece==8?molar(p):uPiece==9?root(p):blister(p);}
#define skin plainSkin
#include "skin.glsl"
#undef skin
// Paler than the giant they live on, and hot along their outline, so that they stand out from its skin at any size.
void skin(vec3 p,vec3 n,float m,float ao,float cav,out vec3 a,out float g,out float e){plainSkin(p,n,m,ao,cav,a,g,e);if(m>4.5&&m<5.5)return;float l=dot(a,vec3(.3,.6,.1));a=min(mix(vec3(l),a,.72)*(m>1.5&&m<3.5?2.1:1.55)+.015,vec3(.95));float r=1.-abs(n.z);e=max(e,.34*r*r*r*smoothstep(-.6,.5,n.y+.2));}
#include "bake.glsl"
