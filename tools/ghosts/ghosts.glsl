#version 300 es
// What the field makes of itself: dots that hang on a body nobody has seen. uWho 0 a crawler, 1 the reaper, 2 the choirmaster, 3 the tongue, 4 the singer, 5 the hunter, 6 the spitter. uPose: time 0..1, act 0..1, knit 0..1
precision highp float;out vec4 o;uniform vec2 uAt,uCell;uniform vec4 uPose;uniform int uWho;
float h11(float n){return fract(sin(n*127.1)*43758.5453);}float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
float W(){return uPose.x*6.2831853;}
// A hand with long fingers, pointing along d.
float hand(vec3 p,vec3 a,vec3 d,float s,float open){vec3 u=normalize(cross(d,vec3(.2,1.,.1))),v=cross(u,d);float r=cap(p,a,a+d*2.2*s,1.1*s,1.3*s);for(int i=0;i<4;i++){float f=float(i)-1.5;vec3 k=a+d*2.4*s+u*f*.85*s,m=k+(d+u*f*.28*open+v*.25)*3.*s,e=m+(d+u*f*.15*open-v*.45)*3.2*s;r=smin(r,min(cap(p,k,m,.55*s,.42*s),cap(p,m,e,.42*s,.1*s)),.4*s);}return r;}
// 1 body, 2 what burns inside, 3 what hurts, 4 where it can be hurt
vec3 bez(vec3 a,vec3 b,vec3 c,float t){return mix(mix(a,b,t),mix(b,c,t),t);}
// Low and quick, on six bent legs, with its tail over its back. The tail draws back, and then it comes down in front of it.
vec2 crawler(vec3 p){float t=W(),a=uPose.y,coil=smoothstep(0.,.45,a)*(1.-smoothstep(.5,.9,a)),hit=smoothstep(.5,.95,a);vec3 B=vec3(-2.*coil+3.*hit,-1.*coil+.5*sin(t*2.),0.);vec3 q=p-B;
 float b=ell(q-vec3(2.,8.,0.),vec3(6.5,3.2,5.2));b=smin(b,ell(q-vec3(-6.,8.6,0.),vec3(5.,2.9,4.)),1.5);b=smin(b,ell(q-vec3(9.5,7.4,0.),vec3(3.6,2.2,3.2)),1.);
 for(int i=0;i<3;i++){float f=float(i);b=min(b,cap(q,vec3(5.-f*5.,10.6,0.),vec3(2.-f*5.,13.6-f*.6,0.),1.1,.1));}
 vec3 m=vec3(q.xy,abs(q.z));b=min(b,cap(m,vec3(11.,7.,2.),vec3(17.,7.5,5.),1.1,.8));b=min(b,cap(m,vec3(17.,7.5,5.),vec3(21.,4.5,1.8),.9,.1));
 for(int i=0;i<6;i++){float s=i%2==0?1.:-1.,f=float(i/2),w=t+(mod(f,2.)*3.1416)+(s>0.?0.:3.1416),st=sin(w),up=max(0.,cos(w));vec3 h=vec3(6.-f*6.,8.,s*4.)+B,k=vec3(11.-f*11.+st*1.8,15.5+up*2.5,s*(13.-abs(f-1.)*.8)),e=vec3(16.-f*15.+st*4.,up*4.5,s*(21.-abs(f-1.)*2.5));b=min(b,min(cap(p,h,k,1.7,1.5),cap(p,k,e,1.5,.5)));}
 vec2 o1=vec2(b,1.);float sw=sin(t)*1.6*(1.-hit);vec3 A=vec3(-10.,9.,0.),C=mix(mix(vec3(-27.,30.,sw),vec3(-36.,34.,0.),coil),vec3(-4.,44.,0.),hit),D=mix(mix(vec3(1.,30.,sw*1.6),vec3(-8.,37.,0.),coil),vec3(21.,13.,0.),hit);
 for(int i=0;i<7;i++){float f=float(i)/7.;vec3 c=bez(A,C,D,f),d=bez(A,C,D,f+1./7.);o1=pick(o1,vec2(cap(p,c,d,3.-1.2*f,2.8-1.2*f),1.));}
 vec3 dir=normalize(D-C);o1=pick(o1,vec2(ell(p-D,vec3(2.6,2.4,2.2)),3.));o1=pick(o1,vec2(cap(p,D,D+mix(vec3(6.5,-5.5,0.),vec3(4.,-10.,0.),hit),1.6,.1),3.));return o1;}
