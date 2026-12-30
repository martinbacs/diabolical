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
vec2 leg(vec3 p,int i,float sd){
 vec3 H=J[i].xyz,K=J[i+1].xyz,A=J[i+2].xyz;vec2 fd=J[i+3].xy;vec3 mid=(H+A)*.5;float bd=min(min(length(p-(H+K)*.5)-9.,length(p-(K+A)*.5)-9.5),length(p-A-vec3(fd*2.,0))-8.);if(bd>2.5)return vec2(bd,3);
 vec3 t=along(p,H,K),s=along(p,K,A);float LT=length(K-H),LS=length(A-K);
 vec2 r=vec2(muscle(p,H,K,2.5,2.8,1.7,7.),FLESH);
 // thigh plates: two overlapping shells, pointed at the knee
 float w=1.-smoothstep(LT*.35,LT*1.02,t.y)*.42;float sh=ell(t-vec3(.6,LT*.42,0),vec3(3.35*w,LT*.54,3.3*w));sh=smax(sh,-(t.x*.8+t.z*sd*1.+1.6),.5);sh=max(sh,-(abs(t.y-LT*.5+t.x*.35)-.22));r=U(r,vec2(sh,STEEL));
 // knee: a bone cap with a short spike
 r=U(r,vec2(length(p-K)-2.15,FLESH));vec3 kf=vec3(normalize(vec2(-(K-H).y-(A-K).y,(K-H).x+(A-K).x)),0);r=U(r,vec2(smin(smax(ell(p-K-kf*.9,vec3(1.9,2.3,2.)),-(abs(p.y-K.y+.5)-.16),.15),cone(p,K+kf*1.2+vec3(0,.6,0),K+kf*4.+vec3(0,3.1,0),1.1,.1),.8),IVORY));
 // greave: flared, with a keel down the shin and spurs behind
 float gr=mix(1.8,2.45,smoothstep(.1,.42,s.y/LS))*mix(1.,.74,smoothstep(.45,.85,s.y/LS))+.9*smoothstep(.82,1.05,s.y/LS);vec3 gs=s;gs.x*=s.x>0.?.86:1.;
 float g=max(length(gs.xz)-gr,abs(s.y-LS*.52)-LS*.5)*.8;g=smin(g,cone(s,vec3(2.2,1.2,0),vec3(1.7,LS*.82,0),.75,.3),.7);g=max(g,-(abs(s.y-LS*.74-s.x*.3)-.2));r=U(r,vec2(g,STEEL));
 for(int k=0;k<2;k++)r=U(r,vec2(cone(s,vec3(-1.8,3.+float(k)*2.6,0),vec3(-4.3+float(k)*.7,1.6+float(k)*2.6,0),.75,.1),IVORY));
 // sabaton with two hooked claws
 vec3 f=p-A;f=vec3(dot(f.xy,fd),dot(f.xy,vec2(-fd.y,fd.x)),f.z);
 float b=smin(ell(f-vec3(.1,-.7,0),vec3(2.7,2.2,2.3)),ell(f-vec3(2.7,-1.35,0),vec3(3.5,1.55,2.25)),1.);b=smax(b,-(f.y+2.75),.3);b=max(b,-(abs(f.x-2.6+f.y*.4)-.17));r=U(r,vec2(b,STEEL));
 for(int k=0;k<2;k++){float z=k==0?-1.1:1.1;r=U(r,vec2(min(cone(f,vec3(4.4,-1.1,z),vec3(6.6,-1.2,z*1.2),.95,.6),cone(f,vec3(6.6,-1.2,z*1.2),vec3(7.9,-2.5,z*1.2),.6,.1)),IVORY));}
 r=U(r,vec2(cone(f,vec3(-2.,-1.4,0),vec3(-4.2,-2.3,0),.8,.12),IVORY));
 return r;}
