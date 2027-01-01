#include "../common/noise.glsl"
// What lies between the level and whoever watches it: an eyelid that closes on him, the glass once it is broken, and then the room outside.
// uLid: his place and how far it is closed. uCrack: where, how far, for how long. uOut: seconds since he climbed out, under 0 not yet.
in vec2 uv;out vec4 o;uniform sampler2D uC,uRoom;uniform vec4 uView,uCrack;uniform vec3 uLid;uniform vec2 uGrid;uniform float uOut,uT;
void main(){
 vec2 cell=(floor(uv*uGrid)+.5)/uGrid,p=uView.xy+(cell*2.-1.)*uView.zw;
 if(uOut>=0.){o=vec4(texelFetch(uRoom,ivec2(uv*uGrid),0).rgb,1.);return;}
 vec2 s=uv;vec3 add=vec3(0);float keep=1.;
 if(uCrack.z>0.){ // straight splinters of glass round a hole. Each one is turned a little, so the picture in it no longer fits
  vec2 d=p-uCrack.xy;float r=length(d),a=atan(d.y,d.x)/6.2832+.5,n=13.,w=a*n+.55*(vn(vec2(r*.03,3.))-.5),i=floor(w),f=fract(w),reach=uCrack.z*330.*(.55+.6*h11(i+4.));float ring=floor(pow(r/26.,.72)+.35*h11(i+9.)),id=h21(vec2(mod(i,n),ring));
  if(r<reach){s+=(vec2(h11(id*91.),h11(id*57.))-.5)*.010*uCrack.z;float edge=min(f,1.-f)*r*6.2832/n,px=uView.w*2./uGrid.y,rr=abs(fract(pow(r/26.,.72)+.35*h11(i+9.))-.02)*26.;float l=step(edge,px*(.6+1.2*h11(i)*(1.-r/reach)))+step(rr,px*.8)*step(.45,id);add=vec3(.55,.8,1.)*min(l,1.)*(.25+1.1*exp(-r*.012))*(1.-r/reach);}
  float hole=27.*smoothstep(.5,1.,uCrack.z)*(.72+.5*h11(i+2.)*abs(f*2.-1.));
  if(r<hole){vec2 k=d/27.;float fl=.5+.5*fbm(k*1.6+vec2(0.,uT*.1));add=mix(vec3(.02,.03,.05),vec3(.75,.92,1.)*1.5,smoothstep(1.,.1,length(k-vec2(.1,.15)))*fl);keep=0.;if(hole-r<1.4)add=vec3(1.2,1.5,1.7);}
  else add+=vec3(.35,.5,.62)*exp(-(r-hole)*.045)*smoothstep(.5,1.,uCrack.z)*.55;
 }
 vec3 c=texture(uC,s).rgb*keep+add;
 if(uLid.z>0.){ // two lids, heavy, with a wet edge. Nearly shut they leave only him
  vec2 d=p-uLid.xy;float k=1.-uLid.z,wide=mix(18.,430.,k*k),x=clamp(1.-pow(abs(d.x)/wide,2.),0.,1.),wob=1.2*sin(p.x*.11)+.8*sin(p.x*.27+2.),up=(mix(22.,300.,k*k)*x+wob*x)*smoothstep(0.,.1,k),dn=(mix(23.,240.,k*k)*x-wob*x)*smoothstep(0.,.1,k),in0=min(up-d.y,d.y+dn);
  if(in0<0.){float far=-in0,fold=.5+.5*sin(far*.42-2.*x+vn(p*.05)*3.);vec3 skin=vec3(.030,.011,.013)*(.35+fold)*exp(-far*.03);float wet=smoothstep(3.2,.8,far);c=skin+vec3(.20,.045,.04)*wet*(.5+.5*vn(p*.4));
   // lashes, where the upper lid looks down on him
   float la=abs(fract(p.x*.085+d.y*.012)-.5);if(d.y>0.&&far<13.&&la<.055*(1.-far/13.))c=vec3(.002);}
  else c*=mix(1.,smoothstep(0.,9.,in0),.75);
 }
 o=vec4(c,1.);
}
