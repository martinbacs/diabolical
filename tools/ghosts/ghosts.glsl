#version 300 es
// What the field makes of itself: dots that hang on a body nobody has seen. uWho 0 a ghost, 1 the Gathered, 2 the choirmaster, 3 the tongue. uPose: time 0..1, act 0..1, knit 0..1
precision highp float;out vec4 o;uniform vec2 uAt,uCell;uniform vec4 uPose;uniform int uWho;
float h11(float n){return fract(sin(n*127.1)*43758.5453);}float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
float W(){return uPose.x*6.2831853;}
// A hand with long fingers, pointing along d.
float hand(vec3 p,vec3 a,vec3 d,float s,float open){vec3 u=normalize(cross(d,vec3(.2,1.,.1))),v=cross(u,d);float r=cap(p,a,a+d*2.2*s,1.1*s,1.3*s);for(int i=0;i<4;i++){float f=float(i)-1.5;vec3 k=a+d*2.4*s+u*f*.85*s,m=k+(d+u*f*.28*open+v*.25)*3.*s,e=m+(d+u*f*.15*open-v*.45)*3.2*s;r=smin(r,min(cap(p,k,m,.55*s,.42*s),cap(p,m,e,.42*s,.1*s)),.4*s);}return r;}
// 1 cloth of the field, 2 the hollow, 3 what hurts, 4 where it can be hurt
vec2 wraith(vec3 p){float t=W(),a=uPose.y;vec3 H=vec3(4.+a*5.,31.-a*4.+sin(t),0.);
 // A sheet thrown over somebody. It falls from the head and the shoulders and runs out into the field.
 float y=clamp(p.y/26.,0.,1.),sway=sin(p.y*.16-t)*2.2*(1.-y);vec3 q=p-vec3(mix(-5.+sway,2.+a*2.,y),0.,sin(p.y*.12+t)*1.3*(1.-y));float an=atan(q.z,q.x),fold=sin(an*7.+p.y*.10)*mix(2.0,.25,y)+sin(an*13.-p.y*.2)*mix(.8,.1,y),r=mix(15.,5.6,pow(y,.55));float b=max((length(q.xz)-r-fold)*.62,p.y-27.);b=smin(b,ell(p-vec3(1.5+a*2.,24.,0.),vec3(5.5,4.5,8.6)),5.);
 b=smin(b,ell(p-H,vec3(5.,6.3,4.8)),2.6);b=smin(b,cap(p,H+vec3(-1.,2.,0.),H+vec3(-8.,6.,0.),3.4,.3),3.);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 sh=vec3(3.,25.,s*6.5),e=sh+vec3(5.+a*3.,-5.+a*4.,s*(5.-a*2.)),h=e+vec3(6.+a*5.,1.+a*3.+sin(t+float(i)*2.)*1.5,-s*1.5);float c=smin(cap(p,sh,e,2.6,1.5),cap(p,e,h,1.5,.9),1.);b=smin(b,c,2.);b=smin(b,hand(p,h,normalize(h-e),.95,1.+a),.6);}
 vec3 f=p-H,m=vec3(f.xy,abs(f.z));b=smax(b,-ell(m-vec3(4.1,1.2,1.9),vec3(2.2,1.5,1.2)),.5);float mo=ell(f-vec3(4.4,-3.2-a*.8,0.),vec3(2.4,1.5+a*2.4,1.3+a*.5));b=smax(b,-mo,.5);vec2 o1=vec2(b,1.);if(mo<.7)o1.y=2.;if(ell(m-vec3(4.1,1.2,1.9),vec3(2.2,1.5,1.2))<.5)o1.y=2.;return o1;}
