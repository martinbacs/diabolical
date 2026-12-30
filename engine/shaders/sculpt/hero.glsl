// The Unhallowed: the player, sculpted once per animation frame by tools/hero. Never loaded by the game itself.
// Units: soles at y=0, top of the helm near y=41. The hero faces +x and the viewer looks along +z.
#include "kit.glsl"
in vec2 uv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec4 J[32],M[12],uBox;uniform float uLegs,uTorso;
const float STEEL=1.,IVORY=2.,FLESH=3.,GLOW=4.,GUN=5.;
vec3 loc(vec3 p,int o,int m){p-=J[o].xyz;return vec3(dot(p,M[m].xyz),dot(p,M[m+1].xyz),dot(p,M[m+2].xyz));}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// Along-the-bone space: x points to the front of the limb, y runs from a to b, z is depth.
vec3 along(vec3 p,vec3 a,vec3 b){vec2 w=normalize(b.xy-a.xy);p-=a;p.z-=(b.z-a.z)*clamp(dot(p.xy,w)/max(length(b.xy-a.xy),.1),0.,1.);return vec3(dot(p.xy,vec2(-w.y,w.x)),dot(p.xy,w),p.z);}
float arcHorn(vec3 p,float R,float a0,float a1,float r0,float r1){ // a horn that follows a circle; tapers from a0 to a1
 float d=1e3;vec2 c;float s=sign(a1-a0),span=abs(a1-a0),a=(atan(p.y,p.x)-a0)*s;a=mod(a+(2.*PI-span)*.5,2.*PI)-(2.*PI-span)*.5;float h=clamp(a/span,0.,1.),b=a0+s*h*span;
 c=vec2(cos(b),sin(b))*R;d=length(p-vec3(c,0.))-mix(r0,r1,h)*(1.-.1*abs(sin(h*span*R*1.6)));return d*.8;}
// Flat-sided tube, so every plate has clean planes and hard edges that catch light.
float facet(vec2 v){v=abs(v);return max(max(v.x,v.y),(v.x+v.y)*.76);}
// A plate wrapped round a limb: starts at y0, ends at y1, radius r0 to r1, open at the back, cut to a point below.
float shell(vec3 q,float y0,float y1,float r0,float r1,float point){float h=clamp((q.y-y0)/(y1-y0),0.,1.);float d=facet(q.xz)-mix(r0,r1,h);d=max(d,y0-q.y+.25*q.x);return max(max(d,q.y-y1-point*q.x),-q.x-.9)*.8;}
vec2 leg(vec3 p,int i,float sd){
 vec3 H=J[i].xyz,K=J[i+1].xyz,A=J[i+2].xyz;vec2 fd=J[i+3].xy;float bd=min(min(length(p-(H+K)*.5)-7.5,length(p-(K+A)*.5)-7.5),length(p-A-vec3(fd*2.,0))-6.5);if(bd>2.)return vec2(bd,3);
 vec3 t=along(p,H,K),s=along(p,K,A);float LT=length(K-H),LS=length(A-K);
 // black under-suit: a long, lean leg
 vec2 r=vec2(min(cone(p,H,K,2.25,1.4),muscle(p,K,A,1.3,1.75,.85,1.)),FLESH);
 // one thigh plate, one knee blade, one greave: a black gap between each
 r=U(r,vec2(shell(t,1.9,LT-2.3,2.95,1.95,.6),STEEL));
 vec3 kf=vec3(normalize(vec2(-(K-H).y-(A-K).y,(K-H).x+(A-K).x)),0);r=U(r,vec2(cone(p,K+kf*.9-vec3(0,.9,0),K+kf*2.1+vec3(0,2.5,0),1.05,.12),STEEL));
 float g=shell(s,1.5,LS-1.3,2.45,1.2,.4);g=min(g,cone(s,vec3(-.9,1.9,0),vec3(-2.3,-.3,0),.75,.1));r=U(r,vec2(g,STEEL));
 // narrow foot, split like a tabi, drawn to a point
 vec3 f=p-A;f=vec3(dot(f.xy,fd),dot(f.xy,vec2(-fd.y,fd.x)),f.z);
 float b=min(cone(f,vec3(-1.1,-1.5,0),vec3(2.2,-1.75,0),1.15,.95),cone(f,vec3(2.2,-1.8,0),vec3(5.,-2.4,0),.95,.3));b=min(b,cone(f,vec3(0,.2,0),vec3(-.8,-1.6,0),1.05,1.1));b=smax(b,-(f.y+2.75),.15);b=max(b,-(abs(f.x-2.5)-.16));return U(r,vec2(b*.95,STEEL));}
