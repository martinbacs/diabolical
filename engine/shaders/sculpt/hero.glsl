// The Unhallowed: the player, sculpted once per animation frame by tools/hero. Never loaded by the game itself.
// Units: soles at y=0, top of the helm near y=39. The hero faces +x and the viewer looks along +z.
#include "kit.glsl"
in vec2 uv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec4 J[32],M[12],uBox;uniform float uLegs,uTorso;
// Which way the viewer looks at him: columns are right, up and away. Depth is pressed flat by uDeep where he stretches far into the picture.
uniform vec3 uRight,uUp,uAway;uniform float uDeep;
const float STEEL=1.,IVORY=2.,FLESH=3.,GLOW=4.,GUN=5.;
vec3 loc(vec3 p,int o,int m){p-=J[o].xyz;return vec3(dot(p,M[m].xyz),dot(p,M[m+1].xyz),dot(p,M[m+2].xyz));}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// Along-the-bone space: x points to the front of the limb, y runs from a to b, z is depth.
vec3 along(vec3 p,vec3 a,vec3 b){vec2 w=normalize(b.xy-a.xy);p-=a;p.z-=(b.z-a.z)*clamp(dot(p.xy,w)/max(length(b.xy-a.xy),.1),0.,1.);return vec3(dot(p.xy,vec2(-w.y,w.x)),dot(p.xy,w),p.z);}
const float PLATE=7.;
// Living armour: PT remembers where on its plate a point is, so light can run along it. w: 1 gills, 2 veins, 3 both, 0 plain.
vec4 PT;float PD;vec2 V(vec2 r,float d,vec3 l,float style){if(d<PD){PD=d;PT=vec4(l,style);}return d<r.x?vec2(d,PLATE):r;}
// A muscle-shaped plate over the front of a limb: swells to rm, ends in a point below.
float husk(vec3 q,float y0,float y1,float r0,float rm,float r1,float point){float h=clamp((q.y-y0)/(y1-y0),0.,1.);float r=mix(mix(r0,rm,smoothstep(0.,.38,h)),r1,smoothstep(.38,1.,h));float d=length(q.xz*vec2(.92,1.))-r;d=smax(d,y0-q.y-.55*q.x,.25);return smax(smax(d,q.y-y1-point*q.x,.25),-q.x-1.,.25)*.8;}
vec2 leg(vec3 p,int i,float sd){
 vec3 H=J[i].xyz,K=J[i+1].xyz,A=J[i+2].xyz;vec2 fd=J[i+3].xy;float bd=min(min(length(p-(H+K)*.5)-8.,length(p-(K+A)*.5)-8.5),length(p-A-vec3(fd*2.,0))-7.);if(bd>2.)return vec2(bd,3);
 vec3 t=along(p,H,K),s=along(p,K,A);float LT=length(K-H),LS=length(A-K);
 vec2 r=vec2(min(muscle(p,H,K,2.1,2.4,1.3,5.),muscle(p,K,A,1.3,1.7,.8,5.)),FLESH);
 r=V(r,husk(t,.4,LT-1.2,2.35,2.75,1.75,.6),vec3(t.y,t.z,t.x),1.);
 // greave: rises to a blade over the knee, flares at the calf, and runs down into the foot
 float g=husk(s,.7,LS-.2,2.,2.55,1.05,.3);g=smin(g,cone(s,vec3(1.5,2.6,0),vec3(3.1,-2.6,0),1.15,.1),.8);g=smin(g,cone(s,vec3(-.8,2.6,0),vec3(-2.9,.2,0),.95,.1),.6);r=V(r,g,vec3(s.y,s.z,s.x),1.);
 // foot: one long talon
 vec3 f=p-A;f=vec3(dot(f.xy,fd),dot(f.xy,vec2(-fd.y,fd.x)),f.z);
 float b=smin(cone(f,vec3(-1.,-1.3,0),vec3(2.,-1.7,0),1.3,1.),cone(f,vec3(1.6,-1.6,0),vec3(5.8,-2.4,0),1.1,.18),.5);b=smin(b,cone(f,vec3(.2,.9,0),vec3(-.4,-1.4,0),1.,1.2),.5);b=min(b,cone(f,vec3(-1.6,-1.4,0),vec3(-3.4,-.3,0),.7,.08));b=smax(b,-(f.y+2.75),.15);return V(r,b*.95,f,0.);}
