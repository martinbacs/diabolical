// The giant's blood: a hole into deep space with a sick light round its edge. Needs noise.glsl.
uniform vec3 uBlood;
// h: how deep inside the shape. Below 0 nothing, 0 to .3 the edge that glows, above that black with cold stars. p: in pixels of the sprite grid. T: seconds, already stepped.
vec4 blood(float h,vec2 p,float seed,float T){
 if(h<0.)return vec4(0);vec2 q=floor(p);float dz=bayer(q)-.5,n=vn(q*.07+vec2(seed*31.,T*.25)),wet=vn(q*.13+vec2(-T*.9,seed*17.+T*.4)),k=h+dz*.07;vec3 pale=mix(uBlood,vec3(1.),.35);
 if(h<.045)return vec4(uBlood*.03,.9);if(h<.13)return vec4(mix(uBlood*.55,pale*2.3,smoothstep(.35,.75,wet)),1.);if(k<.24)return vec4(uBlood*(.2+.35*wet),1.);if(k<.42)return vec4(uBlood*(.05+.09*wet),1.);
 // the light of its skin runs over it in slow folds; under that there is nothing, very far down
 float s=h21(q+floor(seed*97.)),fold=abs(vn(q*.055+vec2(T*.5,seed*9.-T*.35))-.5);vec3 c=vec3(.003,.003,.008)+mix(vec3(.06,.014,.11),uBlood*.05,n)*smoothstep(.42,.85,n);if(fold<.03)c+=uBlood*(.16+.3*step(fold,.012));
 if(s>.976)c+=mix(vec3(.45,.6,1.),vec3(1.,.95,.85),fract(s*91.))*(.25+1.5*fract(s*373.))*(.55+.45*sin(T*(2.+5.*fract(s*57.))+s*80.));return vec4(c,1.);}
