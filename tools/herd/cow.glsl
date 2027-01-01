#version 300 es
// One of the herd, sculpted: x is ahead of it, y up, z to its right. A frame is a pose: where it is in its step, how far the blade is lifted, how far it has come down.
precision highp float;out vec4 o;uniform vec2 uAt,uCell;uniform vec4 uPose;/* step 0..1, lifted 0..1, down 0..1, leads them */
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+3.)*.3+vn(p*4.1+7.)*.2;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
vec3 bend(vec3 a,vec3 b,float la,float lb,vec3 way){vec3 d=b-a;float L=min(length(d),(la+lb)*.995);d=normalize(d);float x=(L*L+la*la-lb*lb)/(2.*L),y=sqrt(max(0.,la*la-x*x));return a+d*x+normalize(way-d*dot(way,d))*y;}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
// The pose
vec3 P,C,Hu,Hd,G,D,N,hR,hL,sR,sL,eR,eL,K[2],Q[2],F[2],T[2],Hp[2];
void pose(){float ph=uPose.x*6.2831853,up=uPose.y,dn=uPose.z,w=max(up,dn);float bob=-abs(cos(ph))*1.3*(1.-w)-dn*4.;P=vec3(dn*1.5-up,25.5+bob,sin(ph)*1.1*(1.-w));C=P+vec3(3.+dn*6.-up*3.,15.-dn*2.5,-sin(ph)*.6);Hu=C+vec3(-3.5,5.,0.);Hd=C+vec3(10.5+dn*1.5,6.5-dn*3.+up*2.,sin(ph)*.5);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.,f=ph+(i==0?0.:3.14159),st=sin(f)*(1.-w),li=max(0.,cos(f))*(1.-w);Hp[i]=P+vec3(-.5,-1.,s*4.6);vec3 foot=vec3(st*7.+w*(s*6.)+1.,1.6+li*5.,s*(5.6+w*2.));vec3 hock=foot+vec3(-3.6-li*2.5,8.4+li*1.,0.);K[i]=bend(Hp[i],hock,10.5,9.5,vec3(1.,.15,s*.25));Q[i]=hock;F[i]=foot;T[i]=foot+vec3(3.,-.4,0.);}
 vec3 d0=normalize(vec3(.34,.74,-.58)),d1=normalize(vec3(-.55,.80,-.10)),d2=normalize(vec3(.66,-.75,-.06)),top=normalize(vec3(.75,.62,-.10));D=mix(d0,d1,smoothstep(0.,1.,up));if(dn>0.)D=dn<.5?mix(d1,top,dn*2.):mix(top,d2,dn*2.-1.);D=normalize(D);G=mix(C+vec3(10.,-8.5,1.),C+vec3(5.,13.,0.),up);if(dn>0.)G=mix(C+vec3(6.,11.,0.),C+vec3(13.,-9.,0.),dn);vec3 ref=mix(vec3(1.,-.25,0.),vec3(-.5,-1.,0.),smoothstep(.4,1.,dn));N=normalize(ref-D*dot(ref,D));
 hR=G-D*9.;hL=G+D*6.;sR=C+vec3(-.5,3.2,10.2);sL=C+vec3(.5,3.2,-10.2);eR=bend(sR,hR,11.,11.,vec3(-.6,-.8,.9));eL=bend(sL,hL,11.,11.,vec3(-.2,-.9,-.9));}
