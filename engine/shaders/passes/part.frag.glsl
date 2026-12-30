#include "../common/noise.glsl"
// Small characters are assembled from tapered limbs on the sprite grid. C: material, seed, rings, glow
in vec2 P;flat in vec4 A,B,C;uniform vec2 uRes;uniform float uGrid;uniform vec3 uMat[8];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),d=(floor(gl_FragCoord.xy/uRes*g)+.5)/g*uRes-gl_FragCoord.xy,p=P+dFdx(P)*d.x+dFdy(P)*d.y;
 vec2 ba=B.xy-A.xy,pa=p-A.xy;float L=dot(ba,ba),h=L>1e-4?clamp(dot(pa,ba)/L,0.,1.):0.,r=mix(A.w,B.w,h);if(C.z>0.)r*=1.-.22*abs(sin(h*C.z*PI));vec2 c=pa-ba*h;float q=length(c)/max(r,.01);if(q>1.)discard;
 vec3 n=vec3(c/max(r,.01),sqrt(1.-q*q));float z=mix(A.z,B.z,h)+n.z*r;int m=int(C.x);gl_FragDepth=clamp(.5-z/1200.,0.,1.);
 float f=vn(vec2(h*sqrt(L)*1.3+C.y*31.,atan(c.y,c.x)*2.));o0=vec4(n.xy*.95,z,1);if(m==4){o0.xy*=.45;f=.35+.5*step(.0,c.y)+.2*f;}o1=vec4(sqrt(uMat[m]*(.65+.7*f)),m==4?.05:m==1?.35:.8); // 4 is cloth: flat and matt, with one fold
o2=vec4(C.w,.45+.55*n.z,float(m)/8.,C.y);
}