vec2 gathered(vec3 p){float t=W(),a=uPose.y;vec3 H=vec3(7.,50.+sin(t)*1.2,0.);float y=clamp(p.y/44.,0.,1.);vec3 q=p-vec3(mix(-4.,2.,y),0.,0.);float an=atan(q.z,q.x),fold=sin(an*9.+p.y*.08+sin(t))*mix(2.6,.3,y),r=mix(27.,9.5,pow(y,.5));float b=max((length(q.xz)-r-fold)*.55,p.y-44.);b=smin(b,ell(p-vec3(2.,40.,0.),vec3(9.,8.,15.)),7.);b=smin(b,ell(p-H,vec3(7.,8.6,6.6)),4.);
 // Three faces grow out of one head, and far too many arms hold up the rest.
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;b=smin(b,ell(p-H-vec3(-3.,-2.,s*7.5),vec3(5.2,6.8,5.)),2.5);}
 for(int i=0;i<6;i++){float s=i%2==0?1.:-1.,f=float(i/2),w=sin(t+f*2.1+s)*2.;vec3 sh=vec3(2.-f*3.,41.-f*4.,s*(12.-f)),e=sh+vec3(5.-f*5.,mix(-7.,8.,a)-f*1.5+w,s*(11.+f*2.)),h=e+vec3(8.-f*3.+a*4.,mix(-8.,13.,a)+w,s*(2.+f*4.)*mix(1.,-.2,a));float c=smin(cap(p,sh,e,3.5,2.1),cap(p,e,h,2.1,1.2),1.5);b=smin(b,c,2.5);b=smin(b,hand(p,h,normalize(h-e),1.35,1.2),.8);}
 // The knot that holds it together, where a heart would be, behind ribs of its own dots. It lies open while it gathers.
 vec3 K=vec3(10.5,36.,0.);float hole=ell(p-K,vec3(7.,3.+6.*a,2.4+4.2*a));b=smax(b,-hole,1.);vec2 o1=vec2(b,hole<.8?2.:1.);o1=pick(o1,vec2(length(p-K+vec3(3.,0.,0.))-2.-1.8*a-.3*sin(t*3.),4.));
 for(int k=0;k<3;k++){vec3 c=H+(k==0?vec3(0.):vec3(-3.,-2.,k==1?7.5:-7.5));float g=k==0?0.:k==1?.95:-.95;vec3 f=p-c;f.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*f.xz;vec3 m=vec3(f.xy,abs(f.z));float z=k==0?1.3:1.;float ey=ell(m-vec3(5.,1.6,2.3)*z,vec3(2.8,1.5,1.4)*z),mo=ell(f-vec3(5.,-4.6,0.)*z,vec3(3.,1.6+a*3.,1.6)*z);float c2=min(ey,mo);o1.x=smax(o1.x,-c2,.5);if(c2<.7&&o1.y<1.5)o1.y=2.;}return o1;}
vec2 master(vec3 p){float t=W(),a=uPose.y;vec3 H=vec3(5.,50.+a*2.,0.);float y=clamp(p.y/42.,0.,1.);vec3 q=p-vec3(mix(-3.,1.,y),0.,0.);float an=atan(q.z,q.x),r=mix(17.,6.,pow(y,.7))+1.6*(1.-y)*sign(sin(an*11.))*smoothstep(0.,.3,abs(sin(an*11.)));float b=max((length(q.xz)-r)*.6,p.y-42.);b=smin(b,ell(p-vec3(1.,39.,0.),vec3(6.,6.,11.)),5.);
 // A head with no eyes: all of it is one open throat, and the pipes of an organ grow out of its back.
 b=smin(b,cap(p,vec3(1.,42.,0.),H,3.4,4.),3.);b=smin(b,ell(p-H,vec3(6.5,7.5,5.)),2.);float mo=ell(p-H-vec3(5.,-.5,0.),vec3(4.5,2.8+3.6*a,2.6+a));b=smax(b,-mo,.7);vec2 o1=vec2(b,mo<.8?2.:1.);o1=pick(o1,vec2(length(p-H-vec3(1.2,-.5,0.))-1.5-1.5*a,4.));
 for(int i=0;i<9;i++){float f=float(i)-4.,h=27.-abs(f)*3.2+1.5*sin(t*2.+f);vec3 A=vec3(-6.,38.-abs(f)*1.,f*2.9),B=A+vec3(-5.,h,f*2.6);float c=cap(p,A,B,1.9,1.5);vec3 d=normalize(B-A);c=smax(c,-cap(p,B-d*3.,B+d*3.,.95,.95),.2);o1=pick(o1,vec2(c,1.));}
 for(int i=0;i<2;i++){float s=i==0?1.:-1.,w=sin(t+float(i)*3.14);vec3 sh=vec3(2.,41.,s*9.),e=sh+vec3(5.,4.+a*8.+w*3.,s*12.),h=e+vec3(7.,9.+a*9.-w*5.,-s*(1.-3.*a));o1=pick(o1,vec2(smin(cap(p,sh,e,2.6,1.6),cap(p,e,h,1.6,.9),1.2),1.));o1=pick(o1,vec2(hand(p,h,normalize(h-e+vec3(2.,0.,0.)),1.25,1.5),1.));if(i==0)o1=pick(o1,vec2(cap(p,h+vec3(1.,1.,0.),h+vec3(13.,14.+w*6.,0.),.6,.15),3.));}return o1;}