vec2 pelvis(vec3 p){vec3 q=loc(p,0,0);if(length(q)>8.)return vec2(length(q)-6.,1);
 vec2 r=vec2(smin(ell(q,vec3(2.4,2.3,3.4)),cone(q,vec3(0,.6,0),vec3(0,3.,0),2.1,2.),.8),FLESH);
 float c=smax(ell(q-vec3(.3,.9,0),vec3(2.9,1.7,3.7)),-(q.y+.55+.3*abs(q.z)),.3);c=smin(c,cone(q,vec3(2.1,.7,0),vec3(1.9,-3.6,0),1.35,.15),.7);return V(r,c*.9,vec3(q.y,q.z,q.x),0.);}
vec2 torso(vec3 p){vec3 q=loc(p,1,3);float bd=length(q-vec3(-1,1,0))-11.;if(bd>3.)return vec2(bd,1);
 vec2 r=vec2(hose(p,J[0].xyz+vec3(0,1.4,0),J[1].xyz+vec3(0,-1.,0),2.1,2.7,4.,.13),FLESH);r=U(r,vec2(ell(q-vec3(-.3,.8,0),vec3(3.2,4.9,5.)),FLESH));
 // ribcage: a deep V of grown plate with two swept breast shells
 float w=smoothstep(-4.4,3.6,q.y);float c=smax(length(vec2(q.x*1.12-.2,q.z*.72))-mix(1.7,3.75,w),abs(q.y-.6+.2*q.x)-4.1,.5);
 vec3 z=vec3(q.x-1.5,q.y-2.-.2*abs(q.z),abs(q.z)-2.5);c=smin(c,ell(z,vec3(2.75,2.1,2.7)),.35);c=max(c,-(abs(q.z)-.16)*step(-3.4,q.y)-step(q.x,0.)*9.);r=V(r,c*.75,vec3(q.y,q.z,q.x),4.);
 // a burning slit under each breast shell
 vec3 g=vec3(q.x-2.75,q.y-.05-.42*(abs(q.z)-2.1),abs(q.z)-2.1);r=U(r,vec2(ell(g,vec3(1.15,.62,1.75)),GLOW));
 // the heart: a cell of light in his spine
 r=U(r,vec2(ell(q-vec3(-3.9,.8,0),vec3(1.2,2.5,1.4)),GLOW));for(int k=0;k<3;k++){float y=2.7-float(k)*1.9;r=U(r,vec2(cone(q,vec3(-2.6,y+.5,0),vec3(-5.7,y-.5,0),.8,.12),STEEL));}
 // raised collar, open at the throat
 float k=max(abs(length(q.xz*vec2(.95,.8)-vec2(-.4,0))-2.9-.18*(q.y-4.))-.3,abs(q.y-4.9+.32*q.x)-1.5);k=max(k,q.x-1.9);return V(r,k*.8,q,0.);}
vec2 arm(vec3 p,int i,float sd,float big){vec3 S=J[i].xyz,E=J[i+1].xyz,W=J[i+2].xyz;float bd=min(length(p-S)-6.5,min(length(p-(S+E)*.5)-6.5,length(p-(E+W)*.5)-6.5));if(bd>2.)return vec2(bd,1);
 vec2 r=vec2(min(muscle(p,S,E,1.6,1.75,1.15,5.),cone(p,E,W,1.2,.95)),FLESH);
 // gauntlet: slim at the elbow, flared at the wrist, with one fin
 vec3 f=along(p,E,W);float L=length(W-E);float g=smax(length(f.xz)-mix(1.3,2.05,smoothstep(.05,.7,f.y/L)),abs(f.y-L*.47)-L*.36,.25)*.85;vec3 u=normalize(E-W);g=smin(g,cone(p,E-u*2.6-vec3(0,.9,0),E+u*2.2-vec3(0,1.3,0),.85,.08),.5);r=V(r,g,vec3(f.y,f.z,f.x),1.);
 // hand with claws
 r=U(r,vec2(rbox(p-W,vec3(1.25,1.15,1.25),.6),GUN));for(int k=0;k<3;k++){float z=(float(k)-1.)*.95;r=U(r,vec2(cone(p,W-u*.8+vec3(0,.7,z),W-u*2.3+vec3(0,-.7,z),.42,.08),GUN));}
 // shoulder: a broad carapace, drawn back to a blunt point, cracked with light
 vec3 q=p-S;vec3 a=vec3(dot(q,M[3].xyz),dot(q,M[4].xyz),dot(q,M[5].xyz));a.z*=sd;a/=big;
 float o=ell(a-vec3(-.1,.8,.9),vec3(4.25,3.8,3.6));o=smin(o,cone(a,vec3(-1.4,1.7,1.),vec3(-3.9,1.9,1.4),1.9,.9),1.1);o=smax(o,-(a.y+1.2-.18*a.z),.35);o=max(o,-(abs(a.y+.05-.12*a.z)-.15));return V(r,o*big*.9,a,3.);}
