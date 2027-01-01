#include "../common/noise.glsl"
// What burns in the hall lights the hall: a hot hand, the fires, and the heart between the ribs. The rest of the light steps back for it.
// What can hurt is never lit or darkened by this, and close round it the wall stays dark, so that it stands out at least as well as before.
// uAt: where, how far in front, how far it reaches. uHue: its light, and how wide it is itself. uDim: how much of the other light goes.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW1,uW2,uS0,uS1,uS2,uH0,uCast,uGlow;uniform vec4 uView,uAt[4],uHue[4],uAirBox;uniform float uT,uDim,uGround;
void main(){
 vec4 C=texture(uC,uv);vec3 c=C.rgb;vec2 p=uView.xy+(uv*2.-1.)*uView.zw;vec4 H=texture(uH0,uv),S=texture(uS0,uv),A=texture(uW0,uv),E=texture(uW2,uv);vec3 al=texture(uW1,uv).rgb;
 float he=step(.5,H.a),be=step(.5,S.a)*(1.-he),keen=be*clamp(S.a-1.,0.,1.);if(be>.5){A=S;al=texture(uS1,uv).rgb;E=texture(uS2,uv);}if(he>.5){A=H;al=vec3(.5);E=vec4(0.,1.,0.,0.);}al*=al;
 float none=step(A.a,.5),hot=smoothstep(.2,.5,E.x);vec3 n=vec3(A.xy,0.);n.z=sqrt(max(.05,1.-min(.95,dot(n.xy,n.xy))));
 // The wall is far away. It is lit as if it were near, or no light of his would ever reach it.
 float z=he>.5?24.:be>.5?A.z:max(A.z*.25,-85.);
 vec4 T=texture(uCast,uv);vec2 q=(p-uAirBox.xy)/uAirBox.zw*.5+.5;float smoke=textureLod(uGlow,vec2(.5+.5*clamp(q.x,.002,.998),q.y),0.).x,dust=.35+.5*vn(p*.03+vec2(uT*.1,-uT*.25))+.9*min(smoke,1.);
 vec3 lit=vec3(0),air=vec3(0);
 for(int i=0;i<4;i++){vec3 L=uHue[i].rgb;if(dot(L,vec3(1))<=0.)continue;vec2 d=p-uAt[i].xy;float r=length(d),R=uAt[i].w,end=max(0.,1.-r/R);end*=min(1.,end*2.);vec3 to=uAt[i].xyz-vec3(p,z);float dd=length(to);to/=dd;
  float lam=be>.5?max(0.,dot(n,to)):max(0.,.15+.95*dot(n,normalize(vec3(to.xy,to.z*.6)))),bare=smoothstep(uHue[i].w*mix(.9,.5,be),uHue[i].w*mix(3.4,1.7,be),r)*(1.-.15*be)+.15*be;
  // In steps, like every other light here.
  lam=mix(lam,floor(lam*5.+.5)/5.,.5);lit+=L*lam*T[i]*end*bare/(1.+dd*dd*5./(R*R));air+=L*T[i]*end*end*bare*dust;}
 // However much burns, it never gets brighter than what burns.
 lit/=1.+1.3*lum(lit);
 float keep=1.-uDim*(he>.5?0.:be>.5?.6:1.)*(1.-keen)*(1.-hot);
 c=c*keep+al*lit*(.15+.85*E.y)*(1.-none)*(1.-keen)*(1.-.6*hot)*(he>.5?.3:be>.5?.38:1.)*5.;
 c+=air*.045*(1.-.8*max(he,keen))*(be>.5?.45:1.);
 o=vec4(c,C.a);}
