// The place smaller than an atom. Black, drawn in single dots like the plates that first caught such things, and everywhere eyes that are shut. The one across the sky is the largest.
// uMind: where the look rests on the stage, how far open the great eye is, and how much light its sky has.
uniform vec4 uMind;uniform float uReach;
/** A shut eye, one unit wide to each side. x: line work, y: the soft body of the ball under the lid, z: the opening, w: distance from the middle of the ball. */
vec4 lids(vec2 u,float open,float sd){
 float x=u.x,arch=max(0.,1.-x*x),low=-.3*arch+.05*x,up=low+open*.95*pow(arch,.8),y=u.y,in1=smoothstep(1.02,.94,abs(x));
 float ball=length(u*vec2(.8,1.05)-vec2(0.,.1)),body=smoothstep(1.,.2,ball);
 // folds of the lid, closer together towards the brow, and the lashes: long threads that sway
 float v=(y-up)/(.16+.75*arch),folds=step(0.,v)*smoothstep(1.5,.2,v)*pow(.5+.5*cos(6.2832*(v*5.+.35*vn(u*4.+sd))),7.)*in1;
 float w=(low-y),fan=x*17.+w*(x*7.+1.2*sin(uT*.6+x*3.+sd)),id=floor(fan),len=(.22+.3*h11(id+sd*7.))*(.3+arch),lash=step(0.,w)*smoothstep(len,len*.2,w)*smoothstep(.34,.08,abs(fract(fan)-.5))*in1;
 float line=(exp(-abs(y-up)*70.)+exp(-abs(y-low)*90.))*in1;return vec4(line*.8+folds*.5+lash*.75,body,step(low,y)*step(y,up)*step(abs(x),1.)*step(.02,open),length(u-vec2(0.,.02)));}
/** The colour law of the zone: x runs from deep violet through ash to a sick rose. */ vec3 pale(float x){return mix(vec3(.13,.05,.5),mix(vec3(.6,.56,.7),vec3(.62,.16,.42),smoothstep(.6,1.,x)),smoothstep(0.,.6,x));}
vec3 unseen(vec2 p){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),cell=floor(uv*g);p=uView.xy+((cell+.5)/g*2.-1.)*uView.zw;
 vec3 d=ahead(p);vec2 q=d.xy/max(.25,-d.z);if(d.z>-.25)q*=1.5;float t=uT,look=smoothstep(uReach*1.6,uReach*.3,length(p-uMind.xy));
 float like=0.,tone=.2;vec3 c=vec3(.0018,.0008,.006);
 // Waves from the corners of the great eye cross each other over the whole sky.
 vec2 e=(q-vec2(0.,.17))/vec2(.62,.5);e.y+=.015*sin(t*.5);float a=length(e-vec2(-1.,0.)),b=length(e-vec2(1.,0.)),wave=.5+.5*cos((a-b)*21.),run=.5+.5*cos((a+b)*17.-t*1.1);
 like+=.085*wave*wave*run*smoothstep(3.6,.6,a+b-1.4);tone=.12+.25*run;
 // The great eye.
 float o=uMind.z;vec4 E=lids(e,o,3.);like=max(like,max(E.x*(.3+.3*run),E.y*.1*(.4+wave)));tone=mix(tone,.55,min(1.,E.x));
 if(E.z>0.){/* a tall slit, like the black sun's, until it is wide awake */float r=length((e-vec2(0.,.12))*vec2(mix(3.4,1.,smoothstep(.25,1.,o)),1.)),an=atan(e.y-.12,e.x),fib=.5+.5*cos(an*36.+6.*vn(vec2(an*5.,r*6.-t*.4)));float ring=pow(.5+.5*cos(r*60.-t*2.4),3.);like=smoothstep(.2,.24,r)*(.12+.8*fib*ring*smoothstep(.62,.3,r)+.3*smoothstep(.55,.95,r));tone=.4+.6*smoothstep(.6,.22,r);c+=vec3(.5,.42,.6)*exp(-abs(r-.22)*60.)*o;}
 // The small ones. They are shut where you look; behind your back a few lift their lids a little.
 for(int i=0;i<2;i++){float S=i==0?5.2:11.;vec2 w=(q+vec2(uSkyLens.z*(i==0?.00012:.00006),0.))*S+float(i)*7.3,id=floor(w),r=h22(id+3.);if(r.x<.42)continue;vec2 f=fract(w)-.5-(r.yx-.5)*.3;float an=(r.y-.5)*1.1,keep=smoothstep(1.35,1.75,length((id+.5-float(i)*7.3)/S/vec2(.62,.42)));f=rot(an)*f/(.3+.1*r.x);if(abs(f.x)>1.15||abs(f.y)>1.1)continue;
  float lift=smoothstep(.55,.9,sin(t*(.13+.2*r.y)+r.x*40.))*(1.-look)*.55;vec4 s=lids(f,lift,r.x*9.);float k=i==0?1.1:.7;like=max(like,keep*k*(s.x+s.y*.1));tone=mix(tone,.45,min(1.,s.x)*keep);if(s.z>0.&&keep>.5){float z=length(f-vec2(.12*sin(t*.4+r.x*9.),.1));like=smoothstep(.13,.17,z)*smoothstep(.5,.3,z)*k*1.4;tone=.5;}}
 // Dots: each one appears where it is likely to, then somewhere else.
 float h=h21(cell+11.),beat=h21(cell*1.3+floor(t*(1.2+2.*h)+h*7.));c+=pale(tone)*step(beat,like)*(.16+.3*min(1.,like*1.4));
 // The look itself clears the dark a little: what it falls on is plain and still.
 return c*uMind.w+vec3(.012,.01,.022)*look*max(.3,uMind.w);}
vec3 unseenAir(vec2 p){return vec3(.008,.004,.024);}
/** Only the look gives light: whatever is real is lit from where you are looking, and keeps a cold violet edge from above so it is never lost. */
vec3 unseenLight(vec4 g0,vec3 al,vec4 g2,float gloss,vec2 p){
 if(g2.z<.06)return vec3(0);vec3 n=vec3(g0.xy,sqrt(max(0.,1.-dot(g0.xy,g0.xy)))),L=vec3(uMind.xy-p,48.-g0.z*.4);float d=length(L),k=1./(1.+pow(d/(uReach*1.1),2.));L/=d;
 float w=max(0.,(dot(n,L)+.15)/1.15),h=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),mix(10.,50.,gloss));vec3 up=normalize(vec3(.2,.9,.35));float r=pow(1.-n.z,1.4)*max(0.,dot(n,up));
 // Real things must be the plainest in the picture, so dark skin is lifted; the edge that faces up is hard and bright: here you can stand.
 vec3 skin=al/(al+.16);float a=max(0.,dot(n,up)),lip=smoothstep(.35,.7,n.y)*smoothstep(.95,.6,n.z);
 return (vec3(1.,.93,.82)*(skin*w*1.5+h*gloss*.6)*k+vec3(.4,.3,.95)*(r*.6+skin*a*.34)+vec3(.8,.76,1.)*lip*.3)*(.25+.75*g2.y);}
