#include "../common/noise.glsl"
// What the giant sees: three eyes, each a torn opening in wet dark flesh with its own view of him. A burst eye bleeds shut and never sees again.
in vec2 uv;out vec4 o;uniform sampler2D uC;uniform vec4 uView,uSight[3];/* for each eye: how far open, how far burst, how hard it stares, how large */uniform float uT,uGrid;uniform vec2 uRes,uHim;/* where he is, 0..1 */
vec3 eye(vec2 p,vec2 at,float turn,float size,vec4 e,float n,inout float cover){
 vec2 q=p-at;float c=cos(turn),s=sin(turn);q=mat2(c,-s,s,c)*q/size;float x=q.x/1.18,w=1.-x*x;if(w<=0.)return vec3(0);
 float rag=.045*(vn(vec2(q.x*9.,n*7.))-.5)+.02*(vn(vec2(q.x*31.,n*3.))-.5),lid=.66*pow(w,.62)*e.x+rag;/* its lids are rows of teeth */float th=q.x*6.5+n*3.+(q.y>0.?.37:0.)+.5*vn(vec2(q.x*4.+n*5.,q.y>0.?3.:8.)),id=floor(th)+n*9.+(q.y>0.?40.:0.),u=abs(fract(th)-.5)*2.,len=.04+.3*pow(h11(id),1.7),tooth=len*pow(max(0.,1.-u*(1.05+.3*h11(id+5.))),.75)*smoothstep(.0,.6,e.x)*pow(w,.35)*(1.-.6*e.y);bool bone=abs(q.y)>lid-tooth&&abs(q.y)<lid;
 float y=abs(q.y)/max(lid,.001);if(lid<=.01||y>1.)return vec3(0);cover=1.;
 if(bone){float t=(lid-abs(q.y))/max(tooth,.001),g=vn(vec2(th*5.,q.y*30.));return (vec3(.055,.03,.026)*(.35+g)+vec3(.75,.16,.05)*pow(t,3.)*.5+vec3(.4,.05,.02)*pow(1.-u,2.)*.12)*(1.-.85*e.y);}
 // each eye stands somewhere else on the head, so none of them sees quite the same
 float r=length(q);vec2 g=mat2(c,s,-s,c)*q;/* upright again */vec2 f=uHim+vec2((n-1.)*.02,0.)+g*size*vec2(uRes.y/uRes.x,1.)*(.46-.1*e.z)*(1.+.22*r*r);f=clamp(f,.002,.998);
 vec3 a=texture(uC,f).rgb,l=texture(uC,f+vec2(.0035,0)).rgb,k=vec3(l.r,a.g,a.b);float lu=pow(dot(max(k,0.),vec3(.35,.5,.15)),.72),cool=smoothstep(.004,.05,k.b-k.r*.92);
 vec3 heat=mix(vec3(.028,.0,.003),vec3(.5,.03,.012),smoothstep(.02,.26,lu));heat=mix(heat,vec3(1.35,.42,.08),smoothstep(.2,.85,lu));vec3 v=mix(heat,vec3(.16,.95,1.15)*min(lu,.95)*1.5,cool);
 // veins creep in from the lids, and the rim is wet
 vec2 z=q*5.+vec2(n*9.,0.);float ve=pow(1.-abs(vn(z+vn(z*2.)*1.2)*2.-1.),14.)*smoothstep(.35,1.,y*.7+x*x*.6);v=mix(v,vec3(.16,.002,.004),clamp(ve,0.,.85));v*=1.-.75*smoothstep(.55,1.,max(y,x*x));
 v+=vec3(.5,.05,.02)*smoothstep(.8,1.,y)*.35*(1.-e.y);
 // burst: a star of cracks from where the shot came in, then blood from above
 if(e.y>0.){vec2 h=q-vec2(.02,-.03);float an=atan(h.y,h.x),R=length(h),j=vn(vec2(an*2.2+n*5.,3.))*.9+.35;float star=smoothstep(.011,.0,abs(vn(vec2(an*2.3+1.6*vn(h*7.+n),n+R*1.5))-.5)*(R+.05))*step(R,e.y*5.*j),hole=step(R,.09+e.y*1.4*j*j);
  float run=.62-e.y*2.3+.4*vn(vec2(q.x*8.+n*3.,1.))+.18*vn(vec2(q.x*23.,n));float blood=step(run,q.y+.12*vn(q*7.));v=mix(v,vec3(1.5,.5,.2)*(1.-smoothstep(.0,.35,e.y)),star);vec3 gore=vec3(.075,.002,.004)*(.4+1.2*vn(q*vec2(16.,4.)+vec2(0,uT*.6)));v=mix(v,gore*max(0.,1.-e.y*.95),max(blood,hole));}
 return max(v,0.);}
void main(){
 vec2 g=vec2(uGrid*uRes.x/uRes.y,uGrid),c=(floor(uv*g)+.5)/g,p=(c*2.-1.)*vec2(uRes.x/uRes.y,1.);float cover=0.;
 float pull=max(uSight[2].z-.6,0.)*2.5;vec3 v=eye(p,vec2(0.,.02),1.5708,.8*uSight[2].w,uSight[2],1.,cover);if(cover<.5)v=eye(p,vec2(-1.06-.3*pull,-.16),-.34,.74*uSight[0].w,uSight[0],0.,cover);if(cover<.5)v=eye(p,vec2(1.06+.3*pull,-.16),.34,.74*uSight[1].w,uSight[1],2.,cover);
 if(cover<.5){vec2 q=p*3.;float m=fbm(q+vec2(0,uT*.05)),f=pow(1.-abs(vn(q*2.3+m*3.)*2.-1.),6.);float live=max(uSight[0].x*(1.-uSight[0].y),max(uSight[1].x*(1.-uSight[1].y),uSight[2].x*(1.-uSight[2].y)));v=vec3(.006,.0008,.0016)*(.2+1.6*m*m)+vec3(.02,.0015,.002)*f*m*live;}
 o=vec4(v,1);
}
