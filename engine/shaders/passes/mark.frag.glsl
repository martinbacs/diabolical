#include "../common/noise.glsl"
// Danger has one language: fire. Black soot outside, blood red, the place's own fire colour, and a thin pale heart.
// Flames are drawn in hard steps on the pixel grid and move at 20 pictures a second, like drawn animation.
in vec2 P;flat in vec4 a,b;out vec4 o;uniform vec4 uView;uniform vec2 uRes;uniform vec3 uFire;uniform float uT,uGrid;uniform sampler2D uH0;
float dz;vec3 warm,fire,core;
// Five steps from soot to white heat. heat under 0 is nothing.
vec4 ramp(float h){h+=dz*.1;if(h<.0)return vec4(0);vec3 f=fire;
 if(h<.14)return vec4(f*.012,.8);if(h<.32)return vec4(f*.1+vec3(.008,0,.004),.95);if(h<.56)return vec4(f*.46,1.);if(h<.84)return vec4(f*1.35+vec3(.05,.03,0.),1.);if(h<1.14)return vec4(warm*1.7,1.);return vec4(mix(warm,core,.55)*2.5,1.);}
// Dark sinews that run through a flame and climb with it.
float sinew(vec2 q){float v=vn(q+vec2(vn(q*1.9)*1.3,0.));return pow(1.-abs(v*2.-1.),7.);}
vec4 over(vec4 a,vec4 b){return vec4(a.rgb*a.a+b.rgb*b.a*(1.-a.a),a.a+b.a*(1.-a.a));}
float blob(vec2 q,vec2 r){return length(q/r);}
// How much of a skull's openings is here: two sockets under a heavy brow, a nose, a mouth pulled open by scream.
float holes(vec2 v,float scream){v.x=abs(v.x);vec2 w=v-vec2(.31,.06);w.y-=.5*w.x;float e=max(blob(w,vec2(.24,.21)),1.+(w.y-.1)*7.),n=max(blob(v-vec2(0.,-.24),vec2(.09,.13)),1.-(v.x-.02)*22.),h=.09+scream*.24;
 float m=blob(v-vec2(0.,-.56-scream*.16),vec2(.3-.05*scream,h));float tooth=abs(fract(v.x*7.+.5)-.5)*2.,edge=abs(v.y+.56+scream*.16)/h;if(edge>.52&&tooth<.62)m=max(m,1.1);return min(min(e,n),m);}