vec2 pelvis(vec3 p){vec3 q=loc(p,0,0);if(length(q)>8.)return vec2(length(q)-6.,1);
 vec2 r=vec2(smin(ell(q,vec3(2.3,2.3,3.3)),cone(q,vec3(0,.6,0),vec3(0,3.4,0),2.,1.7),.8),FLESH);
 r=U(r,vec2(max(facet(q.xz*vec2(1.15,.85))-2.75,abs(q.y-1.6)-.5),STEEL));
 // a single blade hangs in front, a smaller one over each hip
 r=U(r,vec2(max(rbox(q-vec3(2.5+.1*q.y,-1.7,0),vec3(.4,3.4,2.),.1),abs(q.z)*.9-.55*(q.y+5.4))*.8,STEEL));
 for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec3 h=q-vec3(-.3,-1.2,s*3.6);r=U(r,vec2(max(rbox(h,vec3(1.5,2.5,.45),.12),abs(h.x)-.5*(h.y+2.9))*.8,STEEL));}
 return r;}
vec2 torso(vec3 p){vec3 q=loc(p,1,3);float bd=length(q-vec3(-1,1,0))-11.5;if(bd>3.)return vec2(bd,1);
 // whip-thin waist
 vec2 r=vec2(hose(p,J[0].xyz+vec3(0,1.6,0),J[1].xyz+vec3(0,-1.,0),1.85,2.3,4.,.12),FLESH);
 r=U(r,vec2(ell(q-vec3(-.3,1.,0),vec3(3.1,5.,4.6)),FLESH));
 // cuirass: one hard wedge, wide at the collar and gone at the waist, split down the middle
 float w=smoothstep(-4.8,4.6,q.y);float c=max(facet(vec2(q.x*1.18-.35,q.z*.8))-mix(1.7,3.95,w),abs(q.y-.7+.3*q.x)-4.1);c=min(c,cone(q,vec3(2.7,3.9,0),vec3(2.4,-3.2,0),1.05,.2));
 c=max(c,-(abs(q.y+.7-.55*abs(q.z)+.1*q.x)-.17));r=U(r,vec2(c*.75,STEEL));
 // the heart, now a narrow cell set into his spine between two fins
 r=U(r,vec2(ell(q-vec3(-4.1,1.,0),vec3(1.35,2.5,1.5)),GLOW));
 for(int k=0;k<2;k++){float y=k==0?1.:-1.;r=U(r,vec2(cone(q,vec3(-2.8,1.2+y*2.9,0),vec3(-6.4,1.4+y*1.9,0),1.05,.15),STEEL));}
 // collar, high enough to hide the throat
 r=U(r,vec2(max(abs(facet(q.xz-vec2(.3,0))-2.35)-.28,abs(q.y-5.6-.22*q.x)-1.),STEEL));
 return r;}
