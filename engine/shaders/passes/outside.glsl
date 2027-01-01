#include "../common/noise.glsl"
// Outside. Someone has been sitting here the whole time with the level in their hands.
// Two views of one place: first what it sees, the glass shrinking between its thumbs, then what the glass sees: its face, and him, standing on the edge.
in vec2 uv;out vec4 o;uniform sampler2D uC;uniform float uAsp,uT;uniform vec2 uRes;
const float CUT=4.9;int mat0;
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,v=b-a;float h=clamp(dot(q,v)/dot(v,v),0.,1.);return length(q-v*h)-mix(r,s,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// How dark it has become: the glass goes out at the end.
float life(){return uT<8.9?1.:uT<10.1?.45+.55*step(.45,vn(vec2(uT*17.,2.))):0.;}
// One hand on one side of the glass: four long fingers over its back, a thumb over its front. Each joint moves a little, never together.
float hand(vec3 p){
 float d=cap(p,vec3(2.15,-.55,-.15),vec3(3.3,-2.6,-1.3),.34,.46);d=smin(d,length((p-vec3(2.1,-.15,-.1))*vec3(1.,.72,1.))-.42,.4);
 for(int i=0;i<4;i++){float j=float(i),y=.62-.42*j,tap=.10*sin(uT*1.7+j*1.9)*step(CUT,uT)+.03*sin(uT*.9+j);vec3 a=vec3(2.05,y*.75-.05,.12),b=vec3(1.72,y+.13,.50+tap),c=vec3(1.05,y+.05-.03*j,.52+tap*1.4),e=vec3(.52+.07*j,y-.14,.31+tap*.5);float f=min(cap(p,a,b,.165,.135),cap(p,b,c,.14,.105));f=min(f,cap(p,c,e,.105,.045));f=min(f,length(p-b)-.165);f=min(f,length(p-c)-.128);d=smin(d,f,.09);}
 float tip=.05*sin(uT*3.1)*step(uT,CUT);float t=min(cap(p,vec3(2.05,-.25,-.25),vec3(1.78,-.05,-.48),.19,.15),cap(p,vec3(1.78,-.05,-.48),vec3(1.38,.10+tip,-.34),.145,.07));return smin(d,t,.1);}
// The head: long and narrow, pits where the eyes should be, too little of everything else. When it finds him it does not smile. It tilts its head.
vec3 head(vec3 p){p-=vec3(0.,2.35,-1.75);float nod=.05*sin(uT*.6)+.16+.20*smoothstep(8.2,9.,uT),tip=.03*sin(uT*.37)+.36*smoothstep(8.5,9.7,uT);p.xy=mat2(cos(tip),sin(tip),-sin(tip),cos(tip))*p.xy;p.yz=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*p.yz;return p;}
float face(vec3 p){
 if(length(p-vec3(0.,2.4,-1.7))>2.3)return length(p-vec3(0.,2.4,-1.7))-2.;p=head(p);vec3 q=vec3(abs(p.x),p.yz);
 float d=length((p-vec3(0.,.30,-.05))*vec3(1.10,.80,.95))-1.06;d=smin(d,length((p-vec3(0.,-.92,.30))*vec3(1.55,.72,1.15))-.66,.55);
 d=smin(d,cap(q,vec3(.06,.30,1.02),vec3(.74,.46,.66),.12,.13),.20);d=smin(d,cap(q,vec3(.60,-.28,.70),vec3(.74,-.10,.30),.15,.15),.25);d=smin(d,cap(p,vec3(0.,.25,1.05),vec3(0.,-.34,1.16),.05,.085),.16);
 float pit=length((q-vec3(.36+.10*q.y,.0,1.16))*vec3(1.,.86,.72))-.315;float k=.16,h=clamp(.5-.5*(d+pit)/k,0.,1.);d=mix(d,-pit,h)+k*h*(1.-h);
 float hollow=length((q-vec3(.56,-.78,.86))*vec3(1.3,.62,1.))-.27;h=clamp(.5-.5*(d+hollow)/.3,0.,1.);d=mix(d,-hollow,h)+.3*h*(1.-h);
 d=min(d,9.);float nose=length((q-vec3(.055,-.37,1.24))*vec3(1.6,.8,1.))-.05;d=max(d,-nose);
 float gape=.012+.075*smoothstep(8.6,10.,uT)*(1.-q.x*1.6),m=max(max(abs(p.y+.93+.10*q.x*q.x+.012*sin(p.x*21.))-gape,q.x-.47),.55-p.z);d=max(d,-m);
 // Skin that has dried on it: folds round the pits and across the brow.
 float fold=.5+.5*sin(length(q.xy-vec2(.36,0.))*34.+3.*vn(p.xy*4.));d-=.011*fold*smoothstep(.95,.35,length(q.xy-vec2(.36,0.)))+.022*vn(p.xy*8.);return d*.72;}
float eyes(vec3 p){p=head(p);return length(vec3(abs(p.x)-.37,p.y-.0,p.z-.80))-.17;}
// Hair, parted and wet, that has never been cut.
float hair(vec3 p){vec3 q=head(p);float a=atan(q.x,q.z+.2),r=length(q.xz+vec2(0.,.2)),strand=.045*sin(a*26.+1.6*sin(q.y*1.7+a*5.))+.03*vn(vec2(a*16.,q.y*1.3));
 float d=length((q-vec3(0.,.30,-.16))*vec3(1.,.84,.92))-1.27+strand;float fall=max(abs(r-1.16-.10*sin(a*7.)+.10*q.y*q.y*.2)-.07+strand,q.y-.3);d=min(d,fall);
 float part=.80*smoothstep(1.50,.55,q.y)+.05*sin(q.y*6.);d=max(d,min(part-abs(q.x),q.z-.05));return d*.55;}
// Cords from its scalp into the back of the glass.
float cords(vec3 p){float d=9.;for(int i=0;i<6;i++){float j=float(i)-2.5;vec3 a=vec3(j*.50,3.4,-1.35),b=vec3(j*.46,.93,0.);d=min(d,cap(p,a,b,.020,.014));}return d;}
float map(vec3 p,bool whole){
 vec3 h=vec3(abs(p.x),p.yz);float d=box(p,vec3(1.78,1.02,.16),.10),n;mat0=0;d=max(d,-box(p-vec3(0.,0.,-.17),vec3(1.60,.90,.06),.01));
 n=hand(h);if(n<d){d=n;mat0=1;}if(whole){n=face(p);if(n<d){d=n;mat0=1;}n=eyes(p);if(n<d){d=n;mat0=3;}n=hair(p);if(n<d){d=n;mat0=2;}n=cap(h,vec3(0.,.2,-2.4),vec3(2.7,-.9,-2.5),.9,.55);if(n<d){d=n;mat0=2;}}n=cords(p);if(n<d&&whole){d=n;mat0=2;}return d;}
void main(){
 vec2 s=(uv*2.-1.)*vec2(uAsp,1.);bool whole=uT>=CUT;vec3 ro,at;float lens=2.1;
 if(!whole){float k=smoothstep(.15,4.4,uT);k=k*k*(3.-2.*k);ro=mix(vec3(0.,0.,-2.02),vec3(.0,.85,-5.2),k);at=mix(vec3(0.,0.,0.),vec3(0.,-.15,0.),k);}
 else{float k=smoothstep(CUT,11.5,uT);ro=mix(vec3(.9,.35,6.6),vec3(.35,.62,5.5),k);at=mix(vec3(0.,1.35,-.6),vec3(0.,1.55,-.6),k);}
 vec3 w=normalize(at-ro),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w),rd=normalize(s.x*u+s.y*v+lens*w);
 float t=0.,d=0.;int m=0;bool hit=false;for(int i=0;i<84;i++){d=map(ro+rd*t,whole);if(d<.0025*t){hit=true;m=mat0;break;}t+=d;if(t>14.)break;}
 float on=life(),beat=.92+.08*sin(uT*7.)*sin(uT*3.1);vec3 c=vec3(.004,.004,.007)*(1.-.5*length(s)),gold=vec3(1.,.50,.20),p=ro+rd*t;
 if(hit){
  vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*map(p+e*.006,whole);}n=normalize(n);
  // All light comes out of the glass, towards the one who holds it.
  vec3 L=vec3(clamp(p.x,-1.4,1.4),clamp(p.y,-.7,.7),-.35)-p;float q=dot(L,L);L/=sqrt(q);float face0=max(0.,dot(n,L)),in0=smoothstep(.12,-.35,p.z),fall=1./(1.+.42*q);float rough=vn(p.xy*7.+p.z*5.),fine=vn(p.xy*23.+p.zx*19.);
  vec3 al=m==0?vec3(.055,.05,.055):m==2?vec3(.05,.04,.045):vec3(.36,.29,.25)*(.72+.4*rough)*(.85+.3*fine);if(m==3)al=vec3(.02);
  c=al*gold*face0*fall*in0*3.6*on*beat;c+=al*vec3(.10,.16,.24)*(.16+.55*max(0.,dot(n,normalize(vec3(-.5,.75,.35)))))*.75*(whole?1.:.55);float rim=pow(1.-max(0.,-dot(n,rd)),3.);c+=vec3(.05,.10,.16)*rim*.55+gold*rim*in0*fall*.5*on;
  if(m==0&&p.z<-.10&&abs(p.x)<1.60&&abs(p.y)<.90&&n.z<-.5){vec2 g=vec2(-p.x/1.60,p.y/.90);c=texture(uC,g*vec2(min(1.,1.7778/uAsp),min(1.,uAsp/1.7778))*.5+.5).rgb*on*1.1;}
  if(m==3){ // it finds him
   float find=smoothstep(7.9,8.3,uT);vec3 to=normalize(mix(vec3(.25*sin(uT*.7),-.2,.25),vec3(-.95,1.15,.1),find)-vec3(sign(p.x)*.43,2.5,-.9));to.xy*=.75;to=normalize(to+vec3(0.,0.,.9));float a=dot(n,to);vec3 sd=normalize(cross(vec3(0.,1.,0.),to));float slit=smoothstep(.05,.10,abs(dot(n,sd)));c+=vec3(1.,.60,.18)*smoothstep(.84,.95,a)*slit*(.10+1.3*find)*mix(.55,1.,on);float sp=pow(max(0.,dot(reflect(rd,n),normalize(vec3(.1,-.8,.6)))),40.);c+=gold*sp*.5*on;}
  c*=exp(-max(0.,t-6.)*.10);
 }
 // What spills round the glass into the dust of the room.
 if(whole){float g=exp(-length((s-vec2(0.,-.42))*vec2(.55,1.1))*2.1);c+=gold*g*.045*on*beat;}
 // Him: as small as he has always been to it. He pulls himself over the edge, stands, and looks up.
 if(whole){float up=smoothstep(5.9,7.4,uT);vec3 foot=vec3(-.95,1.02-.20*(1.-up),.08),r=foot-ro;float z=dot(r,w);vec2 a=vec2(dot(r,u),dot(r,v))/z*lens;float px=2./uRes.y;vec2 e=(s-a)/px;float cut=dot(vec3(-.95,1.02,.17)-ro,v)/z*lens;
  if(s.y>cut-px*.5){vec2 i=floor(e+.5);float body=0.;if(i.y>=0.&&i.y<5.&&abs(i.x)<2.&&!(i.x==0.&&i.y<4.))body=1.;if(i.y>=5.&&i.y<11.&&abs(i.x)<2.)body=1.;if(i.y>=11.&&i.y<14.&&abs(i.x-.5)<1.5)body=1.;if(abs(i.y-8.)<1.&&i.x>1.&&i.x<7.)body=1.;if(body>.5)c=vec3(.010,.014,.020)+vec3(.02,.05,.07)*step(1.,i.x);if(i.y==12.&&i.x>=0.&&i.x<3.)c=vec3(.35,2.1,2.6);if(i.y==8.&&i.x==0.)c=vec3(.2,1.2,1.5);}
  c+=vec3(.05,.45,.6)*.5*up*exp(-length(e-vec2(0.,8.))*.085);}
 // Its own lids: between the two views, and the last thing there is.
 float shut=max(smoothstep(4.55,4.85,uT)*(1.-smoothstep(4.95,5.5,uT)),0.),y=abs(s.y+.1*s.x*s.x);c*=1.-smoothstep(1.-shut*1.15-.05,1.-shut*1.15+.04,y*.9)*step(.001,shut);c*=smoothstep(0.,.25,uT)*(1.-smoothstep(11.6,12.3,uT));o=vec4(max(c,0.),1.);
}