vec2 pelvis(vec3 p){vec3 q=loc(p,0,0);if(length(q)>10.)return vec2(length(q)-7.5,1);
 vec2 r=vec2(smax(ell(q,vec3(3.3,2.9,4.2)),q.y-1.9,.5),FLESH);
 float belt=max(length(q.xz*vec2(1.15,.92))-4.1,abs(q.y-1.5)-.8);r=U(r,vec2(belt,STEEL));
 // faulds: a pointed plate in front, one over each hip
 r=U(r,vec2(max(rbox(q-vec3(3.5+.12*q.y,-1.6,0),vec3(.6,3.6,2.1-.5*max(0.,-q.y)),.4),-9.),STEEL));
 for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec3 h=q-vec3(-.2,-.6,s*4.4);r=U(r,vec2(smax(ell(h,vec3(2.3,2.4,1.3)),-(abs(length(h.xy)-1.35)-.17),.2),STEEL));r=U(r,vec2(ell(h-vec3(0,0,s*1.1),vec3(.8,.8,.8)),IVORY));}
 return r;}
vec2 torso(vec3 p){vec3 q=loc(p,1,3);float bd=length(q-vec3(-3,0,0))-14.5;if(bd>3.)return vec2(bd,1);
 // waist: a dark windpipe
 vec2 r=vec2(hose(p,J[0].xyz+vec3(0,1.,0),J[1].xyz+vec3(0,-2.,0),3.,3.5,5.,.16),FLESH);
 // cuirass: heavy wedge, two breast plates, a keel
 float c=ell(q-vec3(-.4,1.2,0),vec3(4.7,5.5,6.5));c=smax(c,-(q.y+3.6+.35*q.x),.6);
 float pec=ell(vec3(q.x-2.3,q.y-1.9,abs(q.z)-3.),vec3(3.2,3.1,3.35));c=smin(c,pec,.35);c=smin(c,cone(q,vec3(4.2,3.6,0),vec3(4.7,-3.2,0),.9,.3),.6);
 c=max(c,-(abs(q.y+.9-.18*abs(q.z))-.2)*step(0.,q.x+1.5)-step(q.x+1.5,0.)*9.);r=U(r,vec2(c*.9,STEEL));
 // floating ribs, worn outside
 for(int k=0;k<3;k++){float y=-1.9-float(k)*1.35;vec3 h=q-vec3(-.1,y-.13*abs(q.z)+.14*q.x,0);float R=1.-float(k)*.07;float d=length(vec2(length(h.xz*vec2(1.18,.88))-4.95*R,h.y))-.46;d=max(d,-(q.x+1.));r=U(r,vec2(d*.8,IVORY));}
 // gorget
 r=U(r,vec2(max(abs(length(q.xz*vec2(1.,.9)-vec2(.4,0))-3.1-.25*(q.y-6.))-.42,abs(q.y-6.3-.12*q.x)-1.15),STEEL));
 // the cage on his back, with his own heart in it
 vec3 h=q-vec3(-8.1,-.4,0);float beat=J[25].x;r=U(r,vec2((length(h*vec3(1.,.9,1.))-2.35-.25*beat+.22*sin(h.y*3.2+h.x*2.)*sin(h.z*3.+1.))*.8,GLOW));
 for(int k=0;k<5;k++){float a=(float(k)-2.)*.8;vec3 b=h;b.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*b.xz;float d=max(length(vec2(length(b.xy*vec2(1.,.8))-3.35,b.z))-.42,b.x-.6);r=U(r,vec2(d*.8,IVORY));}
 r=U(r,vec2(cone(q,vec3(-4.4,4.4,0),vec3(-9.8,3.4,0),1.05,.7),STEEL));r=U(r,vec2(cone(q,vec3(-4.4,-3.2,0),vec3(-9.6,-4.1,0),1.,.6),STEEL));
 for(int k=0;k<2;k++){float y=k==0?3.2:-3.6;r=U(r,vec2(cone(q,vec3(-9.4,y,0),vec3(-13.4,y+(k==0?2.8:-1.6),0),.85,.1),IVORY));}
 return r;}
