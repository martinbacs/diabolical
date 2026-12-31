// A black hole in front of the place: a dark that nothing leaves, a hard ring of light that went round it, a disk that turns, and everything behind it drawn into a bow.
// Works on the light itself, before glow and pixels, like bend.glsl. He himself is never bent, so he can always be steered.
in vec2 uv;out vec4 o;uniform sampler2D uC,uH0;uniform vec4 uView;uniform vec3 uA,uB;uniform float uT,uGrid;uniform vec2 uRes;
vec2 lens(vec2 p,vec3 h){if(h.z<=0.)return vec2(0);vec2 e=p-h.xy;float q=max(length(e),1.),E=h.z*2.1;return e*E*E/(q*q)*smoothstep(h.z*7.,h.z*2.2,q);}
vec4 glow(vec2 p,vec3 h){
 if(h.z<=0.)return vec4(0,0,0,1);vec2 e=p-h.xy;float s=length(e)/h.z;if(s>6.)return vec4(0,0,0,1);
 float a=atan(e.y,e.x),ring=exp(-abs(s-1.16)*22.),flat1=(e.y+e.x*.18)/(h.z*.1*(.7+s*.35)),disk=exp(-flat1*flat1)*smoothstep(3.6,1.3,s)*smoothstep(1.,1.25,s),swirl=.6+.4*sin(a*3.+18./max(s,.6)-uT*2.2)*sin(a*7.-uT*1.3+s*4.),b1=(s-1.42)*7.5,back=exp(-b1*b1)*(.35+.65*smoothstep(-.6,.9,sin(a)));
 return vec4((vec3(.95,.93,1.)*ring*1.1+vec3(.55,.42,1.)*(disk*1.3+back*.8)*swirl)*smoothstep(.96,1.04,s),smoothstep(.97,1.05,s));}
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),p=uView.xy+((floor(uv*g)+.5)/g*2.-1.)*uView.zw;float him=step(.5,texture(uH0,uv).a);
 vec2 k=(lens(p,uA)+lens(p,uB))/uView.zw*.5*(1.-him);vec2 q=clamp(uv-k,vec2(.001),vec2(.999));
 vec4 c=texture(uC,q);c.r=texture(uC,clamp(uv-k*.97,vec2(.001),vec2(.999))).r;c.b=texture(uC,clamp(uv-k*1.03,vec2(.001),vec2(.999))).b;
 vec4 A=glow(p,uA),B=glow(p,uB);c.rgb*=mix(A.w*B.w,1.,him);c.rgb+=(A.rgb+B.rgb)*(1.-him);o=c;}
