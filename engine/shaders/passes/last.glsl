#include "../common/lit.glsl"
// He dies, and the place goes dark at once. What light is left is his own, running out of his armour: for a moment it shows where he fell and what stood over him, with its shadow on everything behind it.
// Then it fails. The last that is seen are the eyes of what killed him. uAt: he. uK: how dark, how strong his light, how far it reaches, 1 when nothing may move. uM.x: how much of their eyes is left.
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d);vec2 n=d/max(r,1.);Spot s=spot(uv);vec3 c=texture(uC,uv).rgb,own=vec3(.13,.78,1.);float P=uK.y,he=s.he;
 float T=1.,j=h21(floor(p/.7));if(he<.5&&P>.005)for(int k=0;k<26;k++){float q=r*(float(k)+j)/26.;if(q<5.)continue;if(q>r-5.)break;vec2 w=at(uAt+n*q);float a=max(step(.5,textureLod(uS0,w,0.).a),step(1.002,textureLod(uW0,w,0.).a));T*=1.-.3*a;}
 if(s.boss>.5)T=max(T,.55);
 vec3 lit=s.al*mix(own,vec3(.8,.97,1.),.5*exp(-r/40.))*lamp(s,p,vec3(uAt,46.),uK.z)*T*P*19.*(he>.5?.5:1.);
 vec3 air=own*P*T*(.5*exp(-r/16.)+.13*exp(-r/90.))*(.5+vn(p*.04-vec2(0.,uT*.3)))*(he>.5?.2:1.);
 float l=dot(c,vec3(.3,.45,.25)),eye=smoothstep(.15,.5,s.em)*step(.5,s.boss);
 float keep=mix(1.,he>.5?.12+.9*min(1.,P):.03,uK.x);keep=mix(keep,1.,eye*uM.x);
 o=vec4(c*keep+lit+air,1.);
}