// x: how far; y: what it is. 1 hide, 2 bone, 3 horn, 4 iron, 5 wood, 6 raw, 7 hoof, 8 the edge, 9 the eye
vec2 map(vec3 p){float lead=uPose.w,d;
 // The trunk: hips, a gut that has sunk in, a chest like a barrel, and a hump of shoulder over it.
 float b=ell(p-P,vec3(6.6,6.,7.2));b=smin(b,cap(p,P+vec3(1.,3.,0.),C+vec3(-1.,-4.,0.),6.,7.6),5.);b=smin(b,ell(p-C,vec3(8.4,8.6,9.6)),4.);b=smin(b,ell(p-Hu,vec3(7.6,6.,9.4)),4.);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;b=smin(b,ell(p-C-vec3(6.2,1.2,s*4.3),vec3(3.4,3.6,4.6)),1.6);b=smin(b,cap(p,Hu+vec3(1.,1.,s*3.),Hd+vec3(-4.,1.,s*1.4),4.4,3.4),2.5);}
 b=smin(b,cap(p,C+vec3(3.,4.,0.),Hd+vec3(-3.,-1.,0.),6.2,4.2),3.);
 vec3 r=p-C;float flank=smoothstep(3.,-3.,r.y)*smoothstep(-13.,-8.,r.y);b+=.55*sin(r.y*2.1+abs(r.z)*.35-r.x*.3)*flank*smoothstep(1.5,5.,abs(r.z));
 // Limbs, lean and roped.
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 h=i==0?hR:hL,e=i==0?eR:eL,sh=i==0?sR:sL;
  float a=ell(p-sh,vec3(4.7,5.,4.3));a=smin(a,cap(p,sh,e,3.5,2.5),1.8);a=smin(a,cap(p,mix(sh,e,.3)+vec3(1.1,0.,0.),mix(sh,e,.75)+vec3(.8,0.,0.),2.6,1.9),1.);a=smin(a,cap(p,e,mix(e,h,.45),2.5,2.7),1.2);a=smin(a,cap(p,mix(e,h,.4),h,2.6,1.5),1.);b=smin(b,a,1.8);
  float l=cap(p,Hp[i],K[i],5.4,3.3);l=smin(l,cap(p,Hp[i]+vec3(1.5,0.,s),mix(Hp[i],K[i],.8)+vec3(1.4,0.,0.),3.8,2.4),1.);l=smin(l,cap(p,K[i],mix(K[i],Q[i],.5)+vec3(-1.,0.,0.),3.,2.7),1.5);l=smin(l,cap(p,mix(K[i],Q[i],.4),Q[i],2.5,1.7),1.2);l=smin(l,cap(p,Q[i],F[i]+vec3(0.,1.5,0.),1.75,1.6),.8);l=smin(l,length(p-Q[i]-vec3(-.5,0.,0.))-1.95,.8);b=smin(b,l,2.2);}
 float ear=cap(p,Hd+vec3(-2.,3.,3.5),Hd+vec3(-4.5,2.,9.),1.3,.5);ear=min(ear,cap(p,Hd+vec3(-2.,3.,-3.5),Hd+vec3(-4.5,1.,-9.),1.3,.5));b=smin(b,ear,1.);
 vec3 tb=P+vec3(-6.,1.,0.),tm=P+vec3(-10.,-8.,sin(uPose.x*6.28)*2.),te=P+vec3(-9.,-17.,sin(uPose.x*6.28+1.)*3.);b=smin(b,min(cap(p,tb,tm,1.1,.8),cap(p,tm,te,.8,.6)),1.);
 b+=(fbm(p*.9)-.5)*.55;vec2 o1=vec2(b,1.);
 // It was opened once, from the throat to the belly.
 vec3 wo=p-mix(P,C,.45)-vec3(7.2,0.,.6);float cut=ell(wo,vec3(4.6,8.,2.5+.7*sin(p.y*1.3)));if(b<3.){float n=smax(b,-cut,.5);if(-cut>b-.1)o1=vec2(n,6.);else o1=vec2(n,cut<.55?6.:1.);}for(int i=0;i<4;i++){float y=5.-float(i)*3.1;vec3 m=mix(P,C,.45)+vec3(6.3,y,.6);o1=pick(o1,vec2(cap(p,m+vec3(-.4,.7,3.2),m+vec3(.5,-.4,-.4),.55,.25),2.));o1=pick(o1,vec2(cap(p,m+vec3(-.4,.9,-3.),m+vec3(.4,.1,-.9),.55,.25),2.));}
 float ud=ell(p-P-vec3(4.2,-5.2,0.),vec3(3.3,3.,3.7));for(int i=0;i<4;i++){vec3 t=P+vec3(3.2+2.4*float(i/2),-7.4,i%2==0?1.6:-1.6);ud=smin(ud,cap(p,t,t+vec3(.3,-2.2,0.),.75,.45),.6);}o1=pick(o1,vec2(ud+.25*(fbm(p*1.7)-.5),6.));
 // A skull with the skin gone. Long, heavy, and it hangs.
 vec3 q=p-Hd;float an=-.72+.25*uPose.y;q.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*q.xy;q.xy=vec2(q.x,q.y);vec3 m=vec3(q.xy,abs(q.z));
 float s=ell(q-vec3(-.5,1.,0.),vec3(5.2,4.6,4.7));s=smin(s,cap(m,vec3(2.,.6,1.2),vec3(13.,-.6,.9),3.3,2.1),1.6);s=smin(s,cap(m,vec3(2.2,2.2,3.6),vec3(.2,1.6,4.8),1.5,1.2),1.);s=smin(s,cap(m,vec3(1.,-1.5,3.6),vec3(8.,-1.8,2.2),1.1,.7),.8);s=smax(s,-ell(m-vec3(2.9,.9,4.5),vec3(2.1,1.7,2.)),.5);s=smax(s,-ell(m-vec3(12.9,1.,.95),vec3(2.6,1.3,.75)),.4);s=smax(s,-ell(m-vec3(7.5,-.4,3.6),vec3(3.6,.7,1.3)),.5);
 float j=cap(m,vec3(0.,-3.4,2.9),vec3(11.5,-5.2-uPose.z*1.5-uPose.y*1.5,1.1),1.15,.8);s=min(s,j);for(int i=0;i<5;i++){float x=5.6+float(i)*1.5;s=min(s,cap(m,vec3(x,-2.1,2.1-.12*float(i)),vec3(x-.1,-3.7,2.-.12*float(i)),.55,.3));}s+=(fbm(p*1.4)-.5)*.35;o1=pick(o1,vec2(s,2.));o1=pick(o1,vec2(length(m-vec3(2.6,.9,3.3))-.95,9.));
 vec3 h0=vec3(-1.2,3.6,3.2),h1=vec3(-2.2,5.6,9.5),h2=vec3(1.2,11.2,13.),h3=vec3(4.2,16.,11.2);float hn=smin(smin(cap(m,h0,h1,2.,1.75),cap(m,h1,h2,1.75,1.15),.8),cap(m,h2,h3,1.15,.15),.5);if(lead>.5){vec3 a=vec3(-2.6,3.4,2.),c=vec3(-7.5,8.,5.),e=vec3(-8.,17.,7.5);hn=min(hn,smin(cap(m,a,c,1.9,1.6),cap(m,c,e,1.6,.15),.8));}hn+=.13*sin(length(q-h0)*3.2);o1=pick(o1,vec2(hn,3.));
 vec3 rg=q-vec3(14.6,-1.6,0.);o1=pick(o1,vec2(length(vec2(length(rg.yz+vec2(1.2,0.))-1.7,rg.x))-.42,4.));
 for(int i=0;i<2;i++){vec3 f=p-F[i];float hf=max(cap(f,vec3(.2,.8,0.),vec3(2.6,-.3,0.),2.1,2.3),-(f.y+1.5));hf=max(hf,.28-abs(f.z)*step(.8,f.x)-step(f.x,.8)*9.);o1=pick(o1,vec2(hf,7.));}
 for(int i=0;i<2;i++){vec3 h=i==0?hR:hL;float a=ell(p-h,vec3(2.5,2.5,2.5));o1=pick(o1,vec2(a+.3*sin(dot(p-h,D)*3.),7.));}
 if(lead>.5){vec3 c=p-C-vec3(11.,-1.,0.);float R=3.1+.9*smoothstep(-1.,-5.2,c.y)-1.6*smoothstep(.8,2.8,c.y),be=max(length(c.xz)-R,abs(c.y+1.2)-4.);be=max(be,-max(length(c.xz)-R+.6,abs(c.y+3.)-4.));o1=pick(o1,vec2(be*.8,4.));o1=pick(o1,vec2(length(c+vec3(0.,5.3,0.))-1.2,4.));o1=pick(o1,vec2(cap(c,vec3(0.,2.8,0.),vec3(-4.,6.5,0.),.5,.5),4.));}
 // A butcher's cleaver on a pole: forged by nobody who cared.
 vec3 g=p-G;float U=dot(g,D),V=dot(g,N),W=dot(g,cross(D,N));o1=pick(o1,vec2(max(length(vec2(V,W)+.25*vec2(sin(U*.5),cos(U*.37)))-.95,abs(U-2.)-25.),5.));
 float u=U-19.5,edge=12.5-.030*u*u+.35*sin(u*2.3)*step(.0,sin(u*.9+1.)),th=mix(.75,.10,clamp(V/edge,0.,1.));float bl=max(max(abs(u)-7.6-.11*V,V-edge),max(-V-1.,abs(W)-th));bl=max(bl,1.35-length(vec2(u-4.6,V-3.4)));bl+=.12*(fbm(p*1.3)-.5);o1=pick(o1,vec2(bl*.85,V>edge-1.7?8.:4.));for(int i=0;i<3;i++)o1=pick(o1,vec2(length(vec2(length(vec2(V,W))-1.2,u+5.-float(i)*4.6))-.45,4.));
 o1=pick(o1,vec2(min(cap(vec3(u,V,W),vec3(3.,-.5,0.),vec3(4.5,-5.,0.),.9,.7),cap(vec3(u,V,W),vec3(4.5,-5.,0.),vec3(-1.,-7.,0.),.7,.1)),4.));return o1;}
