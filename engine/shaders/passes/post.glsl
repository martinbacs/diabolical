#include "../common/noise.glsl"
in vec2 uv; out vec4 o; uniform sampler2D uC,uB,uP; uniform vec2 uRes; uniform float uWhite; uniform float uT,uGlow,uCA,uGrain,uVig,uDist,uDSpeed,uDNoise,uPOn,uCrt; uniform vec3 uTint;
void main(){
 vec2 u=uv,q=uv-.5; if(uDist>0.){ vec2 a=vec2(uRes.x/uRes.y,1.); vec2 f=vec2(fbm(uv*a*3.+vec2(uT*uDSpeed*.13,0)),fbm(uv*a*3.+vec2(4.,uT*uDSpeed*.11)))-.47;f=f*uDNoise*2.+vec2(sin(uv.y*9.+uT*uDSpeed*.9),cos(uv.x*8.-uT*uDSpeed*.7))*.12*(1.-uDNoise); float pulse=.6+.4*sin(uT*uDSpeed*.8); u+=f*.13*uDist*pulse; u+=q*dot(q,q)*uDist*.35*sin(uT*uDSpeed*.4+dot(q,q)*9.); }
 vec2 ca=q*(.35+dot(q,q)*3.)*uCA*.022; vec3 c; c.r=texture(uC,u-ca).r;c.g=texture(uC,u).g;c.b=texture(uC,u+ca).b;
 vec4 p=texture(uP,u); vec3 pc=pow(max(p.rgb,0.),vec3(1./2.2))*uPOn; c=c*(1.-p.a*uPOn)+min(pc,1.2)*(p.a>.0?1.:1.);
 vec3 b=vec3(texture(uB,u-ca*2.).r,texture(uB,u).g,texture(uB,u+ca*2.).b); b=1.-exp(-b*uGlow*.55); b=pow(b,vec3(.75)); c=1.-(1.-min(c,1.))*(1.-min(b,1.)*.9);
 float v=dot(q*vec2(1.05,.95),q*vec2(1.05,.95))*2.; c=mix(c,c*uTint,smoothstep(.2,1.1,v)*uVig);
 c+=(h21(gl_FragCoord.xy+fract(uT)*311.)-.5)*uGrain*.16; c+=(h21(gl_FragCoord.yx+7.)-.5)/255.;
 if(uCrt>0.){float l=.5+.5*cos(uv.y*uRes.y*2.0944);vec3 m=.75+.25*cos(gl_FragCoord.x*2.0944+vec3(0,2.09,4.19));c=mix(c,c*(.62+.5*l)*m*1.25,uCrt);}
 o=vec4(c,1);
 o.rgb=mix(o.rgb,vec3(.93,.985,1.),uWhite);
}
