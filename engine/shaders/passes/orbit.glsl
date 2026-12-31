// Moves the camera inside a flat scene. Every carving knows how deep each of its points lies, so the picture can be seen again from a little to the side.
// Runs once for each layer (room, creature, hero) before anything is lit: what stood behind something is really there, and the light falls on the new view.
in vec2 uv;uniform sampler2D uA,uB,uC;uniform vec4 uFrom,uView,uOrbit;/* uOrbit: sideways, up, how far away the camera stands, roll */uniform vec3 uPivot,uDeep;/* nearest, farthest, thickness */uniform vec2 uRes;uniform float uGrid,uInner,uRelief2;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec2 src(vec2 p,float q){return (p-uOrbit.xy*q-uFrom.xy)/uFrom.zw*.5+.5;}
bool out1(vec2 u){return any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)));}
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),c=(floor(uv*g)+.5)/g,p=uView.xy+(c*2.-1.)*uView.zw-uPivot.xy,d=(uv-c)*2.*uView.zw*uInner;float cr=cos(uOrbit.w),sr=sin(uOrbit.w);mat2 M=mat2(cr,-sr,sr,cr);p=M*p+uPivot.xy;d=M*d;
 o0=vec4(0,0,-900,0);o1=o2=vec4(0);float D=uOrbit.z,qa=uDeep.x/(D-uDeep.x),qb=uDeep.y/(D-uDeep.y),last=qa;
 for(int i=0;i<=72;i++){float q=mix(qa,qb,float(i)/72.),z=D*q/(1.+q);vec2 u=src(p,q);if(out1(u)){last=q;continue;}vec4 a=textureLod(uA,u,0.);float h=a.z*uRelief2-uPivot.z;
  if(a.a>.9&&h>=z&&h-z<uDeep.z){for(int k=0;k<5;k++){float m=(q+last)*.5,zm=D*m/(1.+m);vec4 b=textureLod(uA,src(p,m),0.);if(b.a>.9&&b.z*uRelief2-uPivot.z>=zm)q=m;else last=m;}
   vec2 w=src(p,q),v=src(p+d,q);ivec2 s=ivec2(w*uRes),t=ivec2(v*uRes);vec4 b=texelFetch(uA,s,0),e=texelFetch(uA,t,0);if(e.a<.9||abs(e.z-b.z)>12.)e=b,t=s;if(e.a<.5)return;e.xy=e.xy*M;o0=vec4(e.xy/max(e.a,.5),b.z/max(b.a,.5),1);o1=texelFetch(uB,t,0);o2=texelFetch(uC,t,0);/* the sides of things were never carved, so they lie in shadow */float side=exp(-max(0.,b.z*uRelief2-uPivot.z-D*q/(1.+q)-3.)/22.);o1.rgb*=.25+.75*side;o2.y*=side;return;}
  last=q;}
}