vec2 arm(vec3 p,int i,float sd,float big){vec3 S=J[i].xyz,E=J[i+1].xyz,W=J[i+2].xyz;float bd=min(length(p-S)-8.5,min(length(p-(S+E)*.5)-8.,length(p-(E+W)*.5)-8.));if(bd>2.5)return vec2(bd,1);
 vec2 r=vec2(muscle(p,S,E,2.1,2.35,1.5,6.),FLESH);r=U(r,vec2(length(p-E)-1.75,FLESH));vec3 f=along(p,E,W);float L=length(W-E);
 float g=max(length(f.xz)-mix(1.75,2.5,smoothstep(0.,.55,f.y/L))*mix(1.,.8,smoothstep(.6,1.,f.y/L)),abs(f.y-L*.47)-L*.4)*.85;g=max(g,-(abs(f.y-L*.62)-.18));r=U(r,vec2(g,STEEL));
 r=U(r,vec2(cone(p,E-vec3(0,.2,0),E+normalize(E-W+(E-S)*.6)*3.6,1.2,.1),IVORY));
 r=U(r,vec2(rbox(p-W,vec3(1.75,1.55,1.6),.8),GUN));
 // pauldron: two beetle plates, with teeth hanging from the rim
 vec3 q=p-S;vec3 a=vec3(dot(q,M[3].xyz),dot(q,M[4].xyz),dot(q,M[5].xyz));a.z*=sd;a/=big; // z now points outward
 float o=ell(a-vec3(0,.5,.6),vec3(4.7,4.3,4.));o=smax(o,-(a.y+1.1-.22*a.z),.4);o=max(o,-ell(a-vec3(0,-.6,.2),vec3(3.9,3.9,3.4)));float o2=ell(a-vec3(-.2,2.2,.3),vec3(3.7,3.6,3.3));o=max(o,-(abs(o2)-.22));float o3=ell(a-vec3(-.1,3.5,.1),vec3(3.1,3.3,2.9));o=max(o,-(abs(o3)-.2));o=smin(o,cone(a,vec3(3.,2.6,1.),vec3(-3.4,4.4,1.),.55,.7),.5);r=U(r,vec2(o*big*.9,STEEL));
 r=U(r,vec2(cone(a,vec3(-1.4,4.,.8),vec3(-4.,7.6,1.6),1.15,.1)*big,IVORY));
 float an=atan(a.x,a.z),st=.42,k=clamp(floor(an/st+.5),-4.,4.)*st;vec3 t=vec3(sin(k)*4.2,-.7,cos(k)*3.7+.6);r=U(r,vec2(cone(a,t,t*vec3(.96,1.,.96)+vec3(0,-2.1,0),.72,.08)*big*.85,IVORY));
 return r;}
vec2 head(vec3 p){vec3 q=loc(p,2,6);if(length(q-vec3(-1,2,0))>13.)return vec2(length(q-vec3(-1,2,0))-11.,1);
 vec2 r=vec2(cone(p,J[2].xyz+vec3(-.8,-1.,0),J[1].xyz+vec3(-.4,5.,0),1.9,2.5),FLESH);
 float az=abs(q.z);float h=ell(q-vec3(-.9,.8,0),vec3(3.7,3.6,2.95));
 float face=cone(vec3(q.x,q.y,az*.9),vec3(1.2,.2,.2),vec3(4.1,-3.7,0.),2.35,.5);h=smin(h,face,.7);
 // brow blade sweeping back over the temple
 h=smin(h,rbox(vec3(q.x-1.,q.y-1.75-.2*az+.1*q.x,az-1.3),vec3(2.9,.45,1.75),.35),.35);h=smin(h,cone(q,vec3(2.6,2.6,0),vec3(-6.4,4.4,0),.8,.15),.5);
 // cheek plates
 h=min(h,rbox(vec3(q.x+.7-.25*q.y,q.y+1.6,az-2.85),vec3(1.7,2.3,.4),.35));
 float slit=max(abs(q.y-.35+.2*(q.x-2.)-.42*az)-.5,-(q.x-.35));h=max(h,-max(slit,-(h+.95)));
 // clenched grille
 float gz=abs(fract(az*.85+.5)-.5)/.85;h=max(h,-max(max(gz-.17,abs(q.y+2.2)-1.2),-(q.x-1.7)));r=U(r,vec2(h*.85,STEEL));
 r=U(r,vec2(ell(q-vec3(1.2,.45,0),vec3(2.3,1.5,2.35)),GLOW));
 // a halo grown from his own horns, snapped before it could close
 vec3 c=q-vec3(-2.3,3.6,0.);float hr=arcHorn(c,6.,-1.25,1.75,1.25,.22);hr=min(hr,arcHorn(c,6.,-1.9,-3.72,1.25,.85));
 for(int k=0;k<6;k++){float a=k<4?-.3+float(k)*.5:2.95+float(k-4)*.5;vec2 d=vec2(cos(a),sin(a));hr=min(hr,cone(c,vec3(d*6.2,0),vec3(d*(8.3-.25*abs(float(k)-1.)),0),.5,.07));}
 r=U(r,vec2(hr,IVORY));return r;}
