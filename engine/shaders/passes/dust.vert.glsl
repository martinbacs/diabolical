#include "../common/noise.glsl"
// Embers, ash and spores. b0/b1 carry bursts from the game (b1.w: 1 cold ones, where the hero's own shots land, 2 the giant's blood); without them particles are computed from their number.
layout(location=0) in vec4 b0;layout(location=1) in vec4 b1;uniform vec4 uView;uniform float uT,uSize,uLines,uFrom;uniform int uMode;uniform vec3 uCols[4];uniform vec2 uCam;uniform vec3 uBlood;out vec4 vC;
void main(){float i=float(gl_VertexID);vec2 p;float s,a;vec3 c;
 if(uMode==0){vec4 h=vec4(h11(i+1.),h11(i*1.31+7.),h11(i*2.17+3.),h11(i*3.7+11.));vec2 W=uView.zw*2.+vec2(40,30);float dz=.35+h.z*1.2;bool ash=h.w<.45;p=h.xy*W+(ash?vec2(-3.,-4.):vec2(2.5,9.))*uT*dz;p+=vec2(sin(uT*.6*dz+i)+.6*sin(uT*1.7*dz+i*2.),cos(uT*.5*dz+i*2.))*vec2(8.,4.)*dz;p-=uCam*dz*.7;p=mod(p,W)-W*.5+uView.xy;s=mix(.5,1.5,h.w*h.w)*dz;a=ash?.25:max(0.,.45+.55*sin(uT*(2.+h.w*3.)+i));c=uCols[int(h.w*3.999)]*(ash?.35:1.3);}
 else{float t=uT-b1.x;p=b0.xy-vec2(uFrom,0)+b0.zw*(1.-exp(-t*2.6))/2.6-vec2(0,30.*t*t);s=b1.y*(1.-t/1.4);a=t>=0.&&t<1.4?1.:0.;c=b1.w>1.5?uBlood*(.12+1.9*step(.5,fract(b1.y*7.))):b1.w>.5?mix(vec3(.08,.6,.85),vec3(.55,.95,1.),fract(b1.y*7.))*1.1:uCols[int(b1.z)]*2.;}
 vC=vec4(c*a,a);gl_Position=vec4((p-uView.xy)/uView.zw,0,1);gl_PointSize=max(1.,s*uSize*uLines/(uView.w*2.)*2.);if(a<=0.){gl_Position=vec4(9,9,9,1);gl_PointSize=1.;}}