vec2 arm(vec3 p,int i,float sd,float big){vec3 S=J[i].xyz,E=J[i+1].xyz,W=J[i+2].xyz;float bd=min(length(p-S)-6.5,min(length(p-(S+E)*.5)-6.5,length(p-(E+W)*.5)-6.5));if(bd>2.)return vec2(bd,1);
 vec2 r=vec2(min(cone(p,S,E,1.65,1.2),cone(p,E,W,1.2,.95)),FLESH);
 vec3 f=along(p,E,W);float L=length(W-E);float g=max(facet(f.xz)-mix(1.45,2.,smoothstep(0.,.6,f.y/L)),abs(f.y-L*.5)-L*.31)*.8;r=U(r,vec2(g,STEEL));
 // one swept blade on each forearm
 vec3 u=normalize(E-W);r=U(r,vec2(cone(p,E-u*2.2-vec3(0,1.1,0),E+u*2.6-vec3(0,1.5,0),.7,.08),STEEL));
 r=U(r,vec2(rbox(p-W,vec3(1.25,1.15,1.2),.4),GUN));
 // shoulder: a single folded plate that rises to a point
 vec3 q=p-S;vec3 a=vec3(dot(q,M[3].xyz),dot(q,M[4].xyz),dot(q,M[5].xyz));a.z*=sd;a/=big;
 float o=max(facet(a.xz-vec2(0,.4))-mix(3.,1.5,smoothstep(-1.6,2.6,a.y)),abs(a.y-.35)-2.05+.12*a.x);o=min(o*.8,cone(a,vec3(.4,1.7,.9),vec3(-3.9,3.9,1.5),1.05,.08));o=max(o,-(abs(a.y+.55)-.15));return U(r,vec2(o*big*.9,STEEL));}
vec2 head(vec3 p){vec3 q=loc(p,2,6);if(length(q-vec3(-1,2,0))>12.)return vec2(length(q-vec3(-1,2,0))-10.,1);
 vec2 r=vec2(cone(p,J[2].xyz+vec3(-.6,-1.,0),J[1].xyz+vec3(-.2,5.,0),1.25,1.5),FLESH);float az=abs(q.z);
 // helm: smooth and narrow, swept back, no mouth
 float h=ell(q-vec3(-.6,.9,0),vec3(3.05,2.9,2.25));h=smin(h,cone(vec3(q.x,q.y,az*.95),vec3(.9,-.1,.2),vec3(2.5,-3.2,0.),1.85,.35),.6);h=smin(h,cone(q,vec3(-1.,2.,0),vec3(-5.6,2.7,0),1.6,.12),.8);
 // the mask sits in front of the helm, with a clear seam
 h=max(h,-(abs(q.x+.55+.35*q.y)-.14)*1.);
 float slit=max(abs(q.y-.45+.16*(q.x-2.)-.34*az)-.42,-(q.x-.1));h=max(h,-max(slit,-(h+.8)));r=U(r,vec2(h*.85,STEEL));
 r=U(r,vec2(ell(q-vec3(.8,.55,0),vec3(2.05,1.1,1.85)),GLOW));
 // the broken halo: two thin horns, no thorns
 vec3 c=q-vec3(-3.1,4.3,0.);r=U(r,vec2(min(arcHorn(c,5.,-.75,1.75,1.,.1),arcHorn(c,5.,-1.6,-3.65,1.,.5)),IVORY));return r;}
vec2 gun(vec3 p){vec3 q=loc(p,3,9);float bd=rbox(q-vec3(6,1,0),vec3(18,4.5,3),1.);if(bd>2.5)return vec2(bd,5);float open=J[25].y;
 // one long clean body with a line of light along it
 float b=max(rbox(q-vec3(1.6,1.5,0),vec3(6.6,1.5,1.),.15),q.x-7.6+.9*abs(q.y-1.5));b=min(b,rbox(q-vec3(-.4,-.9,0),vec3(.6,1.5,.6),.2));b=min(b,cone(q,vec3(4.6,1.5,0),vec3(16.,1.9,0),1.05,.62));
 b=min(b,rbox(q-vec3(9.2,.1+.05*q.x,0),vec3(2.6,.55,.65),.15));b=min(b,max(rbox(q-vec3(-7.2,1.2,0),vec3(2.6,.95,.7),.15),-(q.y-.9+.45*(q.x+7.2))-1.));
 b=min(b,rbox(q-vec3(1.6,3.35,0),vec3(2.7,.3,.35),.1));vec2 r=vec2(b,GUN);
 r=U(r,vec2(rbox(q-vec3(2.6,1.75,-1.),vec3(3.1,.33,.16),.08),GLOW));
 // muzzle: two thin blades that part when he fires
 for(int k=0;k<2;k++){float s=k==0?1.:-1.;vec3 m=vec3(15.,1.9,0);r=U(r,vec2(cone(q,m+vec3(-.8,s*.55,0),m+vec3(6.2,s*(.55+open*1.6),0),.62,.08),GUN));}
 return U(r,vec2(length(q-vec3(16.6,1.9,0))-.5-open*.6,GLOW));}
