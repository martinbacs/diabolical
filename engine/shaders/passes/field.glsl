#include "../common/noise.glsl"
#include "./hers.glsl"
// The quantum field: an even lattice of faint points in black space. What is in here says where a point of it is now.
uniform sampler2D uStill,uLens,uFlow;uniform mat4 uPV;uniform vec4 uAt,uHero,uHole[8],uMood,uRing;uniform vec3 uMid;uniform vec4 uKick[4];uniform float uBreath;/* the music: where a kick went off, seconds since, how hard; and how far the long waves are drawn in or out by the bass */uniform vec2 uSize,uRes;uniform float uT,uCalm,uLull;/* uLull, 0..1: how far the field holds still, because others are to be looked at now */
// uMood, each 0..1: a tide runs through it; something huge moves beneath it; it winds to and fro as a storm; it is drawn in towards him. uMid: where that is, and how far the waves have come. uRing: a ring that runs out when a wave of them begins: x, z, seconds, how strong.
const float STEP=14.;
void wave(float way,float k,float v,float s,float a,vec2 p,inout vec2 d,inout float h){vec2 q=vec2(cos(way),sin(way));float f=dot(p,q)*k-uMid.z*v+s;d+=q*cos(f)*a;h+=sin(f)*a;}
// Long waves, always. They lift the points and press them together, and only their crests give light. Returns the crest, about -1..1.
float swell(vec2 p,out vec2 d){d=vec2(0.);float h=0.,own=(1.-.45*max(uMood.z,uMood.w))*(1.-.62*uLull);wave(.30,.020,.42,7.,6.*own,p,d,h);wave(1.55,.027,.55,2.,4.5*own,p,d,h);wave(2.75,.015,.33,4.,8.*own,p,d,h);
 if(uMood.x>0.){vec2 q=vec2(.83,.55);float f=dot(p,q)*.030-uMid.z*1.5,a=12.*uMood.x;d+=q*cos(f)*a;h+=(sin(f)+.35*sin(f*2.+1.))*a;}
 vec2 z=p-uMid.xy;float r=length(z)+.01;vec2 o=z/r;
 if(uMood.y>0.){/* it goes round him, a long back with ribs, and the field lies on it */float t=uMid.z*.30;vec2 c=vec2(cos(t),sin(t)*.72)*112.,w=normalize(vec2(-sin(t),cos(t)*.72)),b=z-c;float u=dot(b,w),v=dot(b,vec2(-w.y,w.x))+14.*sin(u*.021-uMid.z*1.1),body=exp(-u*u/22000.),spine=exp(-v*v/260.),side=exp(-v*v/2600.),rib=.5+.5*cos(u*.19+abs(v)*.055);d+=vec2(-w.y,w.x)*sign(v)*min(abs(v),26.)*-.34*body*side*uMood.y;h=mix(h,-9.+(spine*46.+side*rib*30.)*body,min(1.,body*(side+.25))*uMood.y);}
 if(uMood.z>0.){/* two long arms that wind round him, and the points run along them */float way=atan(z.y,z.x),f=way*2.+log(r+30.)*3.4-uMid.z*1.5,a=uMood.z*smoothstep(20.,90.,r),c=cos(f);d+=(vec2(-o.y,o.x)*15.+o*6.)*sin(f)*a;h=mix(h,h*.35,uMood.z)+(22.*c*abs(c)+6.*cos(f*.5+r*.05))*a;}
 if(uMood.w>0.){float f=r*.045+uMid.z*3.4,c=cos(f);d-=o*min(14.,r*.3)*(.5+.5*sin(f))*uMood.w;h+=26.*c*abs(c)*uMood.w;}
 return h/18.5;}
// It rides on whatever moves the field under it. x, height, z, and how much it is stirred. gone: it is at the edge of what is drawn, or a hole has it.
vec4 ride(vec2 p,out float gone){vec2 u=(p/uAt.z-uAt.xy)/uSize,c=min(u,1.-u),v=clamp(u,.004,.996);vec2 g=textureLod(uLens,v,0.).xy;vec4 f=textureLod(uFlow,v,0.),m=textureLod(uStill,v,0.);vec2 push=f.xy*.14;push*=min(1.,15./(length(push)+.01));gone=1.-smoothstep(0.,.12,min(c.x,c.y));
 // Near a hole the points of the lattice give way to those that are falling.
 float held=0.;for(int i=0;i<8;i++){vec4 h=uHole[i];if(h.z>0.){float r=length(h.xy-p),k=clamp((h.z-r)/(h.z-h.w),0.,1.);held=max(held,k);vec2 w=(h.xy-p)/max(r,.1);push+=(w*.5-vec2(-w.y,w.x)*.55)*k*h.z*.30;}}gone=max(gone,smoothstep(.06,.24,held));
 float free=1.-smoothstep(0.,.35,held);vec2 q=p+push-g*9./(1.+.5*length(g))*free;float y=textureLod(uStill,clamp((q/uAt.z-uAt.xy)/uSize,.004,.996),0.).x;return vec4(q.x,y+1.,q.y,min(1.6,f.z*mix(.28,1.25,free)+free*(.30*smoothstep(.15,1.3,length(g)))));}
uniform float uLeave;/* how far the field has torn loose and made room for hers: 0..1, and 2 for good */
// Where he goes: x, z, seconds since, how hard. The points give way before him and to both sides, lie a little lower, and close again behind him without a tremor.
uniform vec4 uStep[18];
vec2 part(vec2 p,out float low){vec2 a=vec2(0.);low=0.;for(int i=0;i<18;i++){vec4 s=uStep[i];if(s.w<=0.)continue;vec2 d=p-s.xy;float r2=dot(d,d),k=s.w*smoothstep(0.,.16,s.z)*exp(-s.z*1.7);a+=d/(sqrt(r2)+5.)*exp(-r2/680.)*k;low+=exp(-r2/420.)*k;}
 float L=length(a);low=1.-exp(-low*.8);return a*(13.*(1.-exp(-L*.75))/(L+.001));}
// Each kick goes through the field once, like through the skin of a drum: a low, broad lift that runs outwards and is gone. It moves the points and gives no light, so nothing flickers, and it is never half as high as a ridge, far broader and without colour, so nobody jumps it.
float dance(vec2 p,out vec2 away){float h=0.;away=vec2(0.);for(int i=0;i<4;i++){vec4 k=uKick[i];if(k.w<=0.)continue;vec2 z=p-k.xy;float r=length(z)+.01,o=r-k.z*330.;o/=o>0.?30.:78.;float a=k.w*exp(-o*o)*smoothstep(0.,.10,k.z)*exp(-r/300.)*smoothstep(1.5,.9,k.z);h+=a;away+=z/(r+12.)*a*-o;}return h;}
float dim(vec2 q){float d=length(q-uHero.xy);return .30+.70*exp(-d*d/62000.);}
// Grey, and after her blow the dark red of her web.
vec3 tone(float l,float hot,float warm){return mix(mix(vec3(.62,.65,.72),vec3(.92,.94,1.),clamp(l*2.,0.,1.)),mix(vec3(.46,.030,.040),vec3(.80,.24,.24),clamp(hot,0.,1.)),warm)*l*mix(1.,1.5,warm);}
