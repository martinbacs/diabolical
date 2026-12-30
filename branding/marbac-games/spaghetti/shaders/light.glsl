#include "../../../../engine/shaders/common/noise.glsl"
vec2 local(vec2 p,vec4 m){p=(p-m.xy)/m.z;float c=cos(m.w),s=sin(m.w);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
bool take(sampler2D A,sampler2D B,sampler2D C,vec4 b,vec2 l,out vec4 n,out vec4 m,out vec4 x){
 vec2 k=(l-b.xy)/b.zw*.5+.5;n=textureLod(A,k,0.);m=textureLod(B,k,0.);x=textureLod(C,k,0.);bool on=n.a>.5&&all(greaterThan(k,vec2(.002)))&&all(lessThan(k,vec2(.998)));m/=max(n.a,.01);x/=max(n.a,.01);n/=max(n.a,.01);return on;}
vec3 normal(vec4 g,float ang){float c=cos(ang),s=sin(ang);vec2 a=vec2(c*g.x-s*g.y,s*g.x+c*g.y);return normalize(vec3(a,sqrt(max(.02,1.-dot(a,a)))));}
// Food, skin and cloth by candlelight. The sculptures carry which material each point is.
vec3 warm(vec4 g,vec4 m,vec4 x,float ang,float back){
 vec3 n=normal(g,ang),al=m.rgb*m.rgb,L=normalize(vec3(-.5,.62,.6)),h=normalize(L+vec3(0,0,1));float id=floor(x.x*16.+1.5),ao=x.y,k=max(0.,dot(n,L)),gl=m.a;bool skin=id==4.||id==5.||id==15.;
 vec3 c=al*(vec3(1.,.86,.66)*(skin?smoothstep(-.3,1.,dot(n,L)):k)*1.55+vec3(.17,.12,.13))*(.3+.7*ao);if(skin)c+=al*al*vec3(1.,.2,.1)*.55*(1.-n.z);
 float s=max(0.,dot(n,h));c+=vec3(1.,.9,.75)*(pow(s,90.)*.75+pow(s,22.)*.16)*gl*gl*ao;c+=vec3(1.,.45,.15)*pow(max(0.,dot(n,normalize(vec3(.92,.1,-.12)))),2.)*back*(.25+al*2.);
 if(id==1.)c=mix(vec3(.12,.08,.06),vec3(1.,.93,.82),smoothstep(-.3,.9,n.y+n.x*.4))*1.1;return c;}
