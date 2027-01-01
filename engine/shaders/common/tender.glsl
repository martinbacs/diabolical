// Where a boss can be hurt he is made of something else: cords of raw, wet flesh, knotted like a fist, brown and warm, that stand out of whatever hard and cold thing he is.
// It never glows, so that it is not mistaken for what hurts: fire is danger, flesh is a way in. The same in every zone; the rules are in game/clear.ts.
// Cords wind round each other and work slowly. How high the flesh is at a place, 0 in the furrows between two cords to 1 along their backs.
float cord(vec3 p,float t){
 // Two bundles that cross: where one dives the other lies over it, which is what makes it look knotted.
 p*=1.45;vec3 w=vec3(vn3(p*.5+3.),vn3(p*.5+11.),vn3(p*.5+23.))-.5;vec3 q=p+2.6*w;q.x+=.12*sin(t*.9+q.y);
 float over=smoothstep(.42,.58,vn3(p*.62+31.+t*.03)),a=abs(sin((q.x*.8+q.y*.6)*2.3)),b=abs(sin((q.x*.62-q.y*.78+q.z*.4)*2.1));
 a=sqrt(a);b=sqrt(b);float h=mix(a,b,over)*(.62+.38*abs(2.*over-1.));return h-.16*pow(abs(sin(mix(q.x*.6-q.y*.8,q.x*.78+q.y*.62,over)*9.+5.*w.y)),6.)*h; // and each cord is wound of thinner ones
}
// Its slope and its height.
vec4 cords(vec3 p,float t){float h=cord(p,t),e=.07;return vec4(h-cord(p+vec3(e,0,0),t),h-cord(p+vec3(0,e,0),t),h-cord(p+vec3(0,0,e),t),h);}
vec3 flesh(float h,float r){return mix(vec3(.03,.011,.009),mix(vec3(.36,.145,.055),vec3(.58,.3,.14),r),smoothstep(.25,1.,h));}
