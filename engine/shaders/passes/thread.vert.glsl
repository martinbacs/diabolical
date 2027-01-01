#include "./net.glsl"
// A thread from one knot to the next. It hangs a little, and light runs along it with the wave.
out vec2 vS;out vec3 vC;
void main(){int wide=int(ceil(uSize.x*uAt.z/uNet.x)),n=gl_InstanceID/3,w=gl_InstanceID%3;vec2 a=floor(uAt.xy*uAt.z/uNet.x)+vec2(n%wide,n/wide),i=mod(a,971.);float r=h21(i+float(w)*7.7+.5);vec2 b=a+(w==0?vec2(1.,0.):w==1?vec2(0.,1.):r<.5?vec2(1.,1.):vec2(-1.,1.));
 bool no=!there(a)||!there(b)||h21(i+float(w)*3.1+60.)>(w==2?.42:.80);vec2 A=knot(a),B=knot(b),way=B-A;float len=length(way);vec2 mid=(A+B)*.5+vec2(-way.y,way.x)*(r-.5)*.26;
 int k=gl_VertexID/2;float side=float(gl_VertexID%2)*2.-1.,x=float(k)/16.,y=1.-x;vec2 p=A*y*y+2.*mid*x*y+B*x*x;vec2 t=normalize(mix(mid-A,B-mid,x)+.001);float gone,g2;vec4 q=ride(p,gone),z=ride(p+t*2.,g2);
 // Plucked, it sings.
 float tone=sin(3.14159*x)*min(1.,q.w)*1.5*sin(uT*46.+r*40.);q.xz+=vec2(-t.y,t.x)*tone;z.xz+=vec2(-t.y,t.x)*tone;
 vec4 c=uPV*vec4(q.xyz,1.),d=uPV*vec4(z.xyz,1.);vec2 s=(d.xy/d.w-c.xy/c.w)*uRes;s=vec2(-s.y,s.x)/(length(s)+1e-4);float px=uRes.y/720.,thick=px*(.95+.95*min(1.,q.w));gl_Position=no?vec4(2.,2.,2.,1.):c;if(!no)gl_Position.xy+=s*side*(thick+.9)/uRes*2.*c.w;
 // Near a knot it is a little brighter, so that the eye finds the knot and not the thread.
 float end=1.-sin(3.14159*x),l=(uNet.z*.075*(.45+.55*end)+uNet.w*.42*q.w*q.w/(1.+.5*q.w*q.w))*dim(q.xz)*(1.-gone);vS=vec2(side*(thick+.9)/thick,0.);vC=mix(vec3(.34,.50,1.),vec3(.66,.80,1.),smoothstep(.25,1.1,q.w))*l;}