vec2 head(vec3 p){vec3 q=loc(p,2,6);if(length(q)>9.)return vec2(length(q)-7.,1);
 vec2 r=vec2(cone(p,J[2].xyz+vec3(-.6,-1.,0),J[1].xyz+vec3(-.2,4.,0),1.4,1.8),FLESH);float az=abs(q.z);
 // helm: one smooth shell, a low crest, a narrow jaw
 float h=ell(q-vec3(-.5,.7,0),vec3(3.2,3.05,2.5));h=smin(h,cone(vec3(q.x,q.y,az*.9),vec3(1.,-.2,.2),vec3(2.5,-2.9,0.),1.95,.55),.7);h=smin(h,cone(q,vec3(1.2,2.2,0),vec3(-2.9,1.5,0),.95,.9),.6);
 h=max(h,-(abs(length(q.xy-vec2(-1.2,.2))-1.55)-.13));
 // hooked eye-slits that run down into the cheeks
 float e=max(abs(q.y-.55-.42*az+.1*(q.x-2.))-.42,-(q.x-.2)),k=max(max(abs(az-1.15+.28*(q.y+.6))-.27,abs(q.y+.7)-1.15),-(q.x-.8));e=min(e,k);h=max(h,-max(e,-(h+.85)));r=V(r,h*.85,q,0.);
 return U(r,vec2(min(ell(q-vec3(.75,.5,0),vec3(2.3,1.25,2.05)),ell(q-vec3(1.45,-.9,0),vec3(1.7,1.5,1.35))),GLOW));}
vec2 gun(vec3 p,int o){vec3 q=loc(p,o,9);float bd=rbox(q-vec3(3.5,1,0),vec3(13.5,4.5,3),1.);if(bd>2.5)return vec2(bd,5);float open=J[25].y;
 // grown, not built, and short, so that he can turn it on what stands right before him: a husk that narrows to a throat of light
 float b=smin(ell(q-vec3(.8,1.4,0),vec3(5.8,1.95,1.35)),cone(q,vec3(2.,1.8,0),vec3(8.8,1.9,0),1.4,.95),.8);b=min(b,rbox(q-vec3(-.4,-.9,0),vec3(.65,1.5,.6),.3));b=smin(b,cone(q,vec3(-3.,1.2,0),vec3(-7.2,.6,0),1.15,.75),.6);b=smin(b,cone(q,vec3(3.4,.4,0),vec3(7.4,.2,0),.8,.55),.5);b=min(b,cone(q,vec3(-1.5,3.1,0),vec3(3.4,3.3,0),.35,.2));
 vec2 r=vec2(b*.9,GUN);
 // three slats of light down the barrel
 for(int k=0;k<3;k++){float x=3.2+float(k)*2.1;r=U(r,vec2(rbox(q-vec3(x,1.85,-1.05+float(k)*.12),vec3(.75,.32,.35),.12),GLOW));}
 for(int k=0;k<2;k++){float s=k==0?1.:-1.;vec3 m=vec3(8.4,1.9,0);r=U(r,vec2(min(cone(q,m+vec3(-.6,s*.6,0),m+vec3(2.6,s*(1.45+open*.8),0),.8,.6),cone(q,m+vec3(2.6,s*(1.45+open*.8),0),m+vec3(5.6,s*(.5+open*1.5),0),.6,.08)),GUN));}
 return U(r,vec2(length(q-vec3(10.8,1.9,0))-.95-open*.7,GLOW));}
vec2 body(vec3 p){vec2 r=vec2(1e3,0);PD=1e3;
 if(uLegs>0.){r=U(r,leg(p,4,-1.));r=U(r,leg(p,8,1.));r=U(r,pelvis(p));}
 // uTorso: 1 everything above the hips, 2 without the near arm, 3 only the near arm and the rifle
 if(uTorso>0.&&uTorso<2.5){r=U(r,torso(p));r=U(r,arm(p,15,1.,.86));r=U(r,head(p));}
 if(uTorso==1.||uTorso>2.5){r=U(r,arm(p,12,-1.,1.));if(J[25].z>0.)r=U(r,gun(p,3));if(J[25].z>1.)r=U(r,gun(p,18));}
 return r;}
