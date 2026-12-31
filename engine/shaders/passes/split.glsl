#include "../common/noise.glsl"
// The Saint is broken open. Nothing is laid over the picture: a light of its own burns inside his chest, and it falls on the real hall. His ribs, his arms and the hero
// stand in its way, so blades of light come out between his bones, and their shadows run over floor and pillars and move as he moves. Then the bones give way,
// and all of it is out at once: the hall stands in the light of his heart, and he stands black against it in the form he has now.
// uK: how far all other light has gone out, how strong his is, how far the blow has come (under 0: not yet), 1 when nothing may move. uM: 1 once it is out, how long ago that was, how far it has climbed into his skull.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW1,uW2,uS0,uS1,uS2,uH0,uH1;uniform vec4 uView,uK,uM;uniform vec2 uAt;uniform vec3 uHot;uniform float uT;
vec2 at(vec2 p){return (p-uView.xy)/uView.zw*.5+.5;}
// What of him stops the light: bone does, the hollows between do not.
float bone(vec2 p){vec2 u=at(p);if(textureLod(uS0,u,0.).a<.5)return 0.;vec4 e=textureLod(uS2,u,0.);return smoothstep(.22,.55,e.y)*step(e.x,.25);}
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d);vec2 n=d/max(r,1.);vec4 H=texture(uH0,uv);float he=H.a,be=texture(uS0,uv).a*(1.-he);
 // The blow is a swell in the stone itself: it heaves, and settles.
 float e=r-uK.z,W=9.+.05*max(uK.z,0.),swell=uK.z<0.?0.:exp(-e*e/(W*W))*exp(-uM.y*1.6);
 vec2 push=n*swell*13.*(1.-uK.w)*(1.-he),v=uv-push/uView.zw*.5;vec3 raw=texture(uC,uv).rgb,c=texture(uC,v).rgb;
 vec4 A=mix(texture(uW0,v),texture(uS0,uv),be);vec3 al=mix(texture(uW1,v).rgb,texture(uS1,uv).rgb,be);vec4 E=mix(texture(uW2,v),texture(uS2,uv),be);if(he>.5){A=H;al=texture(uH1,uv).rgb;E=vec4(0,1,0,0);}al*=al;
 // How much of the light gets here. More looks near his heart, where the ribs are.
 float T=1.,j=h21(floor(p/.7))*.9;for(int k=0;k<30;k++){float q=r*pow((float(k)+j)/30.,1.5);vec2 s=uAt+n*q;if(q>r-2.5)break;T*=1.-mix(.62,.24,uM.z)*bone(s)*smoothstep(1.,18.,q);if(he<.5)T*=1.-.8*step(.5,textureLod(uH0,at(s),0.).a);}
 // Once it is out nothing holds it back but himself.
 float M=uM.x;T=mix(T,mix(1.,.0,be),.9*M);
 float P=uK.y;vec3 N=vec3(A.xy+n*swell*1.4,0.);N.z=sqrt(max(.04,1.-dot(A.xy,A.xy)));N=normalize(N);vec3 to=vec3(uAt,8.)-vec3(p,A.z);float dd=length(to);to/=dd;
 float lam=max(0.,dot(N,to)),near=1./(1.+dd*dd/42000.);
 vec3 white=vec3(1.,.8,.56),hue=mix(uHot,white,clamp(P*near*1.5,0.,1.)*T);
 float keep=mix(1.,.05,uK.x);if(he>.5)keep=mix(1.,.62,uK.x);keep=mix(keep,1.,step(.3,E.x)*be*.7);
 vec3 lit=al*hue*lam*T*near*P*mix(34.,13.,M)*(.2+.8*E.y)*(he>.5?.2:1.);
 // The light in the air, thick with the dust of him.
 float dust=.45+.9*vn(p*.035+vec2(0.,uT*.5))*vn(p*.09-n*uT*1.5+5.);
 vec3 air=mix(uHot,white,exp(-r/38.)*min(1.,P))*T*dust*P*(.7*exp(-r/55.)+mix(.3,.13,M)*exp(-r/210.))*mix(1.25,.62,M);if(he>.5)air*=.25;
 c=c*keep+lit+air;
 // Against it he is black, with the light eating round his edges and through the holes in him.
 float out_=0.;if(M*be>.01)for(int k=0;k<8;k++){float a=float(k)*.785;out_+=1.-step(.5,textureLod(uS0,at(p+vec2(cos(a),sin(a))*(1.6+1.4*float(k&1))),0.).a);}
 float hole=smoothstep(.3,.08,E.y)*exp(-r/60.);c=mix(c,c*(1.-min(1.,P*1.2)),M*be*(1.-step(.3,E.x)*.9));c+=mix(uHot,white,exp(-r/70.))*be*M*min(P,1.4)*(min(1.,out_*.2)*.5*exp(-r/45.)+hole*.9);
 // In his skull it shows through eyes and jaws first.
 c+=mix(uHot,white,.4)*be*uM.z*(1.-M)*P*2.2*smoothstep(.5,.15,E.y)*exp(-r*r/900.);
 if(he>.5)c=max(c,raw*keep);o=vec4(c,1.);
}
