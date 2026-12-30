#include "../../../../engine/shaders/sculpt/kit.glsl"
// The MARBAC mark: a skull whose brow and two spines spell an M, its jaw, and the carved name.
uniform int uPiece;
float rough(vec3 p,float d){return d<.12?d+(fbm3(p*8.)-.5)*.06+.03*(abs(fbm3(p*vec3(5.,3.,5.)+4.)-.5)-.1):d;}
// ---- the head
vec2 crown(vec3 p){
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 float d=ell(p-vec3(0,.12,.22),vec3(.74,.62,.5));
 d=smin(d,cone(q,vec3(.66,-.12,.08),vec3(.3,-.42,-.2),.13,.1),.08);              // cheekbones
 d=smin(d,cone(q,vec3(0,.1,-.22),vec3(0,-.62,-.26),.17,.2),.12);                // muzzle
 d=smin(d,cone(q,vec3(.06,-.66,-.2),vec3(.46,-.56,.02),.15,.1),.09);d=smax(d,-ell(q-vec3(.5,-.44,-.02),vec3(.13,.09,.3)),.05);             // upper jaw
 vec3 e=q-vec3(.35,-.05,-.3);e.xy=rot(-.28)*e.xy;
 d=smax(d,-ell(e,vec3(.25,.215,.55)),.03);                                      // sockets
 d=smax(d,-cone(q,vec3(.035,-.24,-.42),vec3(.085,-.45,-.4),.03,.075),.02);         // nose
 // the middle of the M: a brow that rises from the bridge of the nose into two peaks
 float n=.9+.1*sin(length(q.xy-vec2(0,.2))*34.);
 float b=smin(cone(q,vec3(.0,.16,-.34),vec3(.62,.62,-.24),.15,.17*n),cone(q,vec3(.62,.62,-.24),vec3(1.16,1.5,-.02),.17*n,.1*n),.08);
 b=smin(b,cone(q,vec3(1.16,1.5,-.02),vec3(1.3,1.95+.06*sx,.1),.1,.006),.05);
 d=smin(d,b,.07);
 vec2 r=vec2(rough(p,d),BONE);
 // the outer legs of the M: two spines that hang from the peaks
 {float y0=clamp(p.y,-1.25,1.35),u=(1.35-y0)/2.6,xc=1.2+.1*sin(u*3.1)-.12*u,zc=.02-.1*sin(u*3.1);float id=clamp(round((p.y-.05)/.2),-6.,6.),yy=p.y-id*.2-.05,s=1.-.55*u;
  vec3 v=vec3(q.x-xc,yy,p.z-zc);float k=ell(v,vec3(.17*s,.088,.17*s));k=smin(k,cone(v,vec3(.05,0,0),vec3(.32*s,.07,.03),.05*s,.008),.05);k=smin(k,cone(v,vec3(0,0,-.05),vec3(-.03,-.06,-.27*s),.05*s,.008),.04);
  k=smin(k,max(length(v.xz)-.085*s,abs(p.y-.05)-1.3),.05);k=smin(k,cone(q,vec3(1.08,-1.2,.02),vec3(1.0,-1.62,-.06),.07,.004),.05);r=SU(r,vec2(k*.85,BONE),.06);}
 // teeth, none of them agreeing
 for(int i=0;i<6;i++){float f=float(i);vec3 a=vec3(.05+f*.082,-.75+f*.03,-.33+.055*f);float L=.12+.2*pow(h11(f*3.7+sx*2.),2.)+(i==2?.2:0.);r=U(r,vec2(cone(q,a,a+vec3(.01,-L,-.03),.046,.006),TOOTH));}
 // sinew from the spines to the cheeks
 for(int i=0;i<4;i++){float f=float(i);r=SU(r,vec2(muscle(q,vec3(.6,.22-.18*f,.12),vec3(1.16,.55-.34*f,.05),.06,.03,.05,7.),SINEW),.05);}
 return r;
}
vec2 jaw(vec3 p){ // hinge line at y=0
 float sx=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);
 float d=cone(q,vec3(.44,.95,.24),vec3(.56,.3,.12),.07,.1);d=smin(d,cone(q,vec3(.56,.3,.12),vec3(.56,-.22,.04),.1,.12),.06);d=smin(d,cone(q,vec3(.56,-.22,.04),vec3(.3,-.5,-.18),.12,.11),.08);d=smin(d,cone(q,vec3(.3,-.5,-.18),vec3(0,-.58,-.28),.11,.14),.09);
 d=smin(d,cone(q,vec3(.08,-.62,-.28),vec3(.13,-.98,-.32),.09,.008),.07);
 vec2 r=vec2(rough(p,d),BONE);
 for(int i=0;i<6;i++){float f=float(i),k=f/5.;vec3 a=mix(vec3(.05,-.48,-.33),vec3(.5,-.22,-.02),k);float L=.12+.2*pow(h11(f*5.7+sx*3.),1.6)+(i==3?.14:0.);r=U(r,vec2(cone(q,a,a+vec3(.0,L,-.03),.044,.006),TOOTH));}
 return r;
}
// ---- the name: blades cut from slabs of bone
float cut(vec2 p,vec2 a,vec2 b,float wa,float wb){vec2 e=b-a;float L=length(e);e/=L;vec2 q=p-a;float t=dot(q,e);return max(abs(q.x*e.y-q.y*e.x)-mix(wa,wb,clamp(t/L,0.,1.)),max(-t,t-L))*.93;}
#define K(ax,ay,bx,by,wa,wb) d=min(d,cut(p,vec2(ax,ay),vec2(bx,by),wa,wb))
float glyph(vec2 p,int c){
 float d=1e3;
 if(c==0){p.x=abs(p.x);K(.44,.78,.44,-.98,.14,.03);K(.5,.8,.0,-.3,.13,.09);}                                                     // M
 else if(c==1){K(-.02,.84,.4,-.72,.08,.15);K(.02,.84,-.42,-.8,.08,.1);K(-.3,-.26,.3,-.2,.055,.075);}                              // A
 else if(c==2){K(-.3,.76,-.3,-.92,.15,.04);K(-.4,.62,.2,.62,.1,.1);K(.14,.72,.32,.24,.1,.12);K(.36,.3,-.3,.02,.1,.07);K(-.1,.1,.42,-.9,.13,.03);} // R
 else if(c==3){K(-.3,.76,-.3,-.72,.15,.15);K(-.4,.62,.16,.62,.1,.1);K(.1,.72,.27,.3,.1,.11);K(.3,.36,-.3,.04,.09,.07);K(-.3,.1,.36,-.18,.07,.09);K(.35,-.08,.2,-.7,.12,.12);K(.3,-.61,-.44,-.61,.1,.1);} // B
 else if(c==4||c==5){K(.44,.74,.36,.36,.09,.03);K(.46,.62,-.1,.64,.1,.1);K(-.04,.72,-.36,.22,.11,.14);K(-.33,.32,-.33,-.32,.14,.14);K(-.36,-.22,-.04,-.72,.14,.11);K(-.1,-.64,.46,-.56,.1,c==4?.03:.1);if(c==5){K(.36,-.64,.36,-.02,.12,.12);K(.46,-.1,.04,-.1,.08,.08);}} // C, G
 else if(c==6){K(-.3,.72,-.3,-.72,.15,.15);K(-.4,.62,.36,.62,.1,.09);K(-.3,.0,.24,.0,.09,.08);K(-.4,-.62,.4,-.62,.1,.09);}       // E
 else {K(.38,.62,-.34,.62,.09,.1);K(-.29,.7,-.29,.06,.12,.12);K(-.38,.12,.36,-.1,.1,.1);K(.29,-.04,.29,-.7,.12,.12);K(.38,-.62,-.4,-.62,.1,.09);} // S
 return d;
}
vec2 name(vec3 p,bool big){
 int n=big?6:5;float w=big?1.16:1.12;float i=clamp(floor(p.x/w+float(n)*.5),0.,float(n)-1.);vec2 l=vec2(p.x-(i+.5-float(n)*.5)*w,p.y);
 int k=int(i);int c=big?(k==0?0:k==1?1:k==2?2:k==3?3:k==4?1:4):(k==0?5:k==1?1:k==2?0:k==3?6:7);
 if(big&&k==5)l.x*=1.;if(!big&&k==2)l.y=max(l.y,-.72)+(l.y<-.72?l.y+.72:0.);
 float d=glyph(l,c);d+=(vn(p.xy*7.)-.5)*.03;
 float z=abs(p.z)-.2,b=smax(d,z+max(0.,d+.12)*1.4,.03);                           // bevelled edges catch the light
 float cr=abs(fbm3(vec3(p.xy*2.4,3.))-.5);b=max(b,-(cr-.0)+.006-step(p.z,-.0)*0.); // hairline cracks
 b=b<.1?b+(fbm3(p*9.)-.5)*.045:b;
 float gap=min(l.x+w*.5,w*.5-l.x);if(d>.2)b=min(b,max(gap,.12));                    // never step past a neighbouring letter
 return vec2(b*.8,BONE);
}
vec2 map(vec3 p){return uPiece==0?crown(p):uPiece==1?jaw(p):name(p,uPiece==2);}
#include "../../../../engine/shaders/sculpt/skin.glsl"
#include "../../../../engine/shaders/sculpt/bake.glsl"
