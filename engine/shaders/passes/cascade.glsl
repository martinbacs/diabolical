// Radiance cascades. Near by, many spots look in few directions; farther out, few spots look in many. Each ring hands its light to the one inside it,
// so the whole hall is lit by everything that shines in it, for the same price however much that is.
// Every direction is a tile of its own, and in it lies every spot. uRing: which ring. uField: what shines and blocks, as coarse as the ring is.
in vec2 uv;out vec4 o;uniform sampler2D uField,uOuter;uniform vec2 uRes,uSize;uniform float uRing,uLast;
void main(){
 float n=exp2(uRing),D=n*2.;vec2 tile=uRes/D,cell=floor(gl_FragCoord.xy/tile),at=(gl_FragCoord.xy-cell*tile)/tile;float k=cell.x+cell.y*D,ang=(k+.5)/(D*D)*6.2831853,far=2.*(n*n-1.)/3.;
 vec2 dir=vec2(cos(ang),sin(ang)),p=at*uSize+dir*(far+n*.5);vec3 L=vec3(0);float T=1.;int steps=int(2.*n+.5);
 for(int i=0;i<32;i++){if(i>=steps)break;vec2 q=p/uSize;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<0.)break;vec4 f=textureLod(uField,q,0.);float a=exp(-f.a*n);L+=T*(f.a>1e-4?f.rgb/f.a*(1.-a):f.rgb*n);T*=a;p+=dir*n;}
 if(uLast<.5&&T>.004){vec3 s=vec3(0);vec2 t2=tile*.5;for(int i=0;i<4;i++){float j=k*4.+float(i),D2=D*2.,y=floor(j/D2);vec2 c=vec2(j-y*D2,y);s+=textureLod(uOuter,(c*t2+clamp(at*t2,vec2(.5),t2-.5))/uRes,0.).rgb;}L+=T*s*.25;}
 o=vec4(min(L,vec3(30.)),1.);}