// What the crawlers grow into: their low body, their bent legs and their tail, and out of it rises something tall, thin and only half there, with two arms that end in blades.
const vec3 O=vec3(5.,-21.,0.);
vec3 headAt(){return vec3(11.+3.*sin(W())*.4,83.,0.);}vec3 heart(){return vec3(6.5,63.,0.);}
vec2 reaper(vec3 P0){float t=W(),a=uPose.y,rs=smoothstep(0.,.5,a)*(1.-smoothstep(.62,.95,a)),hit=smoothstep(.62,.95,a),br=sin(t)*.6;vec3 H=headAt(),p=P0-O-vec3(-3.*rs+4.*hit,br,0.);
 vec3 h=p-H;h.xy=mat2(.94,.34,-.34,.94)*h.xy;float b=ell(h,vec3(5.,11.5,4.5));b=smin(b,cap(p,vec3(3.,66.,0.),H+vec3(-2.,-7.,0.),3.4,2.5),2.5);
 b=smin(b,ell(p-vec3(2.5,61.,0.),vec3(6.6,11.5,9.6)),4.);b=smin(b,cap(p,vec3(1.,52.,0.),vec3(-2.,36.,0.),4.6,5.2),5.);
 vec3 q=P0-vec3(0.,br*.5,0.);b=smin(b,ell(q-vec3(3.,14.,0.),vec3(11.,5.2,8.4)),5.);b=smin(b,ell(q-vec3(-12.,14.5,0.),vec3(9.,4.8,7.)),2.5);for(int i=0;i<3;i++){float f=float(i);b=smin(b,cap(q,vec3(-7.-f*5.,17.,0.),vec3(-11.-f*5.,23.-f,0.),1.8,.2),1.);}
 for(int i=0;i<8;i++){float s=i%2==0?1.:-1.,f=float(i/2),w=t+(mod(f,2.)*3.1416)+(s>0.?0.:3.1416),st=sin(w),up=max(0.,cos(w));vec3 h1=vec3(10.-f*7.2,14.,s*6.5),k=vec3(17.-f*12.5+st*2.,26.+up*3.,s*(21.-abs(f-1.5)*1.4)),e=vec3(23.-f*16.+st*4.5,up*5.,s*(33.-abs(f-1.5)*3.));b=min(b,min(cap(P0,h1,k,2.3,1.8),cap(P0,k,e,1.8,.3)));}
 vec2 o1=vec2(b,1.);vec3 A=vec3(-19.,15.,0.),C=mix(vec3(-52.,46.,sin(t)*3.),vec3(-50.,56.,0.),rs),D=mix(vec3(-21.,70.,sin(t)*4.),vec3(-28.,76.,0.),rs);for(int i=0;i<8;i++){float f=float(i)/8.;o1=pick(o1,vec2(cap(P0,bez(A,C,D,f),bez(A,C,D,f+.125),4.-2.*f,2.9-2.*f),1.));}o1=pick(o1,vec2(ell(P0-D,vec3(3.6,3.3,3.1)),1.));o1=pick(o1,vec2(cap(P0,D,D+vec3(9.,-8.,0.),2.2,.1),1.));
 for(int i=0;i<2;i++){float s=i==0?1.:-1.,w=sin(t+float(i)*1.7)*1.5;vec3 sh=vec3(3.,67.,s*10.),e=mix(mix(vec3(10.,57.+w,s*24.),vec3(-3.,74.,s*24.),rs),vec3(17.,58.,s*21.),hit),d=mix(mix(vec3(27.,50.+w,s*30.),vec3(-4.,97.,s*33.),rs),vec3(44.,52.,s*17.),hit),z=mix(mix(vec3(27.,25.+w,s*21.),vec3(20.,88.,s*26.),rs),vec3(40.,23.,s*3.),hit);o1.x=smin(o1.x,cap(p,sh,e,3.9,2.7),3.);
  for(int k=0;k<7;k++){float u=float(k)/7.;vec3 A1=bez(e,d,z,u),B=bez(e,d,z,u+1./7.);o1=pick(o1,vec2(cap(p,A1,B,2.7+.7*sin(u*3.)-2.5*u*u,2.7+.7*sin((u+.143)*3.)-2.5*(u+.143)*(u+.143)),k<3?1.:3.));}}return o1;}
