// The giant's blood. It is a window more than a liquid: black, very deep, and the cold stars in it stand still in the picture while the blood moves over them.
// Only its skin shines, in the danger colour of the place, thin and hard, so that its outline can be read against any sky.
uniform vec3 uBlood;
// Stars seen through it. p is a place in the picture, in stage units. 0..1, already in hard dots.
float stars(vec2 p,float T){float s=0.;for(int i=0;i<2;i++){float c=i==0?9.:5.;vec2 q=p/c+float(i)*37.3,g=floor(q);vec2 r=h22(g+3.1);if(r.x<(i==0?.4:.72))continue;vec2 d=abs((fract(q)-.2-.6*h22(g+9.7))*c);float w=i==0?.5:.34,m=.55+.45*sin(T*(.7+2.*r.y)+r.y*40.);float dotted=step(max(d.x,d.y),w),ray=i==0&&r.x>.86?step(min(d.x,d.y),.34)*step(max(d.x,d.y),1.9)*.55:0.;s=max(s,max(dotted,ray)*m*(i==0?1.:.55));}return s;}
// Slow light far down in it.
float nebula(vec2 p,float T){float n=fbm(p*.021+vec2(T*.03,-T*.02)),m=fbm(p*.05+n*2.);return smoothstep(.45,.85,n*.6+m*.5);}
// h: how deep inside the shape. Below 0 nothing, 0 to .3 the edge that glows, above that black with cold stars. p: in pixels of the sprite grid. T: seconds, already stepped.
vec4 blood(float h,vec2 p,float seed,float T){
 if(h<0.)return vec4(0);vec2 q=floor(p);float dz=bayer(q)-.5,n=vn(q*.07+vec2(seed*31.,T*.25)),wet=vn(q*.13+vec2(-T*.9,seed*17.+T*.4)),k=h+dz*.07;vec3 pale=mix(uBlood,vec3(1.),.35);
 if(h<.045)return vec4(uBlood*.03,.9);if(h<.13)return vec4(mix(uBlood*.55,pale*2.3,smoothstep(.35,.75,wet)),1.);if(k<.24)return vec4(uBlood*(.2+.35*wet),1.);if(k<.42)return vec4(uBlood*(.05+.09*wet),1.);
 // the light of its skin runs over it in slow folds; under that there is nothing, very far down
 float s=h21(q+floor(seed*97.)),fold=abs(vn(q*.055+vec2(T*.5,seed*9.-T*.35))-.5);vec3 c=vec3(.003,.003,.008)+mix(vec3(.06,.014,.11),uBlood*.05,n)*smoothstep(.42,.85,n);if(fold<.03)c+=uBlood*(.16+.3*step(fold,.012));
 if(s>.976)c+=mix(vec3(.45,.6,1.),vec3(1.,.95,.85),fract(s*91.))*(.25+1.5*fract(s*373.))*(.55+.45*sin(T*(2.+5.*fract(s*57.))+s*80.));return vec4(c,1.);}