// What the mouth has swallowed and not kept: nearly all of it is mouth too. It walks on its hands.
vec2 tongue(vec3 p){float t=W(),a=uPose.y,g=.30+.62*a;vec3 J=vec3(-9.,30.+sin(t)*.8,0.);
 // A skull as wide as a gate, split from ear to ear. Upper and lower half turn on the same joint.
 vec3 u=p-J,l=p-J+vec3(0.,2.,0.);float cu=cos(g*.55),su=sin(g*.55),cl=cos(-g*.9),sl=sin(-g*.9);u.xy=mat2(cu,-su,su,cu)*u.xy;l.xy=mat2(cl,-sl,sl,cl)*l.xy;
 float top=smax(ell(u-vec3(11.,1.,0.),vec3(20.,15.,18.)),-(u.y+.6),1.2),low=smax(ell(l-vec3(10.,1.5,0.),vec3(18.,10.,16.)),l.y-1.,1.2);top=smax(top,-ell(u-vec3(12.,-2.,0.),vec3(15.,8.5,13.)),1.);low=smax(low,-ell(l-vec3(11.,3.,0.),vec3(14.,7.,12.)),1.);
 float b=min(top,low);b=smin(b,ell(p-vec3(-17.,26.,0.),vec3(12.,11.,13.)),6.);for(int i=0;i<5;i++){float f=float(i);b=smin(b,cap(p,vec3(-10.-f*3.,40.-f*3.,0.),vec3(-17.-f*4.,49.-f*4.5,0.),2.6,.2),2.);}
 for(int i=0;i<4;i++){float s=i%2==0?1.:-1.,f=float(i/2),w=sin(t+f*3.1416+(s>0.?0.:3.1416));vec3 sh=vec3(-10.-f*13.,27.-f*3.,s*12.),e=sh+vec3(3.+w*3.-f*7.,11.-f*5.,s*13.),h=vec3(e.x+7.+w*5.,3.+max(0.,w)*4.,e.z+s*3.);float c=smin(cap(p,sh,e,4.6,2.9),cap(p,e,h,2.9,1.6),1.5);b=smin(b,c,3.);b=smin(b,hand(p,h,normalize(vec3(1.,-.35,s*.35)),1.5,1.4),.8);}
 vec2 o1=vec2(b,1.);if(ell(u-vec3(12.,-2.,0.),vec3(15.,8.5,13.))<.5||ell(l-vec3(11.,3.,0.),vec3(14.,7.,12.))<.5)o1.y=2.;
 vec3 m=vec3(u.xy,abs(u.z));float ey=ell(m-vec3(20.,8.2,7.5),vec3(4.2,2.2,2.8));o1.x=smax(o1.x,-ey,.5);if(ey<.6)o1.y=2.;
 for(int i=0;i<9;i++){float q=(float(i)-4.)*.33,z=i%2==0?1.:.65;vec3 A=vec3(11.+18.*cos(q),-.4,15.5*sin(q));o1=pick(o1,vec2(cap(u,A,A+vec3(.6,-8.*z,0.)*vec3(1.,1.,1.),1.6,.15),3.));A=vec3(10.+16.*cos(q+.15),.6,13.6*sin(q+.15));o1=pick(o1,vec2(cap(l,A,A+vec3(.5,7.*z,0.),1.5,.15),3.));}
 o1=pick(o1,vec2(length(p-J-vec3(3.,-1.,0.))-2.5-2.5*a,4.));return o1;}
