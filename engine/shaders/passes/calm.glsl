#include "../common/noise.glsl"
// Easier on the eyes: fine clutter becomes clean patches, more the further away it is, and strong colour is kept for what can hurt or be hurt.
// Runs on the lit picture before shots, fire and sparks are drawn, so those are never touched. The hero, what is keen and what burns as danger stay as they are.
// uK: x how much clutter is smoothed, y how much of that also near him, z how much colour is held back, w how far the distance steps back.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW2,uS0,uS2,uH0;uniform vec4 uK;uniform vec2 uRes,uGrid;
void main(){
 vec4 c=texture(uC,uv);ivec2 I=ivec2(gl_FragCoord.xy);o=c;if(texelFetch(uH0,I,0).a>.5)return;
 vec4 w=texelFetch(uW0,I,0),w2=texelFetch(uW2,I,0),s=texelFetch(uS0,I,0),s2=texelFetch(uS2,I,0);bool body=s.a>.5&&!(w.z>10.&&w.a>.5);float kind=w.a>.5?w2.z*8.:0.;
 float told=body?max(smoothstep(1.,1.25,s.a),smoothstep(.35,.7,s2.x)):abs(kind-5.)<.5?smoothstep(.15,.4,w2.x):abs(kind-7.)<.5?.8:0.;
 if(!body)told=max(told,smoothstep(1.,1.25,w.a));
 float deep=body?.5*smoothstep(0.,-60.,s.z):w.a<.5?1.:smoothstep(-15.,-140.,w.z),k=uK.x*mix(uK.y,1.,deep)*(1.-told);
 // Of four patches around the point, the one with the least going on in it: grit goes, edges stay.
 if(k>.01){vec2 at=(floor(uv*uGrid)+.5)/uGrid,px=1./uGrid;float most=1e9,r=1.+uK.w*deep;vec3 best=c.rgb;for(int q=0;q<4;q++){vec2 d=(vec2(q&1,q>>1)*2.-1.)*px*r;vec3 m=vec3(0);float a=0.,b=0.;for(int i=0;i<16;i++){vec3 t=texture(uC,at+d*vec2(i&3,i>>2)).rgb;t/=1.+lum(t);m+=t;float l=sqrt(lum(t));a+=l;b+=l*l;}float v=b/16.-a*a/256.;if(v<most){most=v;best=m/16.;}}best/=max(.05,1.-lum(best));c.rgb=mix(c.rgb,best,k);}
 // The distance steps back: dimmer, and its lightest spots most of all.
 {float f=uK.w*deep*(1.-told),l=lum(c.rgb);c.rgb*=mix(1.,.72/(1.+2.2*l),f);}
 // Neon turns to dried blood. It gets darker, never paler.
 if(uK.z>0.){float l=lum(c.rgb),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),h=uK.z*(1.-told)*(body?.2:1.)/* a creature's hand glows before it strikes */,loud=smoothstep(.03,.4,hi-lo);vec3 q=mix(vec3(l),c.rgb,.9);q.b=mix(q.b,min(q.b,q.r*.22+l*.3),step(c.b,c.r));q*=mix(1.,.4,loud)/(1.+.8*l);c.rgb=mix(c.rgb,q,h);}
 o=c;
}
