#include "./field.glsl"
// The eye that sends the hordes. It opens in the pauses, drawn in a closer net of points that stand still and only carry more or less light. It is nobody's eye in particular: a heavy lid that presses down, thorns, ash, a ragged black pupil. What is red in it is deep and dull, never the rose of what can hurt.
uniform vec4 uGaze;/* x, z, how big, how much of it is seen */uniform vec4 uLid;/* how far it is open, what looks out of it: 0 itself, 1 a crawler, 2 a skull, 3 teeth, 4 the split head, 5 all of them, 6 her, for how long, how furious it is 0..1 */uniform vec4 uGlance;/* where it looks, x and z, how far the pupil is drawn together, how far it is torn open */
uniform float uAway;/* seconds since it burst */uniform vec3 uGrip[8];/* her feet on its rim: x, z, how hard */
out vec2 vS;out vec3 vC;const float S=2.6;const vec3 ASH=vec3(.74,.72,.80),DEEP=vec3(.62,.030,.022),EMBER=vec3(1.,.36,.16);
float seg(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(ra,rb,h);}
// Light along the edge of a dark body: its rim towards the top left is caught, the far one barely.
float rimmed(float d,float w){return smoothstep(w,0.,abs(d+w*.5));}
// 1: folded up small, then the tail rises and the legs reach out.
vec4 crawler(vec2 p,float t){float o=smoothstep(.0,.75,t),beat=sin(t*9.)*2.*o;vec2 m=vec2(abs(p.x),p.y);float d=seg(p,vec2(0.,16.),vec2(0.,42.),15.,10.);d=min(d,length((m-vec2(0.,50.))/vec2(1.25,1.))-10.);
 for(int i=0;i<3;i++){float f=float(i);vec2 h=vec2(11.,18.+f*9.),k=mix(h+vec2(8.,6.),vec2(43.+f*9.,-2.+f*17.+beat*(f-1.)),o),e=mix(h+vec2(2.,16.),vec2(70.+f*7.,30.+f*23.+beat),o);d=min(d,min(seg(m,h,k,4.6,3.4),seg(m,k,e,3.4,.6)));}
 vec2 c=mix(vec2(9.,52.),vec2(36.,58.),o);d=min(d,min(seg(m,vec2(10.,44.),c,4.5,4.),seg(m,c,mix(vec2(4.,60.),vec2(17.,86.),o),5.,.5)));
 float tail=1e3;vec2 a=vec2(0.,12.);for(int i=0;i<7;i++){float f=float(i),w=-1.5708+mix(2.3,.38,o)*(f-.6)*.62+sin(t*2.6+f*.5)*.05;vec2 b=a+vec2(cos(w),sin(w))*14.;tail=min(tail,seg(p,a,b,9.-f*.75,8.2-f*.75));a=b;}float w=-1.5708+mix(2.3,.38,o)*4.9+.9;tail=min(tail,seg(p,a,a+vec2(cos(w),sin(w))*30.*o,5.,.3));d=min(d,tail);
 float eyes=exp(-dot(m-vec2(5.,52.),m-vec2(5.,52.))*.10)*o;return vec4(ASH*(rimmed(d,6.)*.75+step(d,0.)*.10)+EMBER*eyes*1.1,d);}
// 2: the skull of the herd, with fire deep in its sockets.
vec4 skull(vec2 p,float t){p.y+=6.;vec2 q=vec2(abs(p.x),-p.y)*.56;q.y-=1.;float jaw=3.*smoothstep(.5,.75,t)*(.6+.4*sin(t*7.));float d=length((q-vec2(0.,6.))/vec2(18.,15.))*15.-15.;d=min(d,max(abs(q.y+15.)-13.,q.x-10.5-.28*(q.y+15.)));d=min(d,max(abs(q.y+34.+jaw)-5.,q.x-7.));
 float h=min(seg(q,vec2(14.,13.),vec2(36.,20.),6.5,4.6),seg(q,vec2(36.,20.),vec2(44.,48.)+vec2(-4.,2.),4.6,.3));d=min(d,h);vec2 e=q-vec2(8.5,2.5+.3*(q.x-8.));float so=length(e/vec2(6.8,5.))*5.-5.,no=length((q-vec2(3.6,-23.))/vec2(2.2,4.2))*3.-3.;
 float light=clamp(.42+.030*q.y+.35*smoothstep(0.,-7.,d)-.5*smoothstep(.0,16.,q.x)*step(q.y,8.),.06,1.)*step(d,0.)*(.72+.28*vn(q*.55+3.));light=max(light,rimmed(d,3.)*.9);light*=smoothstep(-.5,1.5,so)*smoothstep(-.3,1.2,no);light*=1.-.7*step(abs(q.y+28.5+jaw*.5),1.3+jaw*.5)*step(q.x,9.);light*=1.-.6*smoothstep(1.2,0.,abs(q.x))*step(q.y,2.)*step(-20.,q.y);
 return vec4(vec3(.95,.80,.64)*light*.62+mix(DEEP,EMBER,smoothstep(2.,-4.,so))*step(so,0.)*(.8+.3*sin(t*11.))*smoothstep(.15,.5,t),d/.56);}
