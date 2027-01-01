#include "../common/noise.glsl"
#include "../common/tender.glsl"
// Black flesh with something burning under it, bone, iron, one eye. Rose with a white core is only what can hurt right now. uForm: 0 it is only a pattern in the waves, 1 a body. uGhost: where it was a moment ago.
in vec3 vO,vN,vW;in float vA,vD;flat in int vM;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform vec3 uBack,uRose,uAt,uLook;uniform vec2 uHero;uniform vec4 uHole;uniform vec3 uFrom;uniform float uT,uForm,uHot,uGhost,uFlash,uGape,uWild,uShut,uBlack,uPale,uRaw,uBold;/* 0..1: how far it gives up fine grain for a few big clear planes */
/* What lies under the floor is only seen through the slit it comes out of: where the look goes through the floor. 0 hidden, and darker the deeper. */
float below(){if(uHole.w<=0.||vW.y>=0.)return 1.;vec3 f=mix(vW,uFrom,-vW.y/(uFrom.y-vW.y));vec2 q=(f.xz-uHole.xy)/uHole.zw;return abs(q.y)<1.&&abs(q.x)<1.-q.y*q.y?exp(vW.y*.022):0.;}
void main(){float deep=below();if(deep<=0.)discard;
vec3 n=normalize(vN),v=uBack,crim=vec3(.60,.012,.022);float m=float(vM),ao=vA;o1=vec4(m/8.,uHot>.5&&m==2.||m==6.?1.:0.,uHot>.5&&m==2.?1.:0.,0.);
 vec3 K=normalize(vec3(-.5,.8,-.1)),R=normalize(vec3(.35,.35,-.9));float key=max(0.,dot(n,K)),rim=pow(1.-max(0.,dot(n,v)),2.2),bk=max(0.,dot(n,R)),sp=pow(max(0.,dot(reflect(-K,n),v)),14.);
 if(uGhost>0.){/* only its edges, and never the far side of it */rim*=step(0.,dot(n,v));o=vec4(mix(crim*(.02+.5*rim*rim),vec3(.50,.46,.55)*(.05+.9*rim*rim+.25*key*step(0.,dot(n,v))*step(1.5,m)*step(m,2.5)),uPale)*uGhost,0.);return;}
 // Where the waves don't add up to enough there is no body, only their lines, as on the skin it stands on.
 vec3 z=vW-uAt;float wv=.5+.25*sin(length(z.xz-vec2(35.,-20.))*.38-uT*7.)+.25*sin(length(z.xz+vec2(35.,20.))*.34+uT*5.5)+.12*sin(vW.y*.6+uT*3.),have=uForm*1.35-.2;
 if(wv>have){float q=(wv-have)*7.,l=abs(fract(q)-.5)*2.,w=max(.16,fwidth(q)*1.3),line=smoothstep(1.-w,1.,l)*smoothstep(4.5,.5,q);if(line<.12||uForm<.03)discard;o=vec4((vec3(.62,.66,.90)*(.25+.5*key)+crim*(.5*rim+.9*step(q,.5)))*line,vD);return;}
 float gr=mix(vn3(vO*.35)*.6+vn3(vO*.9)*.4,vn3(vO*.16),uBold),edge=smoothstep(.80,1.,ao);vec3 c;
 if(uHot>.5&&m==2.){c=mix(uRose*1.5,vec3(1.7,1.45,1.5),pow(max(0.,dot(n,v)),3.));}
 else if(m==1.){
  c=vec3(.004,.002,.004)+vec3(.034,.026,.038)*floor(pow(key,2.2)*5.+gr*1.2-.5)/5.+vec3(.8,.55,.65)*sp*.2*gr;c=mix(c,vec3(.002,.0015,.003)+vec3(.125,.098,.142)*pow(floor(clamp(max(0.,dot(n,normalize(vec3(-.80,.42,-.30))))*1.12+(gr-.5)*.12,0.,1.)*4.+.2)/4.,2.4),uBold);c=max(c,vec3(.003))+crim*rim*(.10+bk)*.6+vec3(.55,.45,.55)*edge*key*key*.05;c*=.12+.88*ao;
  // Veins of fire: thin lines where a slow noise crosses its middle.
  float w=abs(vn3(vO*.085+.6*vn3(vO*.03))-.5),cr=1.-smoothstep(.02*uBold,.035+.03*uWild+.022*uBold,w),lit=cr*smoothstep(.50-.35*uWild,.68-.35*uWild,vn3(vO*.045+3.)-.03*uBold),pu=.55+.45*sin(uT*2.6-length(vO)*.06);c=c*mix(.55,.8,uBold)*(1.-.7*cr)+vec3(.085,.095,.115)*pow(rim,1.6)*(.25+bk)+crim*lit*pu*mix(.9*(.4+.6*ao),1.15,uBold);c*=mix(1.,.45+.55*smoothstep(.010,.055,max(c.r,c.b)),uBold);o1.g=step(.35,lit)*step(.3,uBold);}
 else if(m==2.){float l=clamp(key*.85+.16*dot(n,v)+.10*edge,0.,1.);l=floor(l*6.+gr*1.1-.3)/6.;l=mix(l,floor(clamp(key*.95+.12*dot(n,v),0.,1.)*3.6+.3+gr*.4)/3.6,uBold);c=mix(vec3(.030,.008,.020),vec3(.60,.53,.53),clamp(l*l*1.05,0.,1.));c*=mix(.42,1.,smoothstep(-.1,.7,dot(n,normalize(vec3(-.4,.6,.3)))));c+=crim*(rim*(.2+bk)*.45+max(0.,-n.y)*.10);c*=.22+.78*ao;}
 else if(m==5.){c=vec3(.007,.004,.007)+vec3(.036,.022,.031)*floor(key*4.+gr)+crim*rim*.22+vec3(.6,.5,.6)*edge*key*.16;c*=.3+.7*ao;}
 else if(m==4.){float f=vn3(vO*.09+vec3(0,uT*2.,0));c=mix(crim*.9,vec3(1.,.34,.36)*1.2,smoothstep(.45,.75,f))*(.55+1.1*uGape);}
 else{vec3 w=normalize(vO-vec3(0,17.,33.));vec2 r=vec2(w.x,dot(w,vec3(0,.6,-.8)))-uLook.xy;float y=length(r),sl=abs(r.x)/(.05+.15*sqrt(max(0.,1.-r.y*r.y*1.3))),fb=vn(vec2(atan(r.y,r.x)*9.,y*5.-uT*1.4));c=crim*(.25+1.5*fb*fb)*smoothstep(1.02,.55,y);c+=vec3(1.,.30,.16)*.8*smoothstep(1.9,1.,sl)*smoothstep(.9,.5,abs(r.y));c=mix(c,vec3(1.,.90,.80)*1.9,smoothstep(1.05,.7,sl)*smoothstep(.86,.7,abs(r.y)));}
 // Where it can be hurt: raw cords along its back, over the sack and up to between its shoulders; in the last form what hangs in its ribs. Wine dark, never lit from inside, and gone as soon as nothing reaches it.
 if(uRaw>.02&&(m==1.||m==4.)){vec3 p=vO;float ribs=step(1.5,uRaw),k=uRaw-2.*ribs,back=smoothstep(14.,-24.,p.z),w=(11.+15.*back)*(.55+.5*k),e=abs(p.x)/w+.45*(vn3(p*.11+7.)-.5),on=smoothstep(1.,.8,e)*smoothstep(6.,13.,p.y)*smoothstep(22.,8.,p.z);if(m==4.)on=max(on,ribs);on*=smoothstep(0.,.3,k);
  if(on>.01){vec4 h=cords(p*mix(.10,.070,uBold),uT);vec3 N=normalize(n+1.5*h.xyz);float L=.16+.95*max(0.,dot(N,K))+.25*max(0.,dot(N,v)),wet=pow(max(0.,dot(reflect(-K,N),v)),22.);vec3 f=flesh(mix(h.w,smoothstep(.38,.85,h.w),uBold),.25+.6*gr)*vec3(.74,.30,.50)*L*(.35+.65*ao)+vec3(.34,.27,.27)*wet*h.w;c=mix(c,f,on);}}
 // Closed: the fire goes out of it and it is cold iron all over.
 if(uHot<.5){float g=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(.30,.33,.40)*(.03+.20*floor(key*key*5.+gr*.6)/5.+.45*sp+.35*rim*bk)*(.15+.85*ao)+g*.06,uShut);c=mix(c,vec3(.0012)+crim*pow(rim,2.5)*.5+(m==6.||m==4.?c:vec3(0)),uBlack);}
 if(m<3.&&uHot<.5&&uBlack<.5){vec3 him=vec3(uHero.x,24.,uHero.y)-vW;c+=vec3(.04,.5,.6)*max(0.,dot(n,normalize(him)))*exp(-dot(him,him)/3000.)*(m==2.?.3:.1);}
 if(m!=6.)c+=vec3(.55,.42,.46)*uFlash*(.006+.13*rim);if(uHole.w>0.)c+=uRose*.55*exp(-abs(vW.y)*.030)*exp(-max(0.,length((vW.xz-uHole.xy)*vec2(1.,.5))-uHole.z)*.05)*(.25+.75*clamp(.3-normalize(vN).y,0.,1.))*(.35+.65*smoothstep(0.,20.,uHole.z));/* the light far inside it comes up at it */o=vec4(max(c,vec3(0))*deep,vD);}
