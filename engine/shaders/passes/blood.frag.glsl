#include "../common/noise.glsl"
#include "../common/blood.glsl"
// What the giant bleeds and vomits. Thick, slow, with a skin on it: it hangs together, stretches, and tears into drops. Drawn at 20 pictures a second on the pixel grid.
in vec2 P;flat in vec4 a,b;out vec4 o;uniform vec4 uView;uniform vec2 uRes;uniform float uT,uGrid;uniform sampler2D uH0;
float join(float x,float y,float k){float h=clamp(.5+.5*(x-y)/k,0.,1.);return mix(y,x,h)+k*h*(1.-h);}
float lump(vec2 q,vec2 at,float r){return 1.-length(q-at)/r;}
void paint(){
 float px=uView.w*2./uGrid;vec2 g=floor(P/px),p=(g+.5)*px,c=a.yz,q=p-c;float r=a.w,T=floor(uT*20.)/20.,h=-1.,s=b.w,thin=max(1.,px*5./r);int k=int(a.x+.5);vec4 f=vec4(0);
 if(k==0){ // a drop in flight: a heavy head, a tail that thins out and lets go of a smaller one
  vec2 d=rot(b.x)*q/r;float L=.9+1.5*b.y,back=max(0.,-d.x);d.y+=(vn(vec2(d.x*.8+T*5.,s*17.))-.5)*.5*min(back,1.5);
  h=d.x>0.?1.-length(d):1.-length(vec2(d.x/(L*1.4),d.y*(1.+back*(1.9/L)*1.6)));h=join(h,lump(d,vec2(-L*1.35-.3*sin(T*9.+s*20.),0.),.34),.12);h*=.62*min(thin,1.6);
  // one of the dead: two holes and a mouth pulled open, turned the way it flies
  if(b.z>.5){vec2 e=vec2(d.x-.18,abs(d.y)-.36);float hole=min(length(e/vec2(.3,.24)),length((d-vec2(.72+.04*sin(T*20.+s*9.),0.))/vec2(.2,.3)));if(length(d)<.98)h=hole<1.?.4:.2-.11*smoothstep(1.,1.6,hole);}
 }else if(k==1){ // a clot: lumps under one skin. As it ripens it swells, its skin splits, and the light behind it shows
  float swell=b.x,sit=b.y;vec2 d=q/r;d.y+=sit*.28;d/=1.+.34*swell+.05*swell*sin(T*26.+s*9.);d.y*=1.+.35*sit*(1.-swell);
  for(int i=0;i<6;i++){float j=float(i),w=j*2.4+s*6.28;vec2 e=vec2(cos(w),sin(w))*(.36+.12*sin(T*(1.6+3.*swell)+j*1.9+s*30.));h=join(h,lump(d,e,.5+.13*h11(j+s*40.)),.22);}
  h=join(h,lump(d,vec2(0),.78),.25);h=min(h*1.25,h*.9+.12);if(sit>.5&&q.y<-r*.72-1.5*vn(vec2(q.x*.6,s*9.)))discard;
  float split=abs(vn(d*2.6+s*50.)-.5)+.02;float w=.015+.1*swell;if(h>.34&&split<w)h=split<w*.55?.1:.22;
 }else if(k==2){ // what pours out of its mouth: a rope of slime with lumps going down it, and threads beside it
  vec2 d=b.xy-c;float L=max(length(d),.01);d/=L;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),u=max(0.,x/L);if(x<-r*.5||x>L+r*.4)discard;
  y+=(vn(vec2(x*.03-T*3.,s*9.))-.5)*r*1.1*min(1.,u*4.);float lumps=vn(vec2(x*.055-T*7.,s*13.)),R=r*(.25+.45*smoothstep(0.,.3,u)+.75*lumps*b.z*min(1.,u*5.)+.4*u*u);h=(1.-abs(y)/R)*1.15;
  for(int i=0;i<3;i++){float j=float(i)-1.,Y=y-r*(1.15*j+.35*sin(x*.03-T*5.+j*3.+s*9.)),R2=r*.2*(.3+vn(vec2(x*.09-T*9.,j*7.+s*5.)))*b.z;h=max(h,(1.-abs(Y)/max(R2,.2))*.6);}h=min(h,(x+r*.5)/r+.05);
 }else if(k==3){ // a wave of it running along the ground: steep in front, its lip hanging over
  float H=b.x,u=q.x*b.y/r,y=q.y/H;y+=(vn(vec2(q.x*.12-T*4.*b.y,s*7.))-.5)*.16;
  float top=u>0.?1.-pow(max(0.,u)/.95,2.2):exp(u*1.15)*(.86+.14*cos(u*5.+T*7.));h=(top-y)*.75;h=max(h,lump(vec2(u,y),vec2(.55,.86+.05*sin(T*11.)),.42)*.9);h-=.8*smoothstep(.46,.2,length(vec2((u-.78)*1.1,(y-.42)*1.15)));if(q.y<-2.-3.*vn(vec2(q.x*.4,s*8.)))discard;
 }else if(k==4){ // a tile of it. Tiles fit together: everything goes by the place along the road, b.y, in halves of a tile. It hangs over the front edge in threads
  s=.37;float at=q.x/r;if(abs(at)>1.02)discard;float w=b.y+at,H=mix(b.x,b.w,at*.5+.5);float top=H*.9+min(H,26.)*(.14*sin(w*1.1-T*5.)+.42*(vn(vec2(w*1.25-T*2.2,3.))-.5)),
   thread=pow(vn(vec2(w*3.1,8.)),2.)*(17.+5.*sin(T*2.+w*4.))+2.5;h=min((top-q.y)/9.,(q.y+thread)/5.);if(H<.3)h=-1.;h+=.12*(vn(vec2(w*5.-T*3.,q.y*.2))-.5);
  if(h>.4&&abs(fract((q.y+4.*vn(vec2(w*1.6-T,5.)))*.075-T*.5)-.5)<.035)h=.3;
 }else{ // it shoots up out of the deep: a column that thins, with a heavy torn head
  float H=b.x,y=q.y/max(H,1.),X=q.x+(vn(vec2(q.y*.05-T*6.,s*9.))-.5)*r*.8*min(y*2.,1.);h=(1.-abs(X)/(r*(.95-.5*min(y,1.)+.5*exp(-max(q.y,0.)/9.))))*.95;h=min(h,(1.-y)*H/r);
  for(int i=0;i<5;i++){float j=float(i),t=fract(T*(1.1+.3*h11(j))+h11(j*3.+s*9.));vec2 e=vec2((h11(j*5.+s*3.)-.5)*r*3.4*t,H*(.84+.32*t-.5*t*t));h=join(h,lump(q,e,r*(.55-.3*t)),.15);}if(q.y<-3.-3.*vn(vec2(q.x*.5,s*8.)))discard;h*=b.y>0.?1.:0.;}
 f=blood(h,g,s,T);if(f.a<=0.)discard;o=vec4(f.rgb*f.a,f.a);
}
// It parts round him, so that he sees where he stands.
void main(){paint();if(texture(uH0,gl_FragCoord.xy/uRes).a>.5)o*=.2;}
