// The black sun is a shut eye. It opens as one wide almond with a tall slit in it, like the giant's own three, and burns when it has seen him.
// e: where we look, 1 at the sun's rim. look: x how far open (over 1 only the pupil keeps growing), y how much it burns. hot: the colour of the fire's edge. Needs noise.glsl.
vec3 gaze(vec2 e,vec2 look,vec3 hot,float t){
 float rr=length(e),gap=look.x*.86*sqrt(max(0.,1.-e.x*e.x)),lid=abs(e.y)-gap,w=fwidth(rr)+.004,an=atan(e.y,e.x),fib=vn(vec2(an*13.,rr*4.-t*.5))*.6+vn(vec2(an*37.,rr*9.+t*.3))*.5;
 float slit=abs(e.x)/(.05+.13*look.x*sqrt(max(0.,1.-e.y*e.y*1.8))),iris=smoothstep(1.,1.35,slit)*smoothstep(.98,.7,rr);vec3 k=mix(vec3(1.,.13,.02),hot,fib*fib)*(.25+1.7*fib)*iris*(1.+2.4*look.y);k+=vec3(1.,.8,.5)*smoothstep(1.7,1.15,slit)*smoothstep(1.,1.12,slit)*(1.2+3.*look.y);
 k*=smoothstep(w,-w*2.,lid);k+=vec3(1.,.3,.08)*exp(-abs(lid)*60.)*(.6+look.y);float ribs=pow(.5+.5*sin((abs(e.y)-gap)*46.+3.*vn(e*6.)),6.);return k+step(0.,lid)*vec3(.11,.025,.03)*ribs*exp(-lid*3.)*min(1.,look.x);}
