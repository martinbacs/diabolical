#include "./field.glsl"
// Two worlds pass through each other. Grey: what he has walked on, torn loose and flung up past him. Red: hers, coming up from far below, still without any order; each point has a strand of its own, and when its time has come it snaps onto it.
uniform vec3 uFall;/* how far it has come, how much of it is seen, how hard it has just locked */out vec2 vS;out vec3 vC;
vec3 grey(vec2 p,vec2 hub,float k,vec4 h){vec2 z=p-hub;float a=k*k*(1.1+1.4*h.x),c=cos(a),s=sin(a);z=mat2(c,s,-s,c)*z*(1.+.55*k*h.y);return vec3(hub.x+z.x,k*k*(230.+240.*h.z)+14.*sin(k*9.+h.w*6.)*k,hub.y+z.y);}
vec3 red(vec2 p,vec2 hub,float k,vec4 h){float far=1.-k;far*=far;vec2 z=p-hub;float a=-far*(1.5+1.5*h.x),c=cos(a),s=sin(a);z=mat2(c,s,-s,c)*z*(1.+far*(h.y*1.6-.35));return vec3(hub.x+z.x,-far*(300.+420.*h.z)+26.*sin(k*3.14159)*k*k*h.w+1.5,hub.y+z.y);}
void main(){float id=float(gl_InstanceID);vec4 h=vec4(h11(id*.731+1.),h11(id*1.317+7.),h11(id*2.113+3.),h11(id*.377+11.));bool old=gl_InstanceID%4==0;
 float R=540.*sqrt(h11(id*.913+19.)),w=h11(id*1.731+23.)*6.2831853;vec2 hub=uWeb.xy,p=uHero.xy+vec2(cos(w),sin(w)*.82)*R,to=vec2(0.),way;float d=length(p-hub),k,k0;vec3 a,b;float off=0.;
 if(old){float t=uFall.x*1.9-d/620.-.32*h.w;k=clamp(t,0.,1.);k0=clamp(t-.045,0.,1.);a=grey(p,hub,k,h);b=grey(p,hub,k0,h);}
 else{off=strand(p-hub,1.,to,way);p+=to;float t=uFall.x*1.55-.10-.40*h.w-d/2600.;k=clamp(t,0.,1.);k0=clamp(t-.045,0.,1.);a=red(p,hub,k,h);b=red(p,hub,k0,h);}
 vec4 P=uPV*vec4(a,1.),Q=uPV*vec4(b,1.);vec2 v=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.,g=(P.xy/max(P.w,1.)-Q.xy/max(Q.w,1.))*uRes*.5;float L=min(length(g),46.);g=L>.01?normalize(g):vec2(1.,0.);
 vec4 X=uPV*vec4(a.x+mix(.95,1.7,h.z*h.z),a.yz,1.);float px=clamp(length((X.xy/X.w-P.xy/P.w)*uRes)*.5,1.1,6.);vec2 o=g*(v.x*(px+L*.5)-L*.5)+vec2(-g.y,g.x)*v.y*px;gl_Position=P;gl_Position.xy+=o/uRes*2.*P.w;
 float near=smoothstep(30.,130.,P.w)*smoothstep(540.,400.,R),l=near*uFall.y/(1.+L*.045);
 if(old)l*=.75*smoothstep(0.,.06,k)*(1.-smoothstep(.62,1.,k));else l*=smoothstep(.02,.35,k)*mix(.55,1.1,k)*(off>60.?0.:1.)*(1.+1.3*uFall.z);
 if(P.w<20.||l<.004)gl_Position=vec4(2.,2.,2.,1.);float turn=smoothstep(.15,.7,k+.3*h.x);
 vC=(old?mix(vec3(.62,.66,.78),vec3(.85,.16,.13),turn*.8):mix(vec3(.50,.016,.022),vec3(.95,.075,.055),k)*(.55+.6*h.x)+vec3(.8,.42,.30)*(step(.93,h.y)*.6*k+uFall.z*.35))*l*(1.-.30*smoothstep(0.,40.,-a.y))*uCalm;vS=v;}
