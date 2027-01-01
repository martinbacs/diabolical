#include "../common/noise.glsl"
#include "../common/living.glsl"
#include "../common/tender.glsl"
in vec2 L;uniform sampler2D uA,uB,uC;uniform vec4 uView,uBox,uPose;uniform vec2 uRes;uniform float uMirror,uT,uZ,uGrid,uInner,uWarp,uDisp,uFlail,uKeen,uChar,uHue;uniform vec2 uLip;uniform vec4 uQuick;
#include "../common/wounds.glsl"
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec2 wp(vec2 l){ // tissue never quite stops moving
 vec2 f=vec2(vn(l*1.3+vec2(0,uT*.35)),vn(l*1.3+vec2(7.,-uT*.3)))-.5,g=vec2(vn(l*4.+uT*.6),vn(l*4.-uT*.5))-.5;l+=(f*.22+g*.05)*uWarp;
 float d=max(0.,-l.y-1.1);l.x+=sin(l.y*3.-uT*1.3+l.x*.8)*.045*d*uFlail;return l;}
// The outline: how much of the sculpture is here, w steps of the picture's grid away.
float here(vec2 S){vec2 s=(wp(S)-uBox.xy)/uBox.zw*.5+.5;return any(lessThan(s,vec2(0)))||any(greaterThan(s,vec2(1)))?0.:step(.5,textureLod(uA,s,0.).a);}
void main(){
 vec2 cell=floor(gl_FragCoord.xy/uRes*vec2(uGrid*uRes.x/uRes.y,uGrid)),d=(cell+.5)/vec2(uGrid*uRes.x/uRes.y,uGrid)*uRes-gl_FragCoord.xy;
 vec2 S=L+dFdx(L)*d.x+dFdy(L)*d.y; if(uDisp>0.){vec2 j=h22(cell*.5+floor(uT*7.))-.5;float on=step(1.-uDisp*.4,h21(floor(cell/3.)+floor(uT*3.)*1.7));S+=j*on*uDisp*.7;}
 vec2 s=(wp(S)-uBox.xy)/uBox.zw*.5+.5,k=(wp(mix(S,L,uInner))-uBox.xy)/uBox.zw*.5+.5;
 vec2 gx=dFdx(L)*uRes.y/uGrid,gy=dFdy(L)*uRes.y/uGrid;
 vec4 a=textureLod(uA,s,0.);
 bool own=uLip.x!=uLip.y;float lip=own?smoothstep(uLip.x,uLip.y,S.y):1.;
 if(uKeen>.5&&lip>.15&&here(S)<.5&&here(S+gx)+here(S-gx)+here(S+gy)+here(S-gy)>.5){gl_FragDepth=clamp(.5-(uZ-9.)/1200.,0.,1.);o0=vec4(0,0,uZ-9.,1.+uKeen);o1=vec4(0);o2=vec4(0);return;}
 if(a.a<.5||any(lessThan(s,vec2(0)))||any(greaterThan(s,vec2(1)))||uTorn>0.&&torn1(uBox.xy+(s*2.-1.)*uBox.zw)>.93)discard;
 vec4 b=textureLod(uA,k,0.);if(b.a<.9)b=a,k=s; b/=b.a;
 vec2 n=b.xy*vec2(uMirror,1);float c=cos(uPose.z),q=sin(uPose.z);n=mat2(c,q,-q,c)*n;float z=a.z/a.a+uZ;
 gl_FragDepth=clamp(.5-z/1200.,0.,1.);vec2 l=uBox.xy+(k*2.-1.)*uBox.zw,t=texel(l,uPose.w),kt=(t-uBox.xy)/uBox.zw*.5+.5;if(textureLod(uA,kt,0.).a<.9)kt=k;o0=vec4(n,z,1);o1=textureLod(uB,kt,0.);o2=textureLod(uC,k,0.);if(uKeen<.5||own)living(t,o0,o1,o2);if(uTorn>0.)wounds(t,mat2(c,q,-q,c)*mat2(uMirror,0,0,1),o0,o1,o2);
 if(uChar>0.&&(uKeen<.5||own)){ // burnt: from the hollows outwards the bone is coal, and a low red heat is left in its cracks
  float g=lum(o1.rgb),low=vn(t*2.3+5.),c0=clamp(uChar*1.9-low*.9-o2.y*.25*(1.-uChar),0.,1.),r0=1.-abs(2.*vn(t*5.+2.*vn(t*3.))-1.),crack=pow(r0,16.)*c0*step(o2.x,.3);
  o1.rgb=mix(o1.rgb,vec3(.13,.1,.115)*(.35+1.5*g),c0*.94);o1.a=mix(o1.a,.75,c0);o2.x=max(o2.x,crack*.42*(.7+.3*sin(uT*1.3+low*9.)));
 }
 if(uChar<0.&&(uKeen<.5||own)){ // burnt clean: white bone, with soot in every hollow
  float g=lum(o1.rgb),soot=smoothstep(.75,.3,o2.y)*.8+pow(1.-abs(2.*vn(t*4.+2.*vn(t*3.+9.))-1.),14.)*.7;o1.rgb=mix(o1.rgb,mix(vec3(.8,.75,.68)*(.62+.45*g),vec3(.1,.07,.07),clamp(soot,0.,1.)),-uChar*(1.-step(.5,o2.x)));
 }
 if(uQuick.w>0.){ // where he can be hurt: knotted raw flesh that stands out of him
  float raw=1.-smoothstep(.7,1.,length((t-uQuick.xy)*vec2(1.18,1.))/uQuick.w+.45*(vn(t*7.)-.5));
  if(raw>0.){vec4 f=cords(vec3(t*uQuick.z,0.),uT);float rim=smoothstep(0.,.35,raw)*smoothstep(1.,.5,raw);vec2 bulge=(t-uQuick.xy)/uQuick.w*.55;o0.xy=mix(o0.xy,mat2(c,q,-q,c)*((bulge+f.xy*3.2)*vec2(uMirror,1)),raw);o0.z+=5.*raw*f.w;o1=mix(o1,vec4(sqrt(flesh(f.w,vn(t*9.))*(1.-.75*rim)),1.),raw);o2.x*=1.-raw;o2.y=mix(o2.y,mix(.35,1.,f.w),raw);o2.w*=1.-raw;}
 }
 if(uKeen>0.){ // calm, pale, and hot along its edge, most where the edge looks up
  float g=lum(o1.rgb*o1.rgb),up=smoothstep(-.6,.7,n.y),rim=1.-min(min(here(S+gx),here(S-gx)),min(here(S+gy),here(S-gy)));o0.w=1.+uKeen*(own?mix(.62,.85,lip):1.);
  if(own){vec3 al=o1.rgb*o1.rgb;float k=uKeen*lip;o1.rgb=mix(o1.rgb,sqrt(clamp(al*vec3(1.5,.4,.3)+vec3(.13,.008,.004)*o2.y,0.,1.)),k);/* the end that strikes glows, in patches, like iron out of the fire */up=k*(.45+.75*vn(S*5.+vec2(0.,uT*1.3)));}
  else{o0.xy*=1.-.3*uKeen;o1.rgb=mix(o1.rgb,sqrt(clamp(vec3(1.,.86,.68)*(.035+1.8*g*o2.y),0.,1.)),.75*uKeen);}
  if(o2.x<.3&&rim*uKeen>.5&&up>.4){o2.x=.3+.42*up;o2.w=1.;}
 }
 if(uHue>0.)o2.z=uHue/8.;
}