vec3 nor(vec3 p){vec2 e=vec2(.07,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
void main(){pose();vec3 v=normalize(vec3(.78,.40,.62)),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);vec3 sum=vec3(0.);float cov=0.,glow=0.;
 for(int k=0;k<4;k++){vec2 s=(gl_FragCoord.xy-uAt+(vec2(k&1,k>>1)-.5)*.5)/uCell.x*100.+vec2(-50.,-14.);vec3 ro=rt*s.x+up*(s.y)+v*70.,p;float t=0.;vec2 h;bool on=false;for(int i=0;i<110;i++){p=ro-v*t;h=map(p);if(h.x<.02){on=true;break;}t+=h.x*.8;if(t>150.)break;}if(!on)continue;
  vec3 n=nor(p);float ao=1.;for(int i=1;i<6;i++){float d=float(i)*1.1;ao-=(d-map(p+n*d).x)*.13/float(i);}ao=clamp(ao,0.,1.);
  vec3 key=normalize(rt*-.45+vec3(0,1.15,0)+v*.55),rim=normalize(rt*.9+vec3(0,.5,0)-v*.55);float sh=1.,tt=1.;for(int i=0;i<22;i++){float d=map(p+n*.3+key*tt).x;sh=min(sh,7.*d/tt);tt+=clamp(d,.5,4.);if(sh<.02||tt>50.)break;}sh=clamp(sh,0.,1.);
  float di=max(0.,dot(n,key))*sh,ri=pow(max(0.,dot(n,rim)),1.4),sp=pow(max(0.,dot(reflect(-key,n),v)),22.)*sh,g=fbm(p*1.1);vec3 c;float shine=.25;
  if(h.y<1.5){float m=fbm(p*.115+vec3(4.7,1.2,8.3)),dirt=smoothstep(22.,2.,p.y);c=mix(vec3(.20,.18,.165),vec3(.016,.013,.015),smoothstep(.525,.548,m));c*=.62+.6*g;c=mix(c,vec3(.11,.07,.055),dirt*.72);c=mix(c,vec3(.15,.022,.018),smoothstep(.64,.76,fbm(p*.33+9.))*.7);}
  else if(h.y<2.5){c=vec3(.62,.57,.47)*(.45+.8*g);c=mix(c,vec3(.16,.08,.05),smoothstep(.55,.25,g)*.6);}else if(h.y<3.5){c=mix(vec3(.060,.048,.042),vec3(.40,.34,.26),smoothstep(6.,18.,length(p-Hd)))*(.5+g);shine=.5;}
  else if(h.y<4.5){c=mix(vec3(.13,.125,.13),vec3(.16,.075,.040),smoothstep(.42,.62,g))*(.6+.6*g);shine=1.1;}else if(h.y<5.5){c=vec3(.085,.050,.032)*(.5+g);}else if(h.y<6.5){c=vec3(.24,.050,.042)*(.5+g);shine=.9;}else if(h.y<7.5){c=vec3(.040,.032,.030)*(.6+g);shine=.5;}else if(h.y<8.5){c=vec3(.50,.50,.52)*(.6+.6*g);shine=1.6;}else{c=vec3(.20);}
  vec3 l=c*(di*vec3(1.95,1.9,1.84)+.20*ao*(.6+.4*n.y)*vec3(.75,.85,1.1)+ri*ao*vec3(.34,.40,.52))+sp*shine*vec3(.30,.31,.34);l*=mix(.35,1.,ao);sum+=l;cov+=1.;if(h.y>7.5)glow+=1.;}
 if(cov<2.){o=vec4(0.);return;}sum/=cov;/* as the eye sees it, so that the dark keeps its steps. Alpha: 1 a body, .7 what can burn rose */o=vec4(pow(clamp(sum,0.,1.),vec3(1./2.2)),glow>cov*.5?.7:1.);}