vec2 gun(vec3 p){vec3 q=loc(p,3,9);float bd=rbox(q-vec3(6,1,0),vec3(18,5.5,4),1.);if(bd>2.5)return vec2(bd,5);float open=J[25].y;
 float b=rbox(q-vec3(1.,1.5,0),vec3(5.4,1.9,1.35),.45);b=max(b,-(abs(q.x-2.-q.y*.5)-.17));b=max(b,-rbox(vec3(q.x+1.6,q.y-1.4,q.z+1.4),vec3(1.9,.75,.3),.1));for(int k=0;k<3;k++)b=max(b,-rbox(vec3(q.x-3.6-float(k)*.95,q.y-1.7,q.z+1.4),vec3(.24,1.1,.35),.1));b=min(b,rbox(q-vec3(-.3,-1.2,0),vec3(.8,1.9,.8),.4));
 b=min(b,rbox(q-vec3(1.4,4.1,0),vec3(3.8,.42,.5),.2));b=min(b,rbox(vec3(abs(q.x-1.4)-2.8,q.y-3.6,q.z),vec3(.4,.6,.4),.1));
 b=min(b,cone(q,vec3(5.,-.4,0),vec3(13.,-.1,0),.95,.75));b=min(b,rbox(q-vec3(9.6,-1.4,0),vec3(.7,1.5,.7),.35));vec2 r=vec2(b,GUN);
 r=U(r,vec2(min(rbox(q-vec3(-6.6,1.3+.12*(q.x+6.6),0),vec3(3.,.65,.8),.3),rbox(q-vec3(-9.3,.4,0),vec3(.7,2.2,1.),.4)),GUN));
 // barrel of vertebrae, each with its thorn
 r=U(r,vec2(hose(q,vec3(6.2,1.9,0),vec3(16.,1.9,0),1.85,1.4,6.,.3),IVORY));float n=clamp(floor((q.x-6.8)/1.63+.5),0.,5.);r=U(r,vec2(cone(q,vec3(7.+n*1.63,3.,0),vec3(6.2+n*1.63,5.-n*.18,0),.5,.08),IVORY));
 // muzzle: jaws around a cold light
 for(int k=0;k<2;k++){float s=k==0?1.:-1.;vec3 m=vec3(16.,1.9,0);r=U(r,vec2(min(cone(q,m+vec3(-.6,s*.9,0),m+vec3(2.6,s*(1.9+open*1.1),0),1.,.75),cone(q,m+vec3(2.6,s*(1.9+open*1.1),0),m+vec3(5.8,s*(.75+open*1.9),0),.75,.1)),GUN));}
 r=U(r,vec2(length(q-vec3(16.9,1.9,0))-1.-open*.5,GLOW));
 // the second heart: a round chamber he pumps his pulse into
 vec3 d=q-vec3(4.2,-2.1,0);r=U(r,vec2(max(length(d.xy)-2.35,abs(d.z)-1.2),GUN));r=U(r,vec2(ell(d-vec3(0,0,-.95),vec3(1.45,1.45,.75)),GLOW));
 return r;}