// What one sees through its skin: a spine, ribs, something burning in the head, and the light in its chest.
vec2 inside(vec3 p){float t=W(),r=1e3;r=cap(p,vec3(-3.,40.,0.),vec3(-3.,66.,0.),1.2,1.2);for(int i=0;i<4;i++){float f=float(i);vec3 q=p-vec3(1.5,48.+f*4.7,0.);q.y+=q.x*.2+abs(q.z)*.45-2.;float w=5.8+f*.7;vec2 e=vec2((length(q.xz/vec2(.7,1.))-w)*.7,q.y);r=min(r,max(max(length(e)-.55,2.-abs(q.z)),-q.x));}vec2 o1=vec2(r,1.);vec3 H=headAt();
 for(int i=0;i<4;i++){float f=float(i);o1=pick(o1,vec2(ell(p-H-vec3(1.-f*.5+sin(t*2.+f*2.)*.8,-5.+f*3.5,sin(t+f*2.3)*1.2),vec3(1.7-.25*f,2.9,1.6-.25*f)),2.));}return pick(o1,vec2(length(p-heart())-2.7-.4*sin(t*2.),4.));}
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
// The hunter in the mouth: shoulders higher than its back, a smooth head without a face hanging between them, and arms with a joint too many that end as blades. Only when it rears do throat and chest come apart, and what burns in there is the only colour on it.
float PH=0.;void limb(inout vec2 o1,vec3 p,vec3 a,vec3 m,vec3 b,float r0,float r1,float r2,float u,float v){for(int i=0;i<4;i++){float f=float(i)*.25,g=f+.25;vec3 A=bez(a,m,b,f),B=bez(a,m,b,g),d=B-A;float h=clamp(dot(p-A,d)/dot(d,d),0.,1.),w=f+h*.25,R=mix(mix(r0,r1,w),mix(r1,r2,w),w);float e=length(p-A-d*h)-R;if(e<o1.x){o1=vec2(e,1.);PH=mix(u,v,w);}}}
vec2 hunter(vec3 P){float t=W(),a=uPose.y,co=smoothstep(0.,.42,a)*(1.-smoothstep(.55,.9,a)),hit=smoothstep(.55,.95,a),le=-.20*co+.62*hit,cl=cos(le),sl=sin(le);vec3 H=vec3(-13.-4.*co+2.*hit,25.-6.*co+1.*hit+sin(t*2.)*.5,0.);
 #define AT(v) (H+vec3(cl*(v).x-sl*(v).y,sl*(v).x+cl*(v).y,(v).z))
 vec3 q=P-H;q.xy=mat2(cl,-sl,sl,cl)*q.xy;
 // Hips, a waist one could close a hand around, and a deep chest under high shoulders.
 float b=ell(q,vec3(5.5,4.4,4.2));b=smin(b,cap(q,vec3(1.,1.,0.),vec3(11.,7.,0.),2.8,3.2),3.);vec3 c=q-vec3(20.,11.,0.);c.xy=mat2(.86,-.50,.50,.86)*c.xy;b=smin(b,ell(c,vec3(10.5,7.8,5.8)),4.);b=smin(b,ell(vec3(q.xy,abs(q.z))-vec3(19.,17.,5.6),vec3(6.2,4.8,3.8)),3.);
 // Ribs under the skin.
 b+=.38*sin(c.x*1.9+c.y*.35)*smoothstep(3.,-3.,c.y)*smoothstep(8.,2.,abs(c.x));
 // Long splinters out of its shoulders and spine.
 for(int i=0;i<3;i++){float f=float(i),s=i%2==0?1.:-1.;vec3 r=vec3(15.-f*4.6,17.-f*4.2,s*(2.4-f*.3));b=smin(b,cap(q,r,r+vec3(-13.+f*1.1,11.5-f*1.5,s*(3.-f*.4)),2.3-.2*f,.25),.9);}
 // The slit, from throat to belly, and what burns behind it.
 vec3 g=q-vec3(25.,7.,0.);g.xy=mat2(.80,-.60,.60,.80)*g.xy;float w=4.6*hit,gap=1e3;if(hit>.03){gap=max(abs(g.z)-w*sqrt(max(0.,1.-g.y*g.y/150.)),-g.x-5.);b=smax(b,-gap,.6);}vec2 o1=vec2(b,1.);PH=.5+q.x*.012;
 if(hit>.03){o1=pick(o1,vec2(ell(g-vec3(-2.5,0.,0.),vec3(3.4,10.5,w+.6)),4.));for(int i=0;i<10;i++){float s=i%2==0?1.:-1.,y=8.-float(i/2)*4.;vec3 r=vec3(1.5,y+s*.7,s*(w*sqrt(max(0.,1.-y*y/150.))+1.)),e=r+vec3(3.6,-1.2,-s*w*.75);o1=pick(o1,vec2(min(cap(g,r-vec3(2.5,0.,0.),r+vec3(2.6,0.,s*.6),1.3,1.),cap(g,r+vec3(2.6,0.,s*.6),e,1.,.06)),1.));}}
 // The head: a long smooth shell, drawn out behind and sharp in front, low between the shoulders.
 vec3 n0=vec3(26.,15.,0.),n2=mix(vec3(42.,13.+sin(t)*.7,sin(t)*1.2),vec3(33.,24.,0.),hit);n2.y-=2.*co;limb(o1,q,n0,mix(vec3(35.,20.,0.),vec3(27.,22.,0.),hit),n2,3.4,2.1,2.,.7,.95);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 m=n2+vec3(-1.,1.,0.);float z=s*(1.3+2.6*hit);vec3 f=mix(vec3(11.,-13.,z*.15),vec3(12.,-15.,z*1.9),hit),k=mix(vec3(-13.,15.5,z*2.6),vec3(-6.,17.,z*2.5),hit);limb(o1,q,m+f,m+mix(vec3(5.5,2.5,z),vec3(8.5,-.5,z),hit),m+vec3(-3.,3.,z),.05,2.9,2.9,1.,1.);limb(o1,q,m+vec3(-3.,3.,z),m+mix(vec3(-10.5,4.5,z*1.9),vec3(-8.5,7.,z*1.7),hit),m+k,2.9,1.9,.05,1.,1.);}
 if(hit>.03)o1=pick(o1,vec2(ell(q-n2-vec3(3.,1.5,0.),vec3(5.5,1.9,.5+2.*hit)),4.));
 for(int i=0;i<4;i++){bool fr=i<2;float s=i%2==0?1.:-1.,ph=t+(i==0||i==3?0.:3.1416),st=sin(ph),up=max(0.,cos(ph));
  if(fr){vec3 j0=AT(vec3(19.,16.,s*6.5)),j1=mix(vec3(17.+st*4.-4.*co,32.+up*2.-6.*co,s*14.),j0+vec3(3.,10.,s*12.),hit),j2=mix(vec3(6.+st*6.-5.*co,20.+up*4.-3.*co,s*15.),j1+vec3(11.,7.,s*2.),hit),j3=mix(vec3(19.+st*10.-4.*co,up*6.,s*12.),j2+vec3(15.,-19.,-s*9.),hit);
   limb(o1,P,j0,mix(j0,j1,.5)+vec3(1.5,3.,s*1.),j1,3.9,3.5,1.7,.6,.42);limb(o1,P,j1,mix(j1,j2,.45)+vec3(-1.5,2.5,0.),j2,2.1,2.7,1.2,.42,.22);o1=pick(o1,vec2(cap(P,j1,j1+vec3(4.,5.,s*1.5),1.2,.06),1.));
   limb(o1,P,j2,mix(j2,j3,.4)+mix(vec3(-3.,-1.,0.),vec3(7.,4.,0.),hit),j3,1.5,2.5,.05,.22,0.);if(hit>.5&&o1.y==1.&&PH<.17)o1.y=3.;}
  else{vec3 j0=AT(vec3(0.,0.,s*3.)),j1=vec3(-5.+st*4.-4.*co+3.*hit,17.+up*2.-2.*co+1.*hit,s*8.),j2=vec3(-21.+st*6.-1.*co,12.+up*4.,s*8.5),j3=vec3(-14.+st*8.,up*4.,s*9.5);limb(o1,P,j0,mix(j0,j1,.5)+vec3(1.5,2.,s*1.),j1,3.8,3.8,1.6,.5,.35);limb(o1,P,j1,mix(j1,j2,.4)+vec3(0.,2.,0.),j2,1.7,2.1,.9,.35,.18);limb(o1,P,j2,mix(j2,j3,.5)+vec3(-1.5,0.,0.),j3,1.3,1.5,.2,.18,0.);o1=pick(o1,vec2(cap(P,j2,j2+vec3(-5.,3.,0.),1.,.06),1.));}}
 return o1;}
