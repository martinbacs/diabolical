// The star he rides on, crushed: it bends the whole picture round itself. Everything near is drawn in and smeared along a ring,
// in the middle it is black, and the last light that goes round it is his. He himself is never bent.
in vec2 uv;out vec4 o;uniform sampler2D uC,uH0;uniform vec4 uView,uAt;uniform float uRing,uT,uGrid;
void main(){vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt.xy;float r=length(d),R=uAt.z,k=uAt.w;vec4 was=texture(uC,uv);if(r>R*9.||texture(uH0,uv).a>.5){o=was;return;}
 // Light passes a weight on a bent way: what is seen at r lies further in, and inside the ring on the other side.
 float fade=smoothstep(R*9.,R*3.,r),b=k*fade*R*R*2.6/max(r,R*.5);vec2 q=p-d/max(r,1e-3)*b;vec2 at=(q-uView.xy)/uView.zw*.5+.5;vec3 c=texture(uC,at).rgb;
 float px=uView.w*2./uGrid,a=atan(d.y,d.x);c*=mix(1.,smoothstep(R*.92,R*1.25,r),k);float w=abs(r-R*1.12)/px,turn=.55+.45*sin(a*2.-uT*9.);
 c+=vec3(.2,.95,1.1)*uRing*(smoothstep(1.3,.3,w)*(1.1+1.5*turn)+.22*exp(-max(0.,r-R)/(R*.5))*step(R,r)*turn);
 o=vec4(c,was.a);}
