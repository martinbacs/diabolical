#include "../common/noise.glsl"
#include "../common/blood.glsl"
#include "../common/tender.glsl"
// The giant's surface. The mesh gives the big shapes; the skin of the dead (assets/carvings/hide) is laid over it at three sizes, so there is always something to see, from his feet to the horizon.
in vec3 vO,vW,vN,vON;in float vAO,vTooth;flat in int vM;
uniform sampler2D uHA,uHB,uHC;uniform mat3 uCamera;uniform mat4 uModel;uniform vec3 uEye,uEyes[3];uniform vec4 uHeat;uniform vec2 uFog;uniform float uT,uFar,uUnit,uTile,uDim,uPale,uOwn,uGlow,uBloody,uKeen,uCastLight,uBoss,uHalf,uNeat;uniform vec4 uCast[4],uCastUp,uCut,uQuick[3];uniform vec3 uCold;uniform vec4 uVein,uVeinB;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
#ifdef GHOST
#include "psi.glsl"
#endif
struct Skin{vec2 n;float ao,g,f;vec3 c;};
Skin at(vec2 u){vec4 a=texture(uHA,u),b=texture(uHB,u),c=texture(uHC,u);return Skin(a.xy/max(a.a,.01),c.g,b.a,c.a,b.rgb*b.rgb);}
// Laid on from the side the surface faces most; the edges between sides are torn by noise.
vec3 lay(float size,float k,vec3 n,inout float ao,inout vec3 al,inout float gl,out float fl){vec3 w=abs(vON);w.x*=.9;vec3 q=vO/size;w+=.16*(vn3(q*5.)-.5);vec3 t,b;vec2 u;if(w.z>w.x&&w.z>w.y){u=q.xy;t=vec3(1,0,0);b=vec3(0,1,0);}else if(w.y>w.x){u=q.xz;t=vec3(1,0,0);b=vec3(0,0,1);}else{u=q.zy;t=vec3(0,0,1);b=vec3(0,1,0);}Skin s=at(u);ao*=mix(1.,s.ao,k);al=mix(al,al*(.12+4.6*s.c),k);gl=mix(gl,s.g,k*.6);fl=s.f;return n+(t*s.n.x+b*s.n.y)*k;}
void surface(){
 vec3 n=normalize(vN),on=vec3(0),V=vW-uEye;float w=-dot(V,uCamera[2]),px=w/uFar/max(uUnit,1e-4)*.6;int m=vM;if(vTooth>.5)m=4;else if(m==4)m=2;/* A tooth ends along a clean line, not along the edges of the triangles. */
 vec3 al=vec3(1);float ao=vAO*vAO,gl=.6,em=0.,fl=0.,f1,f2,f3;bool plain=m==5||m==7||m==8;// A gate in the throat is bare muscle, so that its shape reads at once.
 bool gate=uDim>1.;float kt=(m==4?.25:m==3?.4:1.)*(gate?.3:1.);
 // Each size fades in as its details become larger than a pixel.
 if(!plain){on=lay(uTile,kt*.95*smoothstep(uTile*.05,uTile*.012,px),on,ao,al,gl,f1);on=lay(uTile*6.3,kt*.85*smoothstep(uTile*.3,uTile*.08,px)*smoothstep(uTile*.0012,uTile*.007,px),on,ao,al,gl,f2);on=lay(uTile*31.,kt*.6*smoothstep(uTile*.012,uTile*.05,px),on,ao,al,gl,f3);fl=mix(f1,f2,smoothstep(uTile*.01,uTile*.05,px));}
 vec3 c;float r=vn3(vO/uTile*2.3+7.),r2=vn3(vO/uTile*vec3(9.,3.,9.));
 if(m==1||m==6){c=mix(vec3(.05,.045,.055),vec3(.25,.23,.24),r*r*1.1);c=mix(c,vec3(.05,.03,.04),smoothstep(.55,.8,r2)*.5);gl=max(gl,.45);if(m==6)c*=.5;}
 else if(gate&&m==2)c=mix(vec3(.17,.026,.065),vec3(.42,.12,.17),r2),gl=.95;
 else if(m==2){c=mix(vec3(.03,.016,.026),vec3(.14,.045,.05),r2);c=mix(c,vec3(.2,.13,.12),smoothstep(.6,.8,r)*.35);gl=.85;}
 else if(m==3){c=mix(vec3(.02,.02,.028),vec3(.09,.085,.1),r);gl=.95;}
 else if(m==4){float age=smoothstep(.55,1.,vTooth)*smoothstep(.25,.9,vAO);c=mix(vec3(.17,.1,.065),mix(vec3(.4,.31,.2),vec3(.72,.63,.47),r),age);gl=.8;}
 else if(m==5&&uBloody>.5){ // Its blood, open to the air: molten, a dark crust that drifts and cracks, and hottest where it meets the flesh.
  vec3 v=normalize(-V);float e=1.-clamp(dot(n,v),0.,1.),rip=vn(vO.xz*.035+vec2(uT*.45,-uT*.3)),hot=heat(vO.xz*.05,uT),crack=cracks(vO.xz*.045,uT);
  float skin=max(smoothstep(.88,.98,e+(rip-.5)*.1),smoothstep(.55,.3,vAO+(rip-.5)*.2));em=max(max(crack*(.3+.6*hot),skin*.6),.3*smoothstep(.45,1.,hot));fl=0.;c=mix(vec3(.006,.002,.003),vec3(.035,.006,.004),hot);al=vec3(1);ao=.3;gl=.05;}
 else if(m==5){float v=vn3(vO*.05+vec3(0,-uT*.7,uT*.2)),v2=vn3(vO*.14+vec3(uT*.3,-uT*1.6,0));em=.35+.65*smoothstep(.35,.75,v*.6+v2*.4);c=vec3(.1,.02,.01);ao=1.;}
 else if(m==8){float q=uTile<100.?pow(210./uTile,2.):1.,v=vn3(vO*.006*q+vec3(0,-uT*.35,0)),v2=vn3(vO*.019*q+vec3(uT*.2,-uT*.8,0));/* small bodies burn in small patches */em=(.25+.75*smoothstep(.3,.75,v*.55+v2*.45))*uHeat.w;c=vec3(.12,.03,.02);ao=1.;if(uPale<0.){/* burnt-out bone: black crust, and the fire only in its cracks */float k=1.-abs(2.*vn3(vO*vec3(.021,.014,.021)+vec3(0,-uT*.12,uT*.05))-1.),k2=1.-abs(2.*vn3(vO*.05+vec3(uT*.05,0,0))-1.);em=uHeat.w*(.1+1.15*pow(k,6.)+.45*pow(k2,8.));c=vec3(.02,.008,.008);ao=.5;}}
 else{ // An eye: a wet ball with a burning well in it, a slit across the opening of the lids. It looks where the camera looks, which is always him.
  float h=uHeat.x;vec3 u=normalize(vO);
  mat3 M=mat3(uModel);vec3 him=(uEye-uCamera[2]*uFar-uModel[3].xyz)*M,g=normalize(normalize(him)*vec3(.8,.8,1.)+vec3(0,0,.45)),v=normalize((uEye-vW)*M);
  g=normalize(g+.02*vec3(sin(uT*2.1+sin(uT*5.3)),cos(uT*1.7),0.));vec3 ax=vec3(1,0,0),ex=normalize(ax-g*dot(ax,g)),ey=cross(g,ex);
  // The iris lies deep under the wet surface, so it slides when we move.
  vec3 k=u-v*.34*max(0.,dot(u,g));vec2 q=vec2(dot(k,ex),dot(k,ey))+.22*vec2(dot(v,ex),dot(v,ey));float d=length(q),a=atan(q.y,q.x);gl=1.;ao=mix(vAO,1.,.35);
  if(h>=0.){float slit=abs(q.x)/(.035+.15*h*(.8+.2*sin(uT*1.3))*sqrt(max(0.,1.-q.y*q.y*2.6))),fib=vn(vec2(a*11.,d*3.-uT*.35))*.65+vn(vec2(a*27.,d*7.))*.45,iris=smoothstep(.86,.78,d)*smoothstep(.85,1.25,slit);
   float web=smoothstep(.1,.0,abs(vn(u.xy*7.+3.*vn(u.yx*4.))-.5));c=mix(vec3(.12,.035,.045),vec3(.3,.01,.015),web)*smoothstep(.75,.95,d)*(1.-.5*smoothstep(.9,1.2,d));
   em=iris*step(.02,h)*(.18+.8*h)*(.32+.75*fib)*mix(1.25,.5,smoothstep(.12,.8,d));em=max(em,h*.98*smoothstep(1.7,1.12,slit)*smoothstep(.95,1.1,slit)*smoothstep(.8,.5,d));}
  else{float w2=vn3(u*4.+uT*.1);c=vec3(.12,.02,.02)*w2;em=smoothstep(.62,.8,w2)*.55*max(0.,2.+h);n=normalize(n+.8*(vec3(w2,r,r2)-.5));}}
 if(m==4&&uBloody>.5&&!gate&&uKeen<=0.&&uOwn<=0.)c*=.2,gl*=.35;// Teeth that only hang there are old and brown: pale points are for what bites.
 if(uPale>0.){c=mix(c,vec3(.34,.35,.42)*(.55+.9*r2),uPale);al=mix(al,vec3(1.3*max(al.r,al.g)),uPale);em*=1.-uPale;}// Not real yet: ash all through, and nothing in it burns.
 // Small creatures keep clean, clear colours of their own: ivory, linen and near-black, with only a little of the giant's skin on them.
 if(uOwn>0.&&m!=8&&m!=5){vec3 w=m==4?mix(vec3(.27,.17,.13),vec3(.6,.5,.37),smoothstep(.25,.85,ao))*(.62+.5*smoothstep(.3,.62,r)):m==6?mix(vec3(.22,.17,.23),vec3(.66,.6,.6),smoothstep(.3,.9,ao)):m==1?vec3(.42,.31,.42):m==2?mix(vec3(.2,.08,.33),vec3(.5,.24,.62),r2):vec3(.022,.018,.026);/* On the giant: cold bone, wet dark flesh, and black between them. */if(uBloody>.5)w=m==4?mix(vec3(.09,.06,.05),vec3(.98,.76,.36),smoothstep(.3,.95,ao))*(.72+.4*smoothstep(.3,.62,r)):m==2?mix(vec3(.07,.008,.012),vec3(.24,.035,.035),r2):m==1?vec3(.34,.28,.2):vec3(.012,.008,.012);c=mix(c,w,uOwn);al=mix(al,vec3(1),uOwn*.75);on*=1.-.6*uOwn;gl=mix(gl,m==4?.75:m==6?.2:.95,uOwn);}
 // Where he can be hurt: raw flesh in knots, standing out of it. All round it the rest of him is colder and darker. Teeth, eyes and fire stay what they are.
 float raw=0.;if(uCold.x>0.){float grain=vn3(vO/uTile*5.);for(int i=0;i<3;i++)if(uQuick[i].w>0.)raw=max(raw,1.-smoothstep(.72,1.,length(vW-uQuick[i].xyz)/uQuick[i].w+.5*(grain-.5)));
  float cold=uCold.x*(1.-raw),g=dot(c,vec3(.3,.5,.2));if(m==7)cold=raw=0.;if(m==4)raw=0.;c=mix(c,g*vec3(.72,.86,1.15),cold*.85)*(1.-(.25+.45*uCold.z)*cold);al=mix(al,vec3(dot(al,vec3(.33))),cold*.7);
  if(m==8||m==5)em*=mix(1.,.3,cold);
  if(raw>0.){vec4 k=cords(vO/uCold.y,uT);float rim=smoothstep(0.,.35,raw)*smoothstep(1.,.5,raw);c=mix(c,1.05*flesh(k.w,r)*mix(vec3(1),vec3(.45,.66,.57),uCold.z)*(1.-.75*rim),raw);al=mix(al,uOwn>0.?vec3(.34,.23,.14):vec3(1),raw);/* the small ones stand in bright light of their own: without this it would look like skin */on=mix(on,vec3(0),raw);n=normalize(n+k.xyz*(uOwn>0.?1.3:3.2)*raw);ao=mix(ao,mix(.35,1.,k.w),raw);gl=mix(gl,uOwn>0.?.12:1.,raw);em*=1.-raw;fl*=1.-raw;}}
 // The fire in a vessel, seen through its skin: a thread of it always runs, and a lump shines through everything but the thickest cords.
 if(uVein.z>0.&&uVeinB.w>0.){float a=(vO.x-uVein.x)/uVein.z,b=(vO.x-uVein.y)/uVein.z,lump=exp(-a*a*1.3)+exp(-b*b*1.3),thin=smoothstep(.95,.2,vAO)*.6+.4*smoothstep(.35,.7,vn3(vec3(vO.x*.022-uT*2.6,vO.yz*.16)));float in_=uVeinB.w*max(1.15*lump*mix(.6,1.,thin),.42*thin*smoothstep(.5,.75,vn3(vec3(vO.x*.011-uT*3.2,vO.yz*.05))));em=max(em,min(in_,.96));c*=1.-.6*min(in_,1.);fl=0.;}
 // What is where he is and can hurt has a calm surface, pale nails and a hard pale edge. Nothing else has all three.
 if(uKeen>0.){float grey=dot(al,vec3(.33));al=mix(al,vec3(max(grey,.55)),.6*uKeen);on*=1.-.55*uKeen;if(m==4)c=mix(c,mix(vec3(.16,.085,.06),vec3(.7,.62,.48),smoothstep(.5,1.,vTooth)*smoothstep(.25,.95,ao)),uKeen);/* A tooth keeps its own light and shadow: brown at the root, bone at the point. */float q=1.-max((n*uCamera).z,0.),edge=uKeen*(m==4?.62*smoothstep(.62,.9,q)*smoothstep(.2,.6,ao):.8*smoothstep(.62,.86,q)*smoothstep(.1,.45,ao));if(uBloody>.5&&m==4)edge=max(edge,uKeen*smoothstep(.6,.95,vTooth)*smoothstep(.25,.6,q));/* the end that strikes is as hot as what he bleeds */edge*=1.-raw;if(edge>em)em=edge,fl=1.;}
 // The hand between the sky and the ground: what light comes past the fingers lies on the ground, and under each finger it is dark.
 else if(uCastLight>0.&&dot(n,uCastUp.xyz)>.25){float near=1e3,dark=0.;for(int i=0;i<4;i++){vec3 d=vW-uCast[i].xyz;float y=dot(d,uCastUp.xyz);float level=1.-smoothstep(12.,30.,abs(y));if(level<=0.)continue;d-=uCastUp.xyz*y;float l=length(vec2(dot(d,uCamera[0]),.4*dot(d,uCamera[2])));near=min(near,l+130.*(1.-level));dark=max(dark,level*uCast[i].w*smoothstep(uCastUp.w*1.25,uCastUp.w*.7,l+7.*(r2-.5)));}float day=uCastLight*smoothstep(190.,60.,near);al=mix(al,al*3.2+vec3(1.1,.92,.78),day);ao=mix(ao,1.,.5*day);al*=1.-.96*dark;ao*=1.-dark;gl*=1.-dark;}
 n=normalize(n+on*1.05);vec3 e=n*uCamera;if(uOwn>0.&&m!=8){float q=1.-max(e.z,0.);float edge=uOwn*.42*q*q*smoothstep(-.3,.7,e.y);/* On the giant they stand in pale light from above, which nothing else there has. */if(uBloody>.5){edge=uOwn*.4*pow(q,1.6)*smoothstep(-.45,.6,e.y);fl=edge>em?1.:0.;if(m!=5)c=min(c*1.25,vec3(1.));}em=max(em,edge*(1.-raw));if(uGlow>0.&&uBloody>.5){float rim=smoothstep(.3,.55,q),cr=cracks(vO.xy*.16+vO.z*.1,uT);em=mix(em,max(rim,max(.3,cr*.8)),min(uGlow*1.6,1.));fl=rim>.5?1.:0.;c*=1.-.9*min(uGlow*1.6,1.);gl*=1.-.8*min(uGlow,1.);}else if(uGlow>0.){em=max(em,uGlow*(.8+.2*q)*mix(.45,1.,smoothstep(.1,.6,ao)));c=mix(c,vec3(1.,.8,.55),.7*min(uGlow,1.));}}if(e.z<.03)e.z=.03;e=normalize(e);
 // Depth is squeezed the further away it is, so light still reaches the giant. Clouds swallow what is low.
 float z=(uFar-w)*uUnit;z=z<0.?-170.*log(1.-z/170.):min(z,95.);z-=1100.*smoothstep(uFog.x,uFog.y,vW.y+260.*(fbm(vW.xz*.0011+uT*.02)-.5));
 // It burns away from one point outwards: black first, then a thin edge of fire, then gone.
 if(uCut.w>0.){float q=uCut.w-length(vO-uCut.xyz)-46.*(vn3(vO*.021)-.5)-20.*(vn3(vO*.07)-.5),near=smoothstep(-70.,-6.,q),line=smoothstep(-9.,-1.,q);c*=1.-.97*near;gl*=1.-.8*near;em=mix(em*(1.-near),1.25,line);em=max(em,.5*near*pow(1.-abs(2.*vn3(vO*.05)-1.),7.));if(line>.3)fl=1.;}
 /* What comes out from under it is still white-hot. */else if(uCut.w<0.){float q=-uCut.w-length(vO-uCut.xyz);em=max(em,.8*smoothstep(90.,-10.,q)*(.4+.6*vn3(vO*.04)));}
 // The two halves of a skull that has split: raw and burning along the edge.
 if(uHalf!=0.){float q=vO.x*uHalf+9.*(vn3(vO.yzz*.05)-.5);float line=smoothstep(7.,0.,q);em=max(em,1.1*line);c*=1.-line;if(line>.3)fl=1.;}
 o0=vec4(e.xy,z,uNeat>.5&&uOwn>0.?3.:1.+max(clamp(uKeen,0.,1.),.01*uBoss));/* like a piece: over 1 it is keen; a trace over 1 only tells that it belongs to the boss */o1=vec4(sqrt(clamp(c*al*uDim,0.,1.)),gl);o2=vec4(em,clamp(ao,0.,1.),float(uPale>.5?4:uBloody>.5&&((uOwn>0.&&m!=8||uKeen>0.)&&em>0.||gate&&m==8||uVeinB.w>0.&&uVein.z>0.)?5:m)/8.,fl);}
void main(){
#ifdef GHOST
 float f=torn();if(f<=.1||uCopy.w>0.)ghost(f);else
#endif
 {if(uCut.w!=0.){float far=length(vO-uCut.xyz)+46.*(vn3(vO*.021)-.5)+20.*(vn3(vO*.07)-.5);if(uCut.w>0.?far<uCut.w:far>-uCut.w)discard;}if(uHalf!=0.&&vO.x*uHalf+9.*(vn3(vO.yzz*.05)-.5)<0.)discard;surface();}}