#undef AT
// The one that spits: a sack slung between four high knees, and out of it a neck like a gun barrel with a head that is only a lid. It draws the neck back while the sack fills, the light climbs its throat, and then the neck snaps forward and the head falls open in four.
vec2 spitter(vec3 P){float t=W(),a=uPose.y,co=smoothstep(0.,.5,a)*(1.-smoothstep(.64,.86,a)),hit=smoothstep(.64,.9,a),full=smoothstep(.0,.6,a)*(1.-.55*smoothstep(.8,1.,a));
 vec3 H=vec3(-5.-3.*co+2.*hit,19.-3.*co-1.5*hit+sin(t)*.9,0.),q=P-H;
 // The sack: narrow in front, heavy behind, and ribbed like a bellows. Filled, it splits along its side.
 vec3 c=q-vec3(-3.,-1.-1.5*full,0.);c.xy=mat2(.95,-.31,.31,.95)*c.xy;vec3 R=vec3(10.5+1.5*full,6.6+3.4*full,6.4+3.6*full);float b=ell(c,R);b+=(.75-.35*full)*sin(c.x*1.25)*smoothstep(11.,5.,abs(c.x));
 b=smin(b,ell(q-vec3(6.,5.5,0.),vec3(6.5,5.,5.)),3.);
 for(int i=0;i<4;i++){float f=float(i);b=smin(b,cap(q,vec3(3.-f*3.6,7.-f*.8,0.),vec3(-3.-f*4.4,14.-f*2.4,0.),1.5,.12),1.);}
 vec2 o1=vec2(b,1.);PH=.5+q.x*.012;
 if(full>.2){vec3 g=vec3(c.xy,abs(c.z)-R.z*.72);float w=2.6*full,r=abs(sin((c.x+1.)*.62));float gap=max(abs(c.y+.5)-w*(.35+.65*r)*sqrt(max(0.,1.-c.x*c.x/64.)),-g.z-3.);o1.x=smax(o1.x,-gap,.4);o1=pick(o1,vec2(ell(c,R*vec3(.8,.72,.72)),4.));}
 // The neck: thick where it leaves the shoulders, and its throat is thin skin.
 vec3 n0=H+vec3(8.,7.,0.),n1=mix(mix(vec3(20.,20.,0.),vec3(2.,24.,0.),co),vec3(22.,15.,0.),hit),n2=mix(mix(vec3(13.+sin(t)*1.2,32.,sin(t)*1.),vec3(-6.,31.,0.),co),vec3(31.,18.,0.),hit);n1+=H;n2+=H;
 for(int i=0;i<9;i++){float f=float(i)/9.,g=f+1./9.;vec3 A=bez(n0,n1,n2,f),B=bez(n0,n1,n2,g),d=B-A;float h=clamp(dot(P-A,d)/dot(d,d),0.,1.),w=f+h/9.,r=mix(4.4,2.5,w)+.42*sin(w*50.)+.9*full*smoothstep(.0,.3,w)*smoothstep(1.,.5,w);float e=length(P-A-d*h)-r;if(e<o1.x){vec3 k=normalize(d);vec2 side=vec2(k.y,-k.x);float under=dot((P-A-d*h).xy,side)/r;o1=vec2(e,under>-.15?2.:1.);PH=w;}}
 // The head: four long shells, shut to one beak or thrown open.
 vec3 dir=normalize(mix(mix(vec3(.93,-.37,0.),vec3(.99,.1,0.),co),vec3(.98,-.2,0.),hit)),up=normalize(vec3(-dir.y,dir.x,0.)),sd=vec3(0.,0.,1.);float wide=.10+.75*hit;
 o1.x=smin(o1.x,length(P-n2)-3.1,1.2);
 for(int i=0;i<4;i++){float an=.7854+float(i)*1.5708;vec3 r=up*sin(an)+sd*cos(an),m=n2+dir*(6.5-1.*hit)+r*(2.2+5.2*wide),e=n2+dir*(16.-3.5*hit)+r*(.4+10.5*wide*step(.2,wide));float d=1e3;for(int k=0;k<3;k++){float f=float(k)/3.;vec3 A=bez(n2+r*1.2,m,e,f),B=bez(n2+r*1.2,m,e,f+1./3.);d=min(d,cap(P,A,B,mix(2.5,.35,f*f),mix(2.5,.15,(f+.333)*(f+.333))));}if(d<o1.x){o1=vec2(d,1.);PH=1.;}
  vec3 bk=n2-dir*2.+r*2.;o1=pick(o1,vec2(cap(P,bk,bk-dir*(8.-2.*hit)+r*(3.5+2.*hit),1.3,.08),1.));}
 if(hit>.05)o1=pick(o1,vec2(ell(P-n2-dir*2.5,vec3(3.4)*hit+.2),4.));
 // Four legs, and every knee is higher than its back.
 for(int i=0;i<4;i++){bool fr=i<2;float s=i%2==0?1.:-1.,ph=t+(i==0||i==3?0.:3.1416),st=sin(ph)*(1.-min(1.,a*3.)),u=max(0.,cos(ph))*(1.-min(1.,a*3.)),sp=2.5*min(1.,a*2.);
  vec3 j0=H+vec3(fr?6.:-7.,2.,s*4.5),j1=vec3((fr?15.+sp:-20.-sp)+st*2.,34.+u*2.-4.*co-2.*hit,s*(13.+sp)),j2=vec3((fr?24.+sp*1.6:-28.-sp*1.6)+st*5.,u*6.,s*(18.+sp));
  limb(o1,P,j0,mix(j0,j1,.5)+vec3(0.,4.,s*1.5),j1,3.0,3.4,1.6,.55,.35);limb(o1,P,j1,mix(j1,j2,.4)+vec3(fr?2.5:-2.5,1.,0.),j2,1.9,2.7,.25,.35,0.);o1=pick(o1,vec2(cap(P,j1,j1+vec3(fr?2.:-4.,6.5,s*1.),1.2,.06),1.));}
 return o1;}