vec2 map(vec3 p){p.y-=24.;return body(p.x*uRight+p.y*uUp+p.z*uAway+vec3(0,24,0));}
vec3 nrm(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
// Black steel: each plane gets one flat tone, light on top, dark below, so a plate reads as a single shape.
vec3 metal(vec3 n){vec3 a=mix(hex(0x0d1017),hex(0x2e3a4a),smoothstep(-.35,-.05,n.y));a=mix(a,hex(0x4a5a6d),smoothstep(.15,.4,n.y));a=mix(a,hex(0x9db2c2),smoothstep(.62,.8,n.y));return a*(1.-.35*smoothstep(.2,.7,-n.x));}
void main(){
 vec3 ro=vec3(uBox.xy+(uv*2.-1.)*uBox.zw,-24./uDeep);float t=0.;vec2 h=vec2(1);bool hit=false;
 for(int i=0;i<150;i++){h=map(ro+vec3(0,0,t));if(h.x<.04){hit=true;break;}t+=h.x*.85;if(t>48./uDeep)break;}
 if(!hit){o0=vec4(0);o1=vec4(0);o2=vec4(0);return;}
 vec3 p=ro+vec3(0,0,t),n=nrm(p,.12);float m=h.y;
 float ao=0.,s=1.;for(int i=1;i<=5;i++){float d=.16*float(i*i);ao+=s*max(0.,d-map(p+n*d).x)/d;s*=.74;}ao=clamp(1.-ao/2.9,0.,1.);
 float cav=clamp((map(p+n*.5).x+map(p-n*.5).x)/.5,-1.,1.); // above 0 in creases, below 0 on edges
 float edge=smoothstep(.12,.6,-cav),f=fbm3(p*.45),f2=fbm3(p*vec3(1.6,.6,1.6));vec3 a;float g,e=0.;
 if(m<1.5){a=metal(n)*(.94+.12*f2);a=mix(a,hex(0xaebfcd),edge);g=.9;}
 else if(m<2.5){a=mix(hex(0x9c8f78),hex(0xe8dfc8),smoothstep(-.4,.6,n.y));g=.5;}
 else if(m<3.5){a=mix(hex(0x07070b),hex(0x16161f),smoothstep(-.2,.9,n.y));g=.35;}
 else if(m>6.5){map(p);vec3 l=PT.xyz;a=metal(n)*(.5+.3*f2);a=mix(a,hex(0x7f93a4),edge*.8);g=.9;
  // gills: short ticks in a band beside the seam; veins: thin cracks that wander over the shell
  float w=PT.w;if(w==1.)e=step(abs(fract((l.x+l.z*.5)/1.55)-.5),.19)*step(abs(l.z-.15),1.05-.035*(l.x-3.4)*(l.x-3.4))*step(1.5,l.x)*step(l.x,7.2);if(w==4.)e=step(abs(fract(l.x/1.5)-.5),.2)*step(abs(l.y),.75)*step(l.x,-.7);
  if(w==3.){if(length(l.xy-vec2(1.6,.9))<.75)e=1.;float v=abs(vn3(l*.62+7.)*2.-1.)+.12*vn3(l*1.7);e=max(e,step(v,.13)*step(.9,l.y));e=max(e,step(abs(fract(atan(l.x,l.z)*2.1)-.5),.2)*step(l.y,-.3)*step(-1.05,l.y));}
  if(e>.5){a=hex(0x36c4dc);e=.4*(1.-J[25].w);}}
 else if(m<4.5){a=hex(0x5ff2ff);g=.4;e=(.72+.28*f2-.1*n.z)*(1.-J[25].w);}
 else {a=metal(n)*.5;a=mix(a,hex(0x9aa8b4),edge*.8);g=1.;}
 a*=mix(.38,1.,smoothstep(.1,.75,ao))*(1.-.35*max(0.,cav));if(m>3.5&&m<4.5||e>.3)a=mix(m<4.5?hex(0x5ff2ff):a,hex(0x141a22),J[25].w);
 o0=vec4(n.x,n.y,-p.z*uDeep,1);o1=vec4(sqrt(clamp(a,0.,1.)),g);o2=vec4(clamp(e,0.,1.),ao*ao,m/8.,1);
}
