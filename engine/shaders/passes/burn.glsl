#include "../common/noise.glsl"
// The picture itself burns, like a page held over a flame. First the light is drawn into one point. Then a hole with a thin white edge eats
// outwards from there, and what it has passed is coal: black, with the fire left only in the hollows. The coal flakes off, and the place is back.
// uK: how far the light is drawn in, how far the fire has come (under 0: not yet), how much of the coal is left, 1 when nothing may move. The hero does not burn.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW2,uS0,uS2,uH0;uniform vec4 uView,uK;uniform vec2 uAt;uniform vec3 uHot;uniform float uT;
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),T=floor(uT*16.)/16.,he=texture(uH0,uv).a,be=texture(uS0,uv).a;
 float big=fbm(p*.021+7.),small=vn(p*.17),e=uK.y<0.?999.:r-uK.y+(big-.5)*95.+(small-.5)*11.,near=exp(-abs(e)/16.);
 vec2 push=(vec2(vn(p*.06+vec2(0.,-T*5.)),vn(p*.06+vec2(9.,-T*5.)))-.5)*(9.*near)*(1.-uK.w)-d/max(r,1.)*uK.x*(uK.y<0.?5.+.04*r:0.)*(1.-uK.w);
 vec3 raw=texture(uC,uv).rgb,c=texture(uC,uv+push/uView.zw*.5).rgb;
 float ao=mix(texture(uW2,uv).y,texture(uS2,uv).y,be),stone=max(be,texture(uW0,uv).a);
 // The coal comes off as ash, from the edges of the picture in towards the fire, and off the creature last of all.
 float flake=clamp(r/250.,0.,1.)*.6+.16*vn(p*.045+31.)+.05*vn(p*.42)+.19*ao-.2*be+.1,left=uK.z*1.2-.1,hold=smoothstep(left+.02,left-.02,flake),rim=exp(-abs(flake-left)*70.)*step(uK.z,.98);
 float burnt=smoothstep(1.,-1.5,e)*hold;
 // The coal: form without light, and fire in whatever lies deep. The stone cools first, he burns on.vec2 n=mix(texture(uW0,uv).xy,texture(uS0,uv).xy,be);
 vec2 n=mix(texture(uW0,uv).xy,texture(uS0,uv).xy,be);
 float w=fbm(p*.05+3.),ridge=1.-abs(2.*vn(p*.075+w*3.)-1.),crack=pow(ridge,14.),heat=exp(min(e,0.)/mix(120.,900.,be))*(.55+.45*vn(p*.05+vec2(0.,-T*1.3)))*mix(.1+.9*smoothstep(.5,1.,uK.z),.55+.45*uK.z,be);
 float deep=smoothstep(.6,.1,ao)*mix(.5,1.,be)+crack*mix(.95,.7,be);deep*=stone*(1.+.75*be);
 vec3 coal=vec3(.009,.006,.006)*(.15+1.3*max(0.,n.y))*stone+uHot*deep*heat*1.15+vec3(1.,.75,.4)*pow(clamp(deep*heat,0.,1.5),4.)*.55;
 c*=mix(1.,.04+1.1*exp(-r*r/2600.),uK.x*(1.-burnt));                                   // the light goes to the fire
 c=mix(c,c*vec3(.34,.16,.1),smoothstep(26.,0.,e)*hold);                                  // browned just before it goes
 c=mix(c,coal,burnt);
 float line=exp(-e*e/2.6)*hold,glow=(e<0.?exp(e/9.):exp(-e/5.))*hold;
 c+=vec3(1.,.86,.6)*line*(1.1+small)+uHot*glow*(.35+.7*small)+uHot*rim*smoothstep(1.,-1.5,e)*(.12+.6*small*small)*stone;
 o=vec4(mix(c,raw*(1.-.25*uK.x),he),1.);
}