// 3: the throat behind it: rings of teeth that turn against each other and close.
vec4 teeth(vec2 p,float t){float r=length(p*vec2(.80,1.))+.01,an=atan(p.y,p.x),c0=smoothstep(0.,1.1,t);vec3 c=DEEP*.55*smoothstep(70.,0.,r)*(.6+.4*vn(vec2(an*4.,r*.08+t*3.)));float l=0.;
 for(int i=0;i<2;i++){float f=float(i),R=56.+f*52.,n=8.+f*5.,s=(an+(mod(f,2.)<.5?1.:-1.)*(1.8*exp(-t*1.6)+t*.10)+f)/6.2831853*n,own=h21(vec2(floor(s),f)),len=(40.+20.*own)*(.35+.65*c0),y=(R-r)/len,k=fract(s)-.5-.16*(own-.5)*y*y;if(y<0.||y>1.||own<.08)continue;float x=abs(k)*2./(.84*(1.-pow(y,1.5)));if(x>1.)continue;l=((k<0.?.62:.16)*(.35+.65*y)+.45*smoothstep(.78,1.,x))*(1.-.24*f)*(.75+.5*vn(vec2(s*9.,y*3.)));}
 return vec4(c+vec3(.95,.82,.66)*l*.75,r-120.);}
// 4: no face at all, a long black head. Then it comes apart down the middle.
vec4 split(vec2 p,float t){float o=smoothstep(.55,.85,t)*(1.+.06*sin(t*13.));vec2 m=vec2(abs(p.x),p.y+2.);float y=m.y/78.,gap=o*34.*max(0.,1.-y*y)*(1.-.35*y);m.x-=gap*.55;float wide=(34.-15.*y-16.*y*y)*step(abs(y),1.)*(1.+.12*o),d=max(m.x-wide,(abs(y)-1.)*40.);d=max(d,gap*.45-m.x-gap*.45+min(0.,gap));float in1=gap*.9-abs(p.x);
 float l=rimmed(m.x-wide,6.)*smoothstep(1.02,.8,abs(y))*(p.x<0.?1.:.55)+step(m.x,wide)*step(abs(y),1.)*.10*smoothstep(.2,1.,(m.x+wide*.2)/wide);l+=exp(-dot(m-vec2(14.,-44.),m-vec2(14.,-44.))*.008)*.22;vec3 c=vec3(.86,.60,.52)*l*.9;
 if(in1>0.&&o>.02){c=DEEP*(.35+1.1*smoothstep(0.,26.,in1))*(.6+.5*vn(vec2(p.x*.16,p.y*.07-t*4.)));float k=fract(p.y/12.+(p.x<0.?0.:.5)),tt=in1/(17.*o+.1);if(tt<1.-abs(k-.5)*2.2)c=vec3(1.,.84,.70)*(.35+.6*tt);}
 else if(o<.3)c+=DEEP*1.6*smoothstep(2.6,0.,abs(p.x))*smoothstep(.25,.6,t)*smoothstep(1.,.7,abs(y));return vec4(c,m.x-wide);}
// 5: every one it has left, out of the dark and outwards.
vec4 all5(vec2 p,float t){float r=length(p)+.01,an=atan(p.y,p.x),n=8.,row=log(r+4.)*1.4-t*1.1,id=floor(row),turn=.5*mod(id,2.)+.13*id,s=an/6.2831853*n+turn,own=h21(vec2(mod(floor(s),n),id)),big=(r+4.)*.0042;vec3 c=DEEP*1.3*exp(-r*r/700.);vec2 q=vec2((fract(s)-.5)*6.2831853/n*r,(fract(row)-.5)*(r+4.)/1.4)/big;
 if(own>.16){vec4 k=crawler(q+vec2(0.,8.),.8+fract(t*.5+own)*.2);c+=k.rgb*(.45+.6*own)*smoothstep(26.,70.,r);}return vec4(c,-1.);}
