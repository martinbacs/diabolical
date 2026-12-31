#include "../common/noise.glsl"
// A wound bursts and the giant's molten blood runs over the picture: heavy, liquid, first through the hollows and always downwards, with one bright edge.
// It cools to black crust with glowing seams, and the crust cracks and drops off whatever stands there now.
// uK: how far the light is drawn in, how much is covered 0..1 (under 0: not yet), how much of the crust is left, 1 when nothing may move. The hero stays on top.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW2,uS0,uS2,uH0;uniform vec4 uView,uK;uniform vec2 uAt;uniform vec3 uHot;uniform float uT;
// Plates of crust: x how near a seam, yz which plate.
vec3 plates(vec2 p){p+=(vec2(vn(p*.06),vn(p*.06+9.))-.5)*34.;vec2 q=p*rot(.4)/vec2(24.,37.),i=floor(q),f=q-i;float a=9.,b=9.;vec2 who=vec2(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),h=h22(i+g);float d=length(g+h-f);if(d<a){b=a;a=d;who=i+g;}else if(d<b)b=d;}return vec3(b-a,who);}
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),T=floor(uT*20.)/20.,he=texture(uH0,uv).a,be=texture(uS0,uv).a;vec3 raw=texture(uC,uv).rgb;
 float ao=mix(texture(uW2,uv).y,texture(uS2,uv).y,be),stone=max(be,texture(uW0,uv).a);vec2 n=mix(texture(uW0,uv).xy,texture(uS0,uv).xy,be);
 // It falls faster than it climbs, in broad tongues.
 float tongue=vn(vec2(p.x*.055,p.y*.012+T*.6))*.65+vn(vec2(p.x*.16+4.,p.y*.03+T))*.35,far=length(d*vec2(1.,d.y>0.?1.25:.72))+(d.y<0.?-72.:-34.)*(tongue-.5)*2.+(ao-.5)*46.*stone;
 float R=uK.y<0.?-99.:mix(-20.,460.,uK.y*(.45+.55*uK.y)),e=far-R,wet=smoothstep(1.2,-1.2,e);
 vec3 pl=plates(p);float h=h21(pl.yz+.5),age=clamp((1.-uK.z)*1.25-h*.55-.2*clamp(r/250.,0.,1.),0.,1.),gone=smoothstep(.3,.36,age),fall=age*age*(1.-uK.w);
 // A plate that has let go slides down a little before it is away.
 vec3 pf=plates(p+vec2(0.,fall*46.));float where=smoothstep(.36,.62,fbm(p*.019+21.)),thin=mix(16.,5.,where),seam=pow(clamp(1.-pf.x*thin,0.,1.),2.)*(.12+.88*where);
 vec2 push=d/max(r,1.)*uK.x*7.*(1.-uK.w)+vec2(vn(p*.09+T)-.5,-.5)*5.*exp(-abs(e)/10.)*(1.-uK.w);vec3 c=texture(uC,uv-push/uView.zw*.5).rgb;
 c*=mix(1.,.12+.95*exp(-r*r/3200.),uK.x);
 // Dark and thick, with a few bright threads near its edge, crust further in. Whatever it lies on shows through as form: its hollows keep the heat longest.
 float cool=smoothstep(-6.,-90.,e),flow=fbm(vec2(p.x*.05,p.y*.02+T*1.1)+n*.7),skin=pow(1.-abs(2.*flow-1.),12.),deep=smoothstep(.42,.0,ao)*stone;vec3 low=uHot*vec3(.62,.3,.3);
 vec3 melt=low*(.1+.2*deep)+uHot*skin*.85+vec3(1.,.66,.3)*pow(skin,4.)*.5,crust=vec3(.007,.0045,.005)*(.3+5.*pow(max(0.,n.y*.8+n.x*.45),2.)*stone+.8*h)+low*(seam*(.35+1.3*uK.z)+deep*(.05+.09*be)*uK.z)*(.7+.6*vn(p*.08+T));
 vec3 over=mix(melt,crust,cool);
 float lies=wet*(1.-gone);c=mix(c,over,lies);
 c+=(vec3(1.,.84,.55)*exp(-e*e/2.6)*.95+uHot*exp(-abs(e)/6.)*.28)*step(0.,uK.y)*step(uK.y,.999)+uHot*wet*smoothstep(.2,.3,age)*(1.-smoothstep(.36,.5,age))*seam*.6;
 o=vec4(mix(c,raw,he),1.);
}
