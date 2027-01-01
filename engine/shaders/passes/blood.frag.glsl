#include "../common/noise.glsl"
#include "../common/blood.glsl"
#include "../common/tender.glsl"
// What the giant bleeds and vomits. Thick, slow, with a skin on it: it hangs together, stretches, and tears into drops. Drawn at 20 pictures a second on the pixel grid.
in vec2 P;flat in vec4 a,b;out vec4 o;uniform vec4 uView;uniform vec2 uRes;uniform float uT,uGrid;uniform sampler2D uH0;
float join(float x,float y,float k){float h=clamp(.5+.5*(x-y)/k,0.,1.);return mix(y,x,h)+k*h*(1.-h);}
float lump(vec2 q,vec2 at,float r){return 1.-length(q-at)/r;}
// The shape of one of them at a place: how deep inside it, below 0 outside. It must not discard: on Windows a function that does cannot return a value.
float shape(vec2 p,float px,float T){
 vec2 c=a.yz,q=p-c;float r=a.w,h=-1.,s=b.w,thin=max(1.,px*5./r);int k=int(a.x+.5);
 if(k==0){ // a drop in flight: a torn clod with a short blunt back, and crumbs that have come off it. Never a round head on a thread
  vec2 d=rot(b.x)*q/r;float back=max(0.,-d.x),L=1.15+.75*b.y;
  if(b.z<.5){vec2 e=d;e+=(vec2(vn(d*1.7+s*31.),vn(d*1.7+s*57.+9.))-.5)*.75;h=1.-length(vec2(e.x>0.?e.x:e.x/L,e.y*(1.+.35*back)));
   for(int i=0;i<3;i++){float j=float(i),t=fract(T*2.2+j*.37+s*7.);h=max(h,lump(d,vec2(-1.-1.5*t*b.y-.3*j,(h11(j+s*50.)-.5)*1.5),.3*(1.-t)+.08));}h*=.62*min(thin,1.6);}
  else{ // one of the dead: a skull, upright, its jaw torn open, and the shroud it is dragged out of, as wide as itself and in rags
   vec2 e=q/r;float gape=.5+.12*sin(T*20.+s*9.),m=abs(e.x);float skull=1.-length((e-vec2(0.,.22))/vec2(.98,.92)),jaw=1.-length(vec2(m/(.62+.2*(e.y+.6)),(e.y+.62+gape*.3)/.56));h=max(skull,min(jaw,.4)*1.1);bool face=h>0.;
   if(!face){float rag=vn(vec2(d.y*3.2+s*40.,back*.8+T*5.)),len=(1.+1.5*b.y)*(.35+rag);h=min((1.05-abs(d.y)-.12*back)*.8,(len-back)*.5);if(d.x>.2)h=-1.;h=h<0.?-1.:min(h+.1,.4);}
   else{float hole=min(length(vec2(m-.4,e.y-.2)/vec2(.27,.25)),min(length((e-vec2(0.,-.14))/vec2(.11,.16)),length((e-vec2(0.,-.62))/vec2(.33,.2+.1*gape))));h=hole<1.?.44:h<.07?.02:.2-.1*smoothstep(1.,1.5,hole);}}
 }else if(k==1){ // a clot: lumps under one skin. As it ripens it swells, its skin splits, and the light behind it shows
  float swell=b.x,sit=b.y>1.5?0.:b.y;vec2 d=q/r;d.y+=sit*.28;d/=1.+.34*swell+.05*swell*sin(T*26.+s*9.);d.y*=1.+.35*sit*(1.-swell);
  for(int i=0;i<6;i++){float j=float(i),w=j*2.4+s*6.28;vec2 e=vec2(cos(w),sin(w))*(.36+.12*sin(T*(1.6+3.*swell)+j*1.9+s*30.));h=join(h,lump(d,e,.5+.13*h11(j+s*40.)),.22);}
  h=join(h,lump(d,vec2(0),.78),.25);h=min(h*1.25,h*.9+.12);if(sit>.5&&q.y<-r*.72-1.5*vn(vec2(q.x*.6,s*9.)))return -1.;
  vec2 z=d*2.1+s*50.;z+=1.2*vec2(vn(z*1.4),vn(z.yx*1.4+5.));float split=abs(vn(z)-.5)+.02;float w=.015+.1*swell;if(h>.4&&split<w*.7)h=split<w*.3&&swell>.7?.1:.36-.1*swell;
 }else if(k==2){ // what pours out of its mouth: a rope of slime with lumps going down it, and threads beside it
  vec2 d=b.xy-c;float L=max(length(d),.01);d/=L;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),u=max(0.,x/L);if(x<-r*.5||x>L+r*.4)return -1.;
  y+=(vn(vec2(x*.03-T*3.,s*9.))-.5)*r*1.1*min(1.,u*4.);float lumps=vn(vec2(x*.055-T*7.,s*13.)),R=r*(.25+.45*smoothstep(0.,.3,u)+.75*lumps*b.z*min(1.,u*5.)+.4*u*u);h=(1.-abs(y)/R)*1.15;
  for(int i=0;i<3;i++){float j=float(i)-1.,Y=y-r*(1.15*j+.35*sin(x*.03-T*5.+j*3.+s*9.)),R2=r*.2*(.3+vn(vec2(x*.09-T*9.,j*7.+s*5.)))*b.z;h=max(h,(1.-abs(Y)/max(R2,.2))*.6);}h=min(h,(x+r*.5)/r+.05);
 }else if(k==3){ // a wave of it running along the ground: steep in front, its lip hanging over
  float H=b.x,u=q.x*b.y/r,y=q.y/H;y+=(vn(vec2(q.x*.12-T*4.*b.y,s*7.))-.5)*.16;
  float top=u>0.?1.-pow(max(0.,u)/.95,2.2):exp(u*1.15)*(.86+.14*cos(u*5.+T*7.));h=(top-y)*.75;h=max(h,lump(vec2(u,y),vec2(.55,.86+.05*sin(T*11.)),.42)*.9);h-=.8*smoothstep(.46,.2,length(vec2((u-.78)*1.1,(y-.42)*1.15)));if(q.y<-2.-3.*vn(vec2(q.x*.4,s*8.)))return -1.;
 }else if(k==4){ // a tile of it. Tiles fit together: everything goes by the place along the road, b.y, in halves of a tile. It hangs over the front edge in threads
  s=.37;float at=q.x/r;if(abs(at)>1.02)return -1.;float w=b.y+at,H=mix(b.x,b.w,at*.5+.5);float top=H*.9+min(H,26.)*(.14*sin(w*1.1-T*5.)+.42*(vn(vec2(w*1.25-T*2.2,3.))-.5)),
   thread=pow(vn(vec2(w*3.1,8.)),2.)*(17.+5.*sin(T*2.+w*4.))+2.5;h=min((top-q.y)/9.,(q.y+thread)/5.);if(H<.3)h=-1.;h+=.12*(vn(vec2(w*5.-T*3.,q.y*.2))-.5);
  if(h>.4&&abs(fract((q.y+4.*vn(vec2(w*1.6-T,5.)))*.075-T*.5)-.5)<.035)h=.3;
 }else{ // it shoots up out of the deep: a column that thins, with a heavy torn head
  float H=b.x,y=q.y/max(H,1.),X=q.x+(vn(vec2(q.y*.05-T*6.,s*9.))-.5)*r*.8*min(y*2.,1.)+(vn(vec2(q.y*.22-T*9.,s*5.+sign(q.x)*3.))-.5)*r*.55*min(y*3.,1.);h=(1.-abs(X)/(r*(.95-.5*min(y,1.)+.5*exp(-max(q.y,0.)/9.))))*.95;h=min(h,(1.-y)*H/r);
  for(int i=0;i<5;i++){float j=float(i),t=fract(T*(1.1+.3*h11(j))+h11(j*3.+s*9.));vec2 e=vec2((h11(j*5.+s*3.)-.5)*r*3.4*t,H*(.84+.32*t-.5*t*t));h=join(h,lump(q,e,r*(.55-.3*t)),.15);}if(q.y<-3.-3.*vn(vec2(q.x*.5,s*8.)))return -1.;h*=b.y>0.?1.:0.;}
 return h;
}
// It burns: over whatever it is, tongues of flame stand up out of its own outline, so fire never lies loose or ends in a straight line. In flight they stream off behind.
void paint(){
 float px=uView.w*2./uGrid,T=floor(uT*20.)/20.;vec2 g=floor(P/px),p=(g+.5)*px;int k=int(a.x+.5);
 if(k==6){ // scratches in skin that is hot underneath: thin broken lines, dull red, each cooling in its own time. Never a flame
  float w=(b.y*a.w+p.x-a.y),y=p.y-a.z,l=0.,cut=0.;for(int i=0;i<4;i++){float j=float(i),at=-1.5-3.6*j+5.*(vn(vec2(w*.03,j*9.))-.5)+2.*(vn(vec2(w*.11,j*5.+2.))-.5),d=abs(y-at)/px;if(d>1.6||vn(vec2(w*.07,j*17.+3.))<.34)continue;cut=max(cut,min(1.,b.x*3.));if(d<.6)l=max(l,smoothstep(.1+.45*h11(j+2.),.9,b.x+.25*(vn(vec2(w*.2,j*5.))-.5)));}
  if(cut<=0.)discard;vec3 c=l>.02?mix(vec3(.2,.014,.004),vec3(.95,.22,.03),l*l):vec3(.012,.004,.004);o=vec4(c*cut,cut*.85);return;}
 float h=shape(p,px,T);vec4 f=blood(h,g,b.w,T);
 bool calm=k==1&&b.y>1.5; // a lump that is not danger: 2 can be shot apart, the same raw flesh as wherever a boss can be hurt (common/tender.glsl); 3 is only flesh, dark. Neither burns
 if(calm&&f.a>0.){float l=dot(f.rgb,vec3(.4));f.rgb=b.y<2.5?flesh(cord(vec3((p-a.yz)*.17+b.w*9.,0.),T),.35)*(.2+.75*l):l*vec3(.45,.09,.1)+vec3(.04,.004,.01);}
 if(f.a<=0.){
  if(calm){ // What can be shot has a dark line round it, like every target.
   if(b.y>2.5||max(max(shape(p+vec2(px,0),px,T),shape(p-vec2(px,0),px,T)),max(shape(p+vec2(0,px),px,T),shape(p-vec2(0,px),px,T)))<=0.)discard;o=vec4(.004,.002,.004,.95);return;}
  vec2 up=k==0?-vec2(cos(b.x),sin(b.x))*b.y+vec2(0,.55):vec2(0,1);float len=k==0?a.w*2.2:k==2?a.w*1.1:k==4?17.:k==3?15.:a.w*.9+6.;len=clamp(len,5.,24.);
  vec2 n=(p-a.yz+vec2(k==4?b.y*a.w:0.,0))/len; // along the road for tiles, so that they fit together
  float t=T*2.4,tongue=vn(vec2(n.x*3.6+b.w*31.*float(k!=4),n.y*1.1-t)),tip=vn(vec2(n.x*5.+9.,n.y*2.2-t*1.7));
  float lift=1.15*pow(clamp(tongue*.8+tip*.45-.18,0.,1.),1.6),sway=(vn(vec2(n.y*1.7-t,b.w*9.+n.x*.6))-.5)*(k==4?0.:.5);
  if(k==3)lift*=smoothstep(-2.3,-.9,(p.x-a.y)*b.y/a.w); // it dies out along the back of the wave
  // How far the flame reaches over the outline here: look down it by as much as it stands up, and half as much for what is thin.
  vec2 d=(up*lift+vec2(sway*lift,0))*len;float h1=max(shape(p-d,px,T),shape(p-d*.5,px,T)*.6);if(h1<=.0)discard;
  float q=h1*(k==4?9.:k==3?b.x/.75:a.w)/len+(bayer(g)-.5)*.16;vec3 c=q>.5?vec3(1.35,.62,.1):q>.24?vec3(.95,.2,.02):vec3(.55,.06,.008);float al=q>.5?.9:q>.24?.75:.55;o=vec4(c*al,al*.8);return;}
 o=vec4(f.rgb*f.a,f.a);
}
// It parts round him, so that he sees where he stands.
void main(){paint();if(texture(uH0,gl_FragCoord.xy/uRes).a>.5)o*=.2;}