vec2 map(vec3 p){vec2 r=vec2(1e3,0);
 if(uLegs>0.){r=U(r,leg(p,4,-1.));r=U(r,leg(p,8,1.));r=U(r,pelvis(p));}
 if(uTorso>0.){r=U(r,torso(p));r=U(r,arm(p,12,-1.,1.));r=U(r,arm(p,15,1.,.86));r=U(r,head(p));if(J[25].z>0.)r=U(r,gun(p));
  if(false){float c=1e3,l=0.;for(int k=18;k<24;k++){c=min(c,cone(p,J[k].xyz,J[k+1].xyz,.85,.85));}r=U(r,vec2(c,FLESH));}}
 return r;}
vec3 nrm(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
// Black steel: each plane gets one flat tone, light on top, dark below, so a plate reads as a single shape.
vec3 metal(vec3 n){vec3 a=mix(hex(0x0d1017),hex(0x2e3a4a),smoothstep(-.35,-.05,n.y));a=mix(a,hex(0x4a5a6d),smoothstep(.15,.4,n.y));a=mix(a,hex(0x9db2c2),smoothstep(.62,.8,n.y));return a*(1.-.35*smoothstep(.2,.7,-n.x));}
void main(){
 vec3 ro=vec3(uBox.xy+(uv*2.-1.)*uBox.zw,-24.);float t=0.;vec2 h=vec2(1);bool hit=false;
 for(int i=0;i<110;i++){h=map(ro+vec3(0,0,t));if(h.x<.04){hit=true;break;}t+=h.x*.85;if(t>48.)break;}
 if(!hit){o0=vec4(0);o1=vec4(0);o2=vec4(0);return;}
 vec3 p=ro+vec3(0,0,t),n=nrm(p,.12);float m=h.y;
 float ao=0.,s=1.;for(int i=1;i<=5;i++){float d=.16*float(i*i);ao+=s*max(0.,d-map(p+n*d).x)/d;s*=.74;}ao=clamp(1.-ao/2.9,0.,1.);
 float cav=clamp((map(p+n*.5).x+map(p-n*.5).x)/.5,-1.,1.); // above 0 in creases, below 0 on edges
 float edge=smoothstep(.12,.6,-cav),f=fbm3(p*.45),f2=fbm3(p*vec3(1.6,.6,1.6));vec3 a;float g,e=0.;
 if(m<1.5){a=metal(n)*(.94+.12*f2);a=mix(a,hex(0xaebfcd),edge);g=.9;}
 else if(m<2.5){a=mix(hex(0x9c8f78),hex(0xe8dfc8),smoothstep(-.4,.6,n.y));g=.5;}
 else if(m<3.5){a=mix(hex(0x07070b),hex(0x16161f),smoothstep(-.2,.9,n.y));g=.35;}
 else if(m<4.5){a=hex(0x5ff2ff);g=.4;e=(.72+.28*f2-.1*n.z)*(1.-J[25].w);}
 else {a=metal(n)*.72;a=mix(a,hex(0x9aa8b4),edge*.8);g=1.;}
 a*=mix(.38,1.,smoothstep(.1,.75,ao))*(1.-.35*max(0.,cav));if(m>3.5&&m<4.5)a=mix(hex(0x5ff2ff),hex(0x141a22),J[25].w);
 o0=vec4(n.x,n.y,-p.z,1);o1=vec4(sqrt(clamp(a,0.,1.)),g);o2=vec4(clamp(e,0.,1.),ao*ao,m/8.,1);
}