vec2 map(vec3 p){vec2 r=vec2(1e3,0);
 if(uLegs>0.){r=U(r,leg(p,4,-1.));r=U(r,leg(p,8,1.));r=U(r,pelvis(p));}
 if(uTorso>0.){r=U(r,torso(p));r=U(r,arm(p,12,-1.,1.));r=U(r,arm(p,15,1.,.86));r=U(r,head(p));if(J[25].z>0.)r=U(r,gun(p));
  if(J[25].z>0.){float c=1e3,l=0.;for(int k=18;k<24;k++){c=min(c,cone(p,J[k].xyz,J[k+1].xyz,.85,.85));}r=U(r,vec2(c,FLESH));}}
 return r;}
vec3 nrm(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
// Metal painted the arcade way: dark horizon, bright sky, cold bounce from below.
vec3 chrome(vec3 n,float f){float y=n.y+.35*(f-.5)-.12*n.x;vec3 a=mix(hex(0x0b0d14),hex(0x2c3645),smoothstep(-.95,-.45,-abs(y+.55)));a=mix(a,hex(0x05060a),smoothstep(-.25,-.05,y)*.8);a=mix(a,hex(0x4b5d70),smoothstep(.02,.4,y));a=mix(a,hex(0xb4c8d4),smoothstep(.5,.78,y));a=mix(a,hex(0x6d8194),smoothstep(.85,1.,y));return mix(a,hex(0x4a5868)*(.7+.6*f),smoothstep(.86,.99,-n.z)*.75);}
void main(){
 vec3 ro=vec3(uBox.xy+(uv*2.-1.)*uBox.zw,-24.);float t=0.;vec2 h=vec2(1);bool hit=false;
 for(int i=0;i<110;i++){h=map(ro+vec3(0,0,t));if(h.x<.04){hit=true;break;}t+=h.x*.85;if(t>48.)break;}
 if(!hit){o0=vec4(0);o1=vec4(0);o2=vec4(0);return;}
 vec3 p=ro+vec3(0,0,t),n=nrm(p,.12);float m=h.y;
 float ao=0.,s=1.;for(int i=1;i<=5;i++){float d=.16*float(i*i);ao+=s*max(0.,d-map(p+n*d).x)/d;s*=.74;}ao=clamp(1.-ao/2.9,0.,1.);
 float cav=clamp((map(p+n*.5).x+map(p-n*.5).x)/.5,-1.,1.); // above 0 in creases, below 0 on edges
 float edge=smoothstep(.12,.6,-cav),f=fbm3(p*.45),f2=fbm3(p*vec3(1.6,.6,1.6));vec3 a;float g,e=0.;
 if(m<1.5){a=chrome(n,f)*(.8+.4*f2);a=mix(a,hex(0xd6e4ea),edge*.8);float rust=smoothstep(.56,.7,f2)*smoothstep(.45,.7,f);a=mix(a,hex(0x2a1216),rust*.55);g=.95;}
 else if(m<2.5){a=mix(hex(0x8d7d64),hex(0xe6dabc),smoothstep(.3,.7,f+.2*n.y));a=mix(a,hex(0xfff2d8),edge*.5);a*=.8+.4*f2;g=.55;}
 else if(m<3.5){a=mix(hex(0x14121a),hex(0x3a2630),f2);a=mix(a,hex(0x5a4048),edge*.5);g=.85;}
 else if(m<4.5){a=hex(0x5ff2ff);g=.4;e=(.72+.28*f2-.1*n.z)*(1.-J[25].w);}
 else {a=chrome(n,f)*.8;a=mix(a,hex(0x9aa8b4),edge*.8);g=1.;}
 a*=mix(.38,1.,smoothstep(.1,.75,ao))*(1.-.35*max(0.,cav));if(m>3.5&&m<4.5)a=mix(hex(0x5ff2ff),hex(0x141a22),J[25].w);
 o0=vec4(n.x,n.y,-p.z,1);o1=vec4(sqrt(clamp(a,0.,1.)),g);o2=vec4(clamp(e,0.,1.),ao*ao,m/8.,1);
}