// 6: what has been behind it from the start. Only the tips of what is folded up in there, feeling along the edge, and one slit that burns.
vec4 her(vec2 p,float t){vec2 m=vec2(abs(p.x),p.y);float d=1e3,come=smoothstep(.20,.42,t);for(int i=0;i<4;i++){float f=float(i),w=sin(t*13.+f*2.+(p.x<0.?1.7:0.))*2.5;vec2 a=vec2(36.,-46.+f*23.),k=vec2(20.-3.*come,-50.+f*23.+w),e=vec2(mix(18.,6.5,come),-34.+f*22.+w*1.4);d=min(d,min(seg(m,a,k,4.6,3.6),seg(m,k,e,3.6,.5)));}
 float e1=max(abs(p.x)-3.,abs(p.y-4.)-15.*(1.-p.x*p.x*.06));return vec4(ASH*(rimmed(d,4.)*.50+.10*step(d,0.))+mix(EMBER,vec3(1.,.85,.75),.55)*1.4*smoothstep(2.5,-1.5,e1)*smoothstep(.28,.38,t)+DEEP*.5*exp(-dot(p-vec2(0.,4.),p-vec2(0.,4.))*.004)*come,d);}
// The ball itself.
vec3 ball(vec2 q,float rage,float t){vec2 w=q-uGlance.xy;/* what is torn apart is pushed aside */float gap=40.*uGlance.w*max(0.,1.-w.y*w.y/6084.);if(gap>0.&&abs(w.x)>gap)w.x-=sign(w.x)*gap*exp(-(abs(w.x)-gap)*.022)*.8;float r=length(w*vec2(1.,.94)),an=atan(w.y,w.x);const float R=94.;
 float n1=abs(vn(q*.024+vn(q*.05)*1.6)-.5),n2=abs(vn(q*.055+7.)-.5),near=smoothstep(250.,80.,length(q)),vein=max(smoothstep(.045+.03*rage,0.,n1),.7*smoothstep(.05,0.,n2)*rage)*smoothstep(R*.9,R*1.5,r)*(.25+.75*rage)*(1.-.3*near);
 vec3 c=ASH*(.20-.0005*length(q))*(.7+.5*vn(q*.03+2.))*(1.-.45*rage);c=mix(c,DEEP*(.55+.35*sin(t*5.-length(q)*.03)),vein);
 // It has cracked, like something that has been hit too often.
 float ck=abs(vn(q*.018+21.)-.5+.10*(vn(q*.09)-.5));c=mix(c,vec3(0.),smoothstep(.030*rage,.016*rage,ck)*smoothstep(.15,.5,rage)*step(R,r));
 if(r<R+3.){float k=r/R,f=vn(vec2(an*15.,k*2.2-t*.45)),g=vn(vec2(an*34.+5.,k*3.-t*.8)),fi=smoothstep(.36,.80,f*.55+g*.5);c=mix(DEEP*1.25,ASH*.80,smoothstep(.42,.86,k))*(.10+1.05*fi*fi)*smoothstep(1.,.90,k);c+=ASH*.55*smoothstep(.05,0.,abs(k-.985));
  // The pupil: a torn black gap that stands upright and draws together when it is angry. Far down in it something glows.
  float y=w.y/78.,wide=uGlance.z*(1.-y*y)*(1.+.9*(1.-smoothstep(0.,.1,uGlance.w))*(vn(vec2(w.y*.16,w.x<0.?3.:8.))-.5));if(abs(y)<1.){float e=abs(w.x)-wide;c*=smoothstep(0.,14.,e);c+=mix(DEEP,EMBER,.16)*.95*exp(-max(e,0.)*.16)*step(0.,e+1.)+DEEP*.50*step(e,-3.)*exp(-dot(w,w)*.0016)*(.7+.3*sin(t*3.));}}
 return c;}
