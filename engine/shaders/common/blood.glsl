// The giant's blood. It is a window more than a liquid: black, very deep, and the cold stars in it stand still in the picture while the blood moves over them.
// Only its skin shines, in the danger colour of the place, thin and hard, so that its outline can be read against any sky.
uniform vec3 uBlood;
// Stars seen through it. p is a place in the picture, in stage units. 0..1, already in hard dots.
float stars(vec2 p,float T){float s=0.;for(int i=0;i<2;i++){float c=i==0?9.:5.;vec2 q=p/c+float(i)*37.3,g=floor(q);vec2 r=h22(g+3.1);if(r.x<(i==0?.4:.72))continue;vec2 d=abs((fract(q)-.2-.6*h22(g+9.7))*c);float w=i==0?.5:.34,m=.55+.45*sin(T*(.7+2.*r.y)+r.y*40.);float dotted=step(max(d.x,d.y),w),ray=i==0&&r.x>.86?step(min(d.x,d.y),.34)*step(max(d.x,d.y),1.9)*.55:0.;s=max(s,max(dotted,ray)*m*(i==0?1.:.55));}return s;}
// Slow light far down in it.
float nebula(vec2 p,float T){float n=fbm(p*.021+vec2(T*.03,-T*.02)),m=fbm(p*.05+n*2.);return smoothstep(.45,.85,n*.6+m*.5);}
// h: how deep inside the shape this pixel is. Under 0 nothing, up to .3 the shining skin, above that the deep. Not multiplied by alpha.
vec4 blood(float h,vec2 p,float seed,float T){
 if(h<0.)return vec4(0.);vec3 deep=vec3(.0015,.002,.006)+mix(vec3(.012,.006,.05),uBlood*.05,.35)*nebula(p+seed*50.,T);
 float s=stars(p,T);vec3 c=deep+mix(vec3(.75,.85,1.),uBlood,.35)*s*1.5*smoothstep(.3,.5,h);
 float skin=smoothstep(.34,.2,h);c=mix(c,uBlood*1.5,skin);c+=(vec3(1.)+uBlood)*.55*smoothstep(.16,.1,h)*step(.03,h);c+=uBlood*.16*smoothstep(.75,.3,h);return vec4(c,1.);}