// A bell of cloth with a throat in it and nothing else. It swells, and then it cries.
vec2 singer(vec3 p){float t=W(),a=uPose.y,y=clamp(p.y/26.,0.,1.);vec3 q=p-vec3(sin(p.y*.12-t)*1.6,3.+sin(t)*1.2+a*2.,sin(p.y*.1+t)*1.2);float y1=clamp(q.y/24.,0.,1.),an=atan(q.z,q.x),r=mix(6.5+3.*a,5.,y1)+(3.5+4.*a)*exp(-y1*7.)+(1.5+4.5*a)*smoothstep(.35,.75,y1)*smoothstep(1.,.75,y1)+.5*sin(an*8.)*(1.-y1);float b=max((length(q.xz)-r)*.6,max(-q.y,q.y-24.));
 vec3 H=vec3(1.5,25.+a*2.,0.);b=smin(b,ell(q-H,vec3(6.2,7.6+a*1.5,5.8)),2.5);b=smin(b,cap(q,H+vec3(-2.,5.,0.),H+vec3(-5.,11.,0.),2.6,.2),2.);vec3 u=q-vec3(0.,1.5,0.);u.xz=u.xz;float in1=max((length(q.xz)-r+1.8)*.6,q.y-4.);b=smax(b,-in1,.5);
 vec3 f=q-H,m=vec3(f.xy,abs(f.z));float mo=ell(f-vec3(5.,-1.5-a,0.),vec3(3.2,2.6+a*4.,2.+a*1.6)),ey=ell(m-vec3(4.6,4.,2.6),vec3(2.,.7,1.5));b=smax(b,-mo,.4);b=smax(b,-ey,.3);vec2 o1=vec2(b,mo<.7||ey<.4||in1<.3?2.:1.);return o1;}
vec2 map(vec3 p){if(uWho==4){return singer(p);}vec2 r=uWho==0?wraith(p):uWho==1?gathered(p):uWho==2?master(p):tongue(p);r.x=max(r.x,-p.y-.5);return r;}
vec3 nor(vec3 p){vec2 e=vec2(.08,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
void main(){float Z=uWho==0||uWho==4?56.:104.;vec3 v=normalize(vec3(.80,.50,.58)),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);vec2 s=(gl_FragCoord.xy-uAt)/uCell.x*Z+vec2(-Z*.5,-Z*.13);vec3 ro=rt*s.x+up*s.y+v*90.,p;float t=0.;vec2 h;bool on=false;for(int i=0;i<150;i++){p=ro-v*t;h=map(p);if(h.x<.03){on=true;break;}t+=h.x*.7;if(t>190.)break;}if(!on){o=vec4(0.);return;}
 // R how bright a dot here would be, G which part, B how much it turns away, A there is something
 vec3 n=nor(p),key=normalize(rt*-.4+vec3(0,1.,0)+v*.5);float ao=1.;for(int i=1;i<6;i++){float d=float(i)*1.2*(Z/56.);ao-=(d-map(p+n*d).x)*.13/float(i)/(Z/56.);}float f=max(0.,dot(n,v)),l=(.25+.75*max(0.,dot(n,key)))*clamp(ao,0.,1.)+.9*pow(1.-f,2.2);o=vec4(clamp(l*.8,0.,1.),h.y/4.,f,1.);}