// A hole burst through the stone: how deep it goes at x, in jagged steps, and how far the broken lip stands up.
float burst(float x,float R,float s){float k=clamp(1.-abs(x)/R,0.,1.);float j=x*.42+s*50.,c=floor(j),f=fract(j);return pow(k,.6)*(6.+8.*mix(h11(c),h11(c+1.),f)*(.4+.6*k));}
float slabs(float x,float R,float s){float t=0.;for(int i=0;i<6;i++){float j=float(i),d=i<3?-1.:1.,l=h11(j*5.1+s*70.),at=d*R*(.62+.21*mod(j,3.)),w=2.+1.6*l,u=(x-at)*d/w;t=max(t,(2.2+4.2*l)*(u<.55?1.-(.55-u)/1.1:1.-(u-.55)/.35));}return t;}
void paint(){
 float px=uView.w*2./uGrid;vec2 p=(floor(P/px)+.5)*px,c=a.yz;float r=a.w,s=b.w;int k=int(a.x+.5);vec3 hot=vec3(1.,.93,.72)*2.6,rim=uFire*1.9+vec3(.12,.02,0.);vec3 col=vec3(0);float al=0.;
 float T=floor(uT*20.)/20.;dz=bayer(floor(P/px))-.5;warm=mix(uFire,vec3(1.,.5,.14),.5);fire=uFire;core=vec3(1.,.86,.62);
 if(k==7){ // his own fire is cold: it swells and tears into threads as it goes out
  fire=vec3(.05,.5,.72);warm=vec3(.16,.95,1.15);core=vec3(.8,1.05,1.1);vec2 d=rot(b.x)*(p-c)/r;float age=b.y;d.x*=.62;float n=fbm(vec2(d.x*1.3-T*8.+s*31.,d.y*2.1+s*17.));d.y+=(vn(vec2(d.x*1.6-T*7.,s*23.))-.5)*.7*age;
  float h=(1.-length(d))*(1.5-.75*age)+(n-.5)*(.55+1.1*age)-sinew(vec2(d.x*1.2-T*6.,d.y*2.+s*9.))*.45*age-.28*age;vec4 f=ramp(h);f.a*=1.-.5*age*age;o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
 if(k==1){ // a spat bolt: a torn comet, hottest at the lip, its tail splitting as it burns out
  vec2 d=rot(b.x)*(p-c)/r;float back=max(0.,-d.x),n=fbm(vec2(d.x*.75+T*9.,d.y*1.5+s*31.)),w=vn(vec2(d.x*.9+T*7.,s*17.))-.5;d.y+=w*back*.42;
  float body=1.12-length(vec2(d.x>0.?d.x*1.05:d.x*.27,d.y*(1.+back*.1)));body-=.5*exp(-pow(d.y/.22,2.))*smoothstep(1.6,3.2,back);
  float h=body*1.2+(n-.52)*(.35+back*.62)-sinew(vec2(d.x*.8+T*8.,d.y*2.3+s*9.))*.4;h=max(h,(1.-length(d-vec2(.12,0.)))*1.5);vec4 f=ramp(h);o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
 if(k==0){ // a burning skull thrown out of the dark
  float near=1.-b.x;vec2 v=(p-c)/r;float up=max(0.,v.y),n=fbm(vec2(v.x*1.5+s*23.,v.y*.8-T*3.4)),w=vn(vec2(v.y*1.1-T*4.,s*11.))-.5;vec2 q=v;q.x+=w*up*.9;
  float h=1.22-length(vec2(q.x*(1.+up*.12),q.y>0.?q.y*.46:q.y))+(n-.5)*(.55+up*.75);h-=sinew(vec2(q.x*1.7+s*9.,v.y*1.1-T*3.6))*.5;vec4 f=ramp(h);
  if(r<5.5){ // small ones stay apart from each other: little skulls, lit from inside, no long flames
   float l=min(length((v-vec2(0.,.15))/vec2(.86,.82)),length((v+vec2(0.,.5))/vec2(.55,.5)));f=ramp(min((1.12-l)*2.+(n-.5)*.35,1.1));vec2 e=vec2(abs(v.x)-.34,v.y-.08);if(length(e/vec2(.24,.26))<1.||abs(v.x)<.3&&abs(v.y+.55)<.13)f=vec4(uFire*.05,1.);}
  else if(r<7.)f=ramp(h*1.2+.12); // a coal: too small for a face, so it is all heat
  else{vec2 u=rot(.3*sin(T*2.6+s*20.))*v*1.06;float bite=.5+.5*sin(T*7.+s*9.),skull=min(blob(u-vec2(0.,.26),vec2(.7,.66)),min(blob(vec2(abs(u.x)-.36,u.y+.12),vec2(.3,.22)),max(abs(u.x)/(.42+.18*(u.y+.6)),abs(u.y+.52+.1*bite)/(.42+.1*bite))));
   if(skull<1.){float hole=holes(u,bite),crack=abs(vn(u*3.3+s*40.)-.5),edge=smoothstep(.62,1.,skull);vec3 bone=mix(uFire*.75,warm*1.35,edge*(.4+.6*smoothstep(-.7,.6,u.y)))*(.75+.5*vn(u*2.6+s*40.));bone=mix(bone,uFire*.12,step(crack,.045)*(1.-edge));bone=mix(bone,mix(warm,core,.4)*2.2,step(.9,skull));
    // Lit from inside like the small ones, with black holes in it: red on red vanishes, and dark on red too.
    if(hole<1.)bone=u.y>-.12&&hole<.24?mix(warm,core,.5)*2.4:vec3(.006,.001,.003);f=vec4(bone,1.);}}
  f.rgb*=.5+.5*near;f.a*=.55+.45*smoothstep(0.,.35,near);o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
 if(k==4){ // fire standing on the floor. In the tall ones something screams on its way up
  vec2 q=p-c;float H=b.x,y=max(0.,q.y/max(H,1.)),floorX=q.x,low;
  // It never starts on a line: out of a crack it comes up from inside the stone, elsewhere it lies on the floor like burning oil.
  if(b.y>.5)low=q.y+burst(q.x,r*1.35,s)-.6;else low=q.y+r*.3*sqrt(max(0.,1.-pow(q.x/(r*1.25),2.)))-1.6*(vn(vec2(q.x*.55+s*40.,T*3.))-.35)*step(q.y,2.);if(low<0.)discard;float tall=smoothstep(26.,44.,H);
  q.x+=(vn(vec2(q.y*.075-T*4.2,s*13.))-.5)*r*1.5*min(y,1.)+(vn(vec2(q.y*.2-T*7.,s*29.+4.))-.5)*r*.5*min(1.,y*2.);
  // three tongues that climb at their own pace, torn by stretched noise and laced with dark sinew
  float n=fbm(vec2(q.x*.2+s*37.,q.y*.05-T*3.3)),fine=vn(vec2(q.x*.5+s*11.,q.y*.11-T*6.5)),h=-1.;
  for(int i=0;i<3;i++){float j=float(i)-1.,top=(i==1?1.12:.62+.3*vn(vec2(T*2.7+j*5.,s*7.))),X=q.x-j*r*(.5+.25*y)-sin(q.y*.09-T*6.+j*2.2+s*8.)*r*.3*y,W=r*(i==1?.92:.52)*(1.-.75*smoothstep(.1,1.,y/top));h=max(h,(1.-abs(X)/max(W,.6))*.95-1.3*pow(max(0.,y/top-.45),2.));}
  h+=(n-.5)*(1.+1.2*min(y,1.))+(fine-.5)*.42*min(1.,y*3.);
  h-=sinew(vec2(q.x*.17+s*7.,q.y*.08-T*3.8))*(.25+.5*min(y,1.));h=min(h,.62+.85*(1.-y)-.5*abs(q.x)/r);
  // squeezed in the crack, bursting wide over the lip, with small flames creeping out sideways
  if(b.y>.5)h-=smoothstep(3.,-7.,q.y)*smoothstep(.15,.8,abs(floorX)/r)*.9;
  float creep=vn(vec2(floorX*.42+s*21.,T*2.6))*vn(vec2(floorX*.9-T*2.*sign(floorX),s*5.)),lick=1.05-abs(floorX)/(r*1.75)-max(0.,q.y+1.)/(r*(.12+1.1*creep));h=max(h,min(lick*1.1,.95)*smoothstep(4.,16.,H));h-=.5*smoothstep(1.4,0.,low);
  float ph=fract(uT*1.15+s*3.),show=tall*smoothstep(0.,.18,ph)*smoothstep(1.,.6,ph);vec2 v=(q-vec2(0.,H*(.34+.42*ph)))/(r*1.05);v.y*=.82;float hole=holes(v,.9);h+=show*.3*smoothstep(1.25,.5,blob(v-vec2(0.,-.1),vec2(.75,1.05)));h-=show*1.*smoothstep(1.35,.75,hole);
  vec4 f=ramp(h);
  float sm=fbm(vec2(q.x*.09+s*19.,q.y*.045-T*1.7)),sk=(sm-.45)*2.2-abs(q.x)/(r*1.7)-pow(max(0.,y-.95)*1.9,2.)+.12;if(y>.45&&sk>0.)f=over(f,vec4(vec3(.006,.005,.008),.55*smoothstep(0.,.18,sk+dz*.12))),f.rgb/=max(f.a,.001);
  for(int i=0;i<7;i++){float j=float(i),l=h11(j*7.3+s*91.),t=fract(uT*(.8+l*.8)+l*9.);vec2 e=vec2((h11(j*3.1+s*17.)-.5)*r*1.7+sin(uT*6.+j*2.)*r*.35*t,H*(.15+1.2*t));vec2 g=abs(p-c-e);if(max(g.x,g.y)<px*(t<.5?.95:.6)&&t<.93)f=vec4(mix(warm*2.4,uFire*1.3,t),1.);}
  o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
 if(k==6){ // the burst stone itself. b.y 0 is the hole and its cracks, behind the fire; 1 is the broken lip, in front
  vec2 q=p-c;float R=r*1.35,heat=b.x,d=burst(q.x,R,s);
  if(b.y<.5){if(q.y>0.)discard;float in0=q.y+d;vec4 f=vec4(0);
   if(in0>0.){float n=fbm(vec2(q.x*.3+s*30.,q.y*.22-T*1.6));f=vec4(uFire*.012,1.);if(in0>1.1){vec4 g=ramp(heat*(1.5-abs(q.x)/R*1.1+in0*-.03)+(n-.55)*.9-.22);if(g.a>0.)f=vec4(g.rgb,1.);}}
   else{float far=length(q/vec2(r*2.7,19.)),a0=atan(q.x,-q.y),v=abs(fract(a0*1.9+s*9.+(vn(q*.33+s*60.)-.5)*1.1)-.5)*length(q)*.55;if(far<1.){float w=1.25*(1.-far)+.12;if(v<w*.5)f=vec4(far<.35+.5*heat?mix(uFire*1.5,warm*1.9,step(far,.5*heat))*(.12+heat*(.75+.25*sin(T*9.+far*9.))):vec3(.004),1.);else if(v<w+.7)f=vec4(0,0,0,.8*(1.-far));f=over(f,vec4(0,0,0,.6*smoothstep(1.,.35,far)));f.rgb/=max(f.a,.001);}}
   o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
  float top=slabs(q.x,R,s),foot=-1.6-1.5*vn(vec2(q.x*.7,s*8.));if(q.y>top||q.y<foot||top<=0.)discard;
  float edge=slabs(q.x-sign(q.x)*px*1.1,R,s),lit=step(edge,q.y)+step(top-px*1.1,q.y);float g=vn(p*.9+s*9.);vec3 k=vec3(.017,.015,.023)*(.45+floor(g*4.)*.35);k+=uFire*heat*(1.1*min(lit,1.)+.2*step(.55,g)*smoothstep(R*1.2,0.,abs(q.x)))+vec3(.05,.055,.075)*step(top-px*1.1,q.y);o=vec4(k,1.);return;}
 if(k==5){vec2 d=abs(p-c)/r*(1.+.05*sin(uT*7.));float m=max(d.x,d.y),w=px*1.6/r;if(abs(m-1.)<w&&min(d.x,d.y)>.62){al=1.;col=vec3(1.5,.95,.22);}else if(abs(m-1.)<w*1.9&&min(d.x,d.y)>.62-w)al=.8;
 }else if(k==2){if(b.y>.5){rim=vec3(.1,.95,1.15);hot=vec3(.6,1.4,1.5);}vec2 d=(p-c)/vec2(r,max(r*.3,3.2));float l=length(d),w=max(px*1.3/max(r*.3,3.2),.13),kk=clamp(b.x,0.,1.),blink=step(.0,sin(uT*mix(9.,34.,kk)));
  float ring=step(abs(l-1.),w),inner=step(abs(l-max(1.-kk,.04)),w*.8),fill=step(l,1.)*(.12+.3*kk);al=clamp(max(ring,inner)*.95+fill,0.,1.);col=rim*(ring+inner)*(.8+.9*kk)+hot*inner*kk*.4+rim*fill*blink*.5;if(l>1.+w&&l<1.+w*2.2)al=.7;
 }else if(k==3){vec2 d=b.xy-c;float L=length(d);d/=max(L,.01);vec2 q=p-c;float x=dot(q,d),y=abs(dot(q,vec2(-d.y,d.x)));if(x<0.||x>L)discard;float h=b.z,wob=.75+.35*vn(vec2(x*.12-uT*26.,s*9.)),R=r*wob;
  if(h<.99){al=step(y,px*.8)*step(.45,fract(x*.07-uT*2.5))*(.35+.6*h);col=rim*al;}else{float n=fbm(vec2(x*.05-T*9.,q.x*.1+q.y*.1+s*7.));vec4 f=ramp((1.-y/(r*1.25))*1.25+(n-.5)*1.5);o=vec4(f.rgb*f.a,f.a);if(f.a<=0.)discard;return;}
 }
 if(al<=.01)discard;o=vec4(col*al,al);
}
// Fire burns around him, not over him: he has to see where he stands in the middle of it.
void main(){paint();vec2 q=gl_FragCoord.xy/uRes;if(texture(uH0,q).a>.5)o*=.2;}