void main(){int W=int(620./S),H=int(390./S);vec2 g=vec2(gl_InstanceID%W,gl_InstanceID/W),home=(floor((uGaze.xy/uGaze.z-vec2(310.,205.))/S)+g+.5)*S*uGaze.z,q=home/uGaze.z-uGaze.xy/uGaze.z;float open=uLid.x,rage=uLid.w,t=uLid.z,T=uT;
 const float A=262.;float u=q.x/A,slant=q.y+30.*u-16.*u*u*u-30.*smoothstep(-.72,-1.,u),l0=max(0.,1.-u*u);
 // The upper lid lies flat and is pressed down in the middle, as if it frowned; the lower one hangs deep.
 float up=-84.*pow(l0,.85)*(1.+.42*u)*open-3.,lo=92.*pow(l0,1.35)*(1.-.22*u)*mix(.16,1.,open)*min(1.,open*1.4+.1)+2.*sin(u*9.)*open+12.*l0*(1.-open)*.5;up=mix(lo-2.,up,min(1.,open*3.));
 vec3 c=vec3(0.);float lift=0.,inside=abs(u)<1.?min(slant-up,lo-slant):-1e3;
 if(inside>0.){int who=int(uLid.y+.5);vec2 f=q-vec2(uGlance.x*.25,6.);vec4 k=vec4(0.);if(who==0)c=ball(q,rage,T);else if(who==6){c=ball(q,rage,T);vec2 w=q-uGlance.xy;float y=w.y/78.,e=abs(w.x)-uGlance.z*(1.-y*y);if(e<0.&&abs(y)<1.){k=her(w*vec2(1.,1.)+vec2(0.,4.),t);c=k.xyz*smoothstep(0.,-5.,e)*smoothstep(.06,.01,uGlance.w);}}else{k=who==1?crawler(f,t):who==2?skull(f,t):who==3?teeth(f,t):who==4?split(f,t):who==5?all5(f,t):her(f,t);c=k.xyz;/* behind it there is no ball any more, only depth, and a dull red far down */if(who<3||who==4)c+=DEEP*.34*step(0.,k.w)*exp(-dot(f,f)/9000.)*(.45+.8*vn(f*.030+vec2(0.,t*.8)));}
  c*=smoothstep(0.,30.,slant-up+6.)*smoothstep(-3.,9.,lo-slant);lift=8.*exp(-dot(q,q)/9000.)*open;}
 // The lids: a hard lit edge, folds that hang behind each other, and thorns.
 float eu=abs(slant-up),el=abs(slant-lo),edge=max(smoothstep(4.2,0.,eu),.72*smoothstep(3.4,0.,el))*step(abs(u),1.)*smoothstep(0.,.10,1.-abs(u));c=max(c,ASH*edge*.72);
 if(inside<0.&&abs(u)<1.12){float over=up-slant,under=slant-lo;if(over>0.&&over<74.){float s=over+7.*vn(vec2(q.x*.02,4.))*over*.03,f=s/(13.+.10*over),b=fract(f);c=max(c,ASH*(.50*smoothstep(.72,1.,b)+.10*b)*exp(-over*.034)*smoothstep(0.,.30,l0+.06)*(.6+.6*vn(vec2(q.x*.035,floor(f)*7.))));
   float n=11.,x=(u-(u+.15)*.42*pow(over/74.,1.6))*n+.62,id=floor(x),own=h11(id+70.),h=(20.+46.*own*own)*smoothstep(0.,.35,l0),k=(fract(x)-.5)*2./(.60*(1.-over/h));if(own>.25&&over<h&&abs(k)<1.)c=ASH*(k<-.1?.50:.05+.5*smoothstep(.75,1.,k))*(.25+.75*over/h);}
  if(under>0.&&under<46.){float f=under/(14.+.14*under),b=fract(f);c=max(c,ASH*(.34*smoothstep(.0,.0,b)*smoothstep(.70,1.,b))*exp(-under*.05)*smoothstep(0.,.3,l0));
   // It weeps something dark when it has been beaten.
   float x=q.x/17.,id=floor(x),own=h11(id+31.),run=fract(T*(.16+.15*own)+own*7.);if(own<rage*.55&&abs(fract(x+.10*sin(under*.11+own*9.))-.5)<.09&&l0>.15)c=max(c,DEEP*.42*smoothstep(run*60.+1.,run*60.-9.,under)*smoothstep(1.,.6,run));}}
 if(abs(u)<1.){if(eu<S)home.y+=(up-slant)*uGaze.z;else if(el<S)home.y+=(lo-slant)*uGaze.z;}
 float hold=0.;for(int i=0;i<8;i++){vec2 z=home-uGrip[i].xy;float a=uGrip[i].z*exp(-dot(z,z)/420.);hold+=a;}lift+=-7.*hold;c*=1.-.55*min(1.,hold);
 if(uAway>0.){vec2 z=q/(length(q)+1.);float o1=h21(g+3.),o2=h21(g+8.);home+=z*(1.-exp(-uAway*3.5))*(70.+190.*o1)*exp(-dot(q,q)/42000.);lift+=(60.+90.*o2)*uAway*(1.-uAway*1.1)*exp(-dot(q,q)/26000.);c=mix(c,c*vec3(1.3,.5,.4),min(1.,uAway*4.));}
 float light=max(c.r,max(c.g,c.b));vec2 p=home;float gone;vec4 m=ride(p,gone);m.y+=lift;float low;vec2 off=part(m.xz,low);m.xz+=off;
 float size=(.72+.72*sqrt(min(light,1.)))*uGaze.z;vec2 s=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;vec4 o=uPV*vec4(m.xyz,1.),x=uPV*vec4(m.x+size,m.y,m.z,1.);float px=max((x.x-o.x)/o.w,2.2/uRes.x);if(light<.012||uGaze.w<.01)px=0.;
 gl_Position=o;gl_Position.xy+=s*px*vec2(1.,uRes.x/uRes.y)*o.w;vS=s;vC=c*uGaze.w*(1.-gone)*uCalm;}
