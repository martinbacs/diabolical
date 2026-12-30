#include "../common/noise.glsl"
// Danger has one language: a white-hot core, a hot rim and a black outline. Nothing else in the game has all three.
in vec2 P;flat in vec4 a,b;out vec4 o;uniform vec4 uView;uniform vec2 uRes;uniform vec3 uFire;uniform float uT,uGrid;
void main(){
 float px=uView.w*2./uGrid;vec2 p=(floor(P/px)+.5)*px,c=a.yz;float r=a.w,s=b.w;int k=int(a.x+.5);vec3 hot=vec3(1.,.93,.72)*2.6,rim=uFire*1.9+vec3(.12,.02,0.);vec3 col=vec3(0);float al=0.;
 if(k==0||k==1){vec2 d=p-c;float tail=0.;
  if(k==1){d=rot(b.x)*d;d.x=d.x>0.?d.x*.8:d.x/(3.2+.5*sin(uT*31.+s*40.));}else{float w=vn(vec2(atan(d.y,d.x)*2.+s*30.,uT*9.));d*=1.+.28*(w-.5);}
  float l=length(d)/r,fade=k==0?1.-.45*b.x:1.;if(l<.5){col=hot;al=1.;}else if(l<1.){col=mix(rim*1.2,rim*.5,(l-.5)*2.);al=1.;}else if(l<1.+1.6*px/r){al=.9;}
  col*=fade;al*=k==0?1.-.25*b.x:1.;
 }else if(k==5){vec2 d=abs(p-c)/r*(1.+.05*sin(uT*7.));float m=max(d.x,d.y),w=px*1.6/r;if(abs(m-1.)<w&&min(d.x,d.y)>.62){al=1.;col=vec3(1.5,.95,.22);}else if(abs(m-1.)<w*1.9&&min(d.x,d.y)>.62-w)al=.8;
 }else if(k==2){if(b.y>.5){rim=vec3(.1,.95,1.15);hot=vec3(.6,1.4,1.5);}vec2 d=(p-c)/vec2(r,max(r*.3,3.2));float l=length(d),w=max(px*1.3/max(r*.3,3.2),.13),kk=clamp(b.x,0.,1.),blink=step(.0,sin(uT*mix(9.,34.,kk)));
  float ring=step(abs(l-1.),w),inner=step(abs(l-max(1.-kk,.04)),w*.8),fill=step(l,1.)*(.12+.3*kk);al=clamp(max(ring,inner)*.95+fill,0.,1.);col=rim*(ring+inner)*(.8+.9*kk)+hot*inner*kk*.4+rim*fill*blink*.5;if(l>1.+w&&l<1.+w*2.2)al=.7;
 }else if(k==3){vec2 d=b.xy-c;float L=length(d);d/=max(L,.01);vec2 q=p-c;float x=dot(q,d),y=abs(dot(q,vec2(-d.y,d.x)));if(x<0.||x>L)discard;float h=b.z,wob=.75+.35*vn(vec2(x*.12-uT*26.,s*9.)),R=r*wob;
  if(h<.99){al=step(y,px*.8)*step(.45,fract(x*.07-uT*2.5))*(.35+.6*h);col=rim*al;}else{if(y<R*.45){col=hot;al=1.;}else if(y<R){col=rim;al=1.;}else if(y<R+px*1.5)al=.85;}
 }else{vec2 q=p-c;float u=q.x/r,y=q.y/b.x;if(y<0.||abs(u)>1.2)discard;float n=vn(vec2(p.x*.22+s*20.,p.y*.11-uT*7.)),e=(1.-u*u)*(.55+.75*n)-y;if(e>.42){col=hot*.8;al=1.;}else if(e>.12){col=rim;al=1.;}else if(e>.02)al=.75;}
 if(al<=.01)discard;o=vec4(col*al,al);
}