vec2 map(vec3 p){if(uWho==6){vec2 h=spitter(p);h.x=max(h.x,-p.y-.5);return h;}if(uWho==5){vec2 h=hunter(p);h.x=max(h.x,-p.y-.5);return h;}if(uWho==4){return singer(p);}vec2 r=uWho==0?crawler(p):uWho==1?reaper(p):uWho==2?master(p):tongue(p);r.x=max(r.x,-p.y-.5);return r;}
vec3 nor(vec3 p){vec2 e=vec2(.08,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
void main(){float Z=uWho>=5?84.:uWho==0||uWho==4?56.:104.;vec3 v=normalize(uWho>=5?vec3(.58,.42,.70):vec3(.80,.50,.58)),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);vec2 s=(gl_FragCoord.xy-uAt)/uCell.x*Z+vec2(-Z*.5,-Z*.13);vec3 ro=rt*s.x+up*s.y+v*90.,p;float t=0.;vec2 h;bool on=false;for(int i=0;i<150;i++){p=ro-v*t;h=map(p);if(h.x<.03){on=true;break;}t+=h.x*.7;if(t>190.)break;}if(!on){o=vec4(0.);return;}
 // R how bright a dot here would be, G which part, B how much it turns away, A there is something
 vec3 n=nor(p),key=normalize(rt*-.4+vec3(0,1.,0)+v*.5);float ao=1.;for(int i=1;i<6;i++){float d=float(i)*1.2*(Z/56.);ao-=(d-map(p+n*d).x)*.13/float(i)/(Z/56.);}float f=max(0.,dot(n,v)),l=(.25+.75*max(0.,dot(n,key)))*clamp(ao,0.,1.)+.9*pow(1.-f,2.2);
 if(uWho>=5){// Black glass: nothing but the edge the light catches, one hard glint, and a line of nerves down the middle of every limb.
  map(p);float run=PH,rim=pow(1.-f,1.55)*smoothstep(-.5,.7,dot(n,normalize(vec3(0,1,0)-rt*.25))),gl=pow(max(0.,dot(reflect(-key,n),v)),22.);float part=h.y;float far=smoothstep(9.,-9.,p.z);o=vec4(clamp((rim*1.7+gl*1.1+.17*pow(max(0.,dot(n,key)),1.5))*mix(1.05,.6,far)*mix(.4,1.,clamp(ao,0.,1.)),0.,1.),part/4.,run,1.);return;}
 if(uWho==1){// Half see-through: the skin only shows where it turns away from us, and behind it is the rest.
  float skin=.12+.95*pow(1.-f,1.5)+.12*max(0.,dot(n,key)),part=h.y;if(part>2.5)skin=.45+.55*pow(1.-f,1.2);else{float q=t;for(int i=0;i<60;i++){vec3 e=ro-v*q;vec2 g=inside(e-O);if(g.x<.08){if(g.y>1.5){part=g.y;skin=1.;}else skin+=.36;break;}q+=max(.1,g.x*.8);if(q>t+34.)break;}
   vec3 c=heart()+O;c-=ro;c-=v*dot(c,v);float w=length(c);skin+=.8*exp(-w*.42);}o=vec4(clamp(skin,0.,1.),part/4.,f,1.);return;}
 o=vec4(clamp(l*.8,0.,1.),h.y/4.,f,1.);}
