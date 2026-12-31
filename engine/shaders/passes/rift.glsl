// Inside the black sun. Its walls are the dead, laid round a hole in the middle of the picture, and the fall folds them until they tear.
// uTrip: how deep (0 the edge, .5 folded, 1 torn open), how far he has fallen, how far the whole thing has turned, seed. uF0, uF1, uF2 hold the giant's skin here.
uniform vec4 uTrip;
const vec3 TORN=vec3(.42,1.,1.12);
// From the middle: x how far out, in half heights of the picture; y the angle.
vec2 polar(vec2 p){vec2 s=(p-uView.xy)/uView.w;return vec2(length(s),atan(s.y,s.x));}
vec3 hue(float x){vec3 c=.5+.5*cos(6.283*(x+vec3(.0,.47,.82)));return c*c*vec3(1.,.2,1.);} // blood, violet, a little gold; never the hero's cyan
/** Light from hoops that rush outward past him. z: how deep. */ float hoop(float z){float f=fract(z);return exp(-f*9.)+.35*exp(-(1.-f)*40.);}
vec3 rift(vec2 p){
 float k=uTrip.x,t=uT,far=uTrip.y,sd=uTrip.w;vec2 q=polar(p);float r=max(q.x,.004),a=q.y+uTrip.z,z=.72/r+far*.0011;
 float enter=smoothstep(.04,.3,k),fold=smoothstep(.25,.6,k),tear=smoothstep(.72,1.,k),near=smoothstep(.1,.5,r),deep=smoothstep(.015,.12,r);
 vec3 c=vec3(0);
 // 1. The edge: storm and stars pulled into threads, and the ring of the sun coming up round him and past him.
 if(enter<1.){float tw=a+.55/r*.3+far*.0002,s=0.;for(int i=0;i<3;i++){float n=90.+70.*float(i),id=floor(tw/6.2832*n),h=h21(vec2(mod(id,n),float(i)*7.+sd)),u=fract(tw/6.2832*n)-.5,v=fract(log(r)*.55-far*.00042*(1.+h)+h*17.);s+=smoothstep(.5,.0,abs(u))*pow(v,14.)*step(.45,h)*(.4+h);}
  float cl=fbm(vec2(cos(a),sin(a))*2.1+vec2(log(r)*1.7-far*.0007,log(r)*.6)),R=.5+2.6*smoothstep(0.,.24,k),x=r-R;vec3 storm=mix(vec3(.5,.03,.05),uHazeOut*2.,smoothstep(.0,1.3,abs(x)))*smoothstep(.35,.85,cl)*1.1;
  c+=(1.-enter)*(storm+vec3(1.,.72,.45)*s*1.3*deep+(uHazeIn*exp(-abs(x)*6.)*(.4+cl)+vec3(1.,.86,.62)*exp(-abs(x)*42.)*2.6));c*=mix(1.,smoothstep(-.02,.01,x),(1.-enter)*.9);}
 // 2. The walls. They fold like a mirror box, more and more, and every hoop turns them a little further.
 if(enter>0.){float step1=floor(z),N=4.+2.*floor(h11(step1*3.1+sd)*3.9),w=6.2832/N,b=a+fold*(.5*sin(z*.7+t*.3)+(h11(step1+sd)-.5)*1.4)+.12*sin(z*1.3-t*.5);
  float m=abs(mod(b,w)-w*.5);b=mix(b,m+w*.25,step(.02,fold));float bend=fold*.16*sin(m*9.+z*2.);
  vec2 u=vec2(b/6.2832*3.,z*.62+bend);float lod=log2(768.*max(1.*.62*.72/(r*r),3./(6.2832*r))/(uRes.y*.5));vec4 A=textureLod(uF0,u,lod),B=textureLod(uF1,u,lod),C=textureLod(uF2,u,lod);vec3 al=B.rgb*B.rgb;vec2 n=A.xy/max(A.a,.01);
  // Lit by the hoops as they go by, from the middle, and by colour that runs through the cracks.
  float hp=hoop(z*1.),low=max(0.,-n.y*.8+.35),side=pow(max(0.,abs(n.x)),1.5),vein=pow(.5+.5*sin(6.283*(C.a*3.+z*.5-t*.35)),10.)*(1.-C.g),shade=exp(-.16/r)*near;
  vec3 h=hue(z*.13+fold*(m*.35+.12*sin(z+t*.4))+.06*t*fold);vec3 wall=al*(vec3(.9,.13,.2)*(1.-fold)+h*1.5*fold+.12)*(low*(.35+3.2*hp)+side*.6)*C.g*1.7+h*(side*hp*.5+vein*(.1+.55*fold))+vec3(1.,.74,.5)*hp*hp*pow(low,3.)*B.a*.35;
  // The seams where the mirrors meet.
  float seam=exp(-min(m,abs(w*.5-m))*r*mix(60.,26.,tear))*fold;wall+=mix(h*.5,TORN*1.6,tear)*seam*(.25+hp)*near;
  c=mix(c,wall*shade,enter*deep);
  // Hoops themselves: thin, broken, fast.
  float brk=smoothstep(.42,.6,vn(vec2(cos(a),sin(a))*2.6+step1*7.+sd));c+=mix(vec3(1.,.3,.1),h*1.2,fold)*hp*hp*brk*near*enter*.5*smoothstep(3.5,.6,r);}
 // 3. The way out: a point, then cracks that run outward from it, then nothing but light.
 float g=.5+.5*sin(t*2.3);vec3 pit=mix(vec3(1.,.35,.16),TORN,smoothstep(.45,.85,k));c+=pit*enter*(exp(-r*mix(26.,7.,tear))*(.7+.2*g)+exp(-r*90.)*2.);
 if(tear>0.){float e=0.;for(int i=0;i<2;i++){float n=7.+6.*float(i),v=a*n/6.2832+1.1*(vn(vec2(r*5.,sd+float(i)*9.))-.5)+.5*(vn(vec2(r*15.,sd+3.))-.5),h=h21(vec2(mod(floor(v),n),sd+float(i))),reach=tear*(.5+1.9*h);e+=exp(-abs(fract(v)-.5)*r*mix(170.,14.,tear*tear))*smoothstep(reach,reach*.5,r);}c+=TORN*e*tear*1.5;c=mix(c,TORN*1.5,smoothstep(.86,1.,k)*(.25+.75*smoothstep(2.2*smoothstep(.86,1.,k),.0,r)));}
 return c;}
// The air between him and what comes at him, and the light on it: from behind, out of the middle, with a hoop's flash now and then.
vec3 riftAir(vec2 p){float r=polar(p).x;return mix(vec3(.05,.006,.03),TORN*.5,smoothstep(.7,1.,uTrip.x))*(.4+exp(-r*3.));}
vec3 riftLight(vec4 g0,vec3 al,vec4 g2,float gloss,vec2 p){
 vec3 n=vec3(g0.xy,sqrt(max(0.,1.-dot(g0.xy,g0.xy))));vec2 to=normalize(uView.xy-p+1e-3);float f=max(0.,dot(n.xy,to)),ed=pow(1.-n.z,1.5),dep=max(0.,-g0.z),flash=hoop(uTrip.y*.0011+dep*.02),tear=smoothstep(.55,.95,uTrip.x);
 vec3 back=mix(vec3(1.,.42,.2),TORN,tear),cold=normalize(vec3(-.35,.7,.6));float w=max(0.,dot(n,cold));
 return (back*f*(ed*2.4+al*2.4)*(.55+.9*flash)+vec3(.8,.68,1.)*(al*w*3.2+pow(w,34.)*gloss*.22))*(.3+.7*g2.y)*(1.-step(.25,g2.x));}
