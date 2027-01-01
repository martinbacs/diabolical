// The field as the rules of the eye leave it, one number per cell, made smooth: a curve of the third degree through its neighbours, so that light bends in it without a corner anywhere.
in vec2 uv;out vec4 o;uniform sampler2D uMap;uniform vec2 uSize;
void main(){vec2 x=uv*uSize-.5,i=floor(x),f=x-i,f2=f*f,f3=f2*f;vec2 a=(1.-3.*f+3.*f2-f3)/6.,b=(4.-6.*f2+3.*f3)/6.,d=f3/6.,c=1.-a-b-d;vec2 s=a+b,t=c+d,p=(i-.5+b/s)/uSize,q=(i+1.5+d/t)/uSize;
 o=(texture(uMap,vec2(p.x,p.y))*s.x+texture(uMap,vec2(q.x,p.y))*t.x)*s.y+(texture(uMap,vec2(p.x,q.y))*s.x+texture(uMap,vec2(q.x,q.y))*t.x)*t.y;}
