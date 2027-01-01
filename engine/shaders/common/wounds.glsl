// Torn flesh, on top of a finished surface. Under the bone he is meat, and under the meat something is awake.
uniform sampler2D uWound;uniform float uTorn;uniform vec2 uGaze,uDown;
float torn0(vec2 l){return textureLod(uWound,(l-uBox.xy)/uBox.zw*.5+.5,0.).r;}
float torn1(vec2 l){float w=torn0(l);return w<.004?0.:clamp(w+(vn(l*12.)*.6+vn(l*27.)*.4-.5)*.34*smoothstep(0.,.22,w)*(1.-smoothstep(.8,.96,w)),0.,1.);}
// to: turns a direction on the sculpture into one on the stage
void wounds(vec2 l,mat2 to,inout vec4 n,inout vec4 mat,inout vec4 misc){
 float w=torn1(l),run=0.;
 // blood runs down from every wound, in threads
 float col=vn(vec2(dot(l,vec2(uDown.y,-uDown.x))*22.,3.));for(int i=1;i<5;i++){float f=float(i);run=max(run,smoothstep(.12,.4,torn0(l-uDown*f*.085))*smoothstep(.34+.1*f,.5+.1*f,col));}
 run*=(1.-smoothstep(.05,.2,w))*step(misc.x,.5);mat.rgb=mix(mat.rgb,vec3(.42,.03,.06),run*.85);mat.a=max(mat.a,run*.95);
 if(w<=.02)return;
 const float e=.03;vec2 g=vec2(torn1(l+vec2(e,0)),torn1(l+vec2(0,e)))-w;float rim=smoothstep(.02,.12,w)*(1.-smoothstep(.14,.24,w)),meat=smoothstep(.13,.2,w),deep=smoothstep(.5,.6,w);
 vec2 q=l*vec2(1.,.55)+.12*vec2(vn(l*4.),vn(l*4.+7.));float fib=vn(rot(.6)*q*vec2(46.,8.)),fat=smoothstep(.62,.8,vn(l*9.+3.));
 vec3 flesh=mix(vec3(.36,.05,.09),vec3(.74,.17,.2),fib);flesh=mix(flesh,vec3(.84,.62,.5),fat*.5*(1.-deep));
 // his hands are only stripped, to pale wet bone, so a blow is as easy to see as ever
 if(uTorn>1.){flesh=mix(vec3(.94,.88,.74),vec3(.62,.16,.17),smoothstep(.55,.8,fib)*.8+fat*.2);deep=0.;}
 vec3 c=mix(mat.rgb*mix(vec3(1),vec3(.5,.32,.34),rim),flesh,meat);float gloss=mix(mat.a,.8,meat);vec2 bump=(vec2(fib)-.5)*.5*meat;
 if(deep>0.){ // eyes, packed like roe, all turned to him
  vec2 s=(l+.07*vec2(vn(l*3.),vn(l*3.+5.)))*rot(.5)*5.6,id=floor(s),f=fract(s);float near=9.;vec2 at=vec2(0),who=vec2(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),h=h22(id+o),r=o+.5+(h-.5)*.85-f;float d=length(r)-.22*h21(id+o+3.);if(d<near){near=d;at=-r;who=id+o;}}
  float h=h21(who+3.),beat=fract(uLT*(.11+.1*h)+h*7.),lid=smoothstep(0.,.03,beat)*(1.-smoothstep(.95,1.,beat)),R=.26+.24*h,d=length(at)/R;vec2 see=normalize(uGaze-l+1e-4)*rot(.5)*.42;
  float ball=1.-smoothstep(.88,1.,d),slit=1.-smoothstep(lid*sqrt(max(0.,1.-at.x*at.x/(R*R)))-.12,lid*sqrt(max(0.,1.-at.x*at.x/(R*R))),abs(at.y)/R),open=ball*slit*lid;float i=length(at/R-see);
  vec3 eye=mix(vec3(.95,.9,.74),vec3(.6,.16,.22),smoothstep(.45,1.1,d+.3*vn(at*30.+who)));eye=mix(eye,mix(vec3(.7,.62,.86),vec3(.24,.12,.36),smoothstep(.2,.46,i)),1.-smoothstep(.42,.5,i));eye=mix(eye,vec3(.02),1.-smoothstep(.17,.24,i));
  vec3 bed=mix(vec3(.2,.04,.13),vec3(.46,.13,.24),ball);c=mix(c,mix(bed,eye,open),deep);bump=mix(bump,rot(.5)*at/R*ball*.75,deep);gloss=mix(gloss,1.,deep);misc.y=mix(misc.y,mix(.35,1.,ball),deep);
 }
 float k=max(meat,rim*.6);n.xy=mix(n.xy,n.xy*.35,meat)+to*(g/e*.16+bump);float len=length(n.xy);if(len>.97)n.xy*=.97/len;n.z-=w*9.;
 mat=vec4(c,gloss);misc.y*=1.-.45*rim;misc.x*=1.-.6*k;
}
