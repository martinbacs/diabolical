// The giant's blood. It is molten: it burns where the air gets to it, and it was burning before it left him.
// What can hurt is told by its skin alone: a black line, then a rim that is almost white. Nothing that only burns in the background has that rim.
uniform vec3 uBlood;
// Cracks in the crust that floats on it. 0..1, thin and hard. They run slowly, and join up like cracks do.
float cracks(vec2 p,float T){p+=1.1*vec2(vn(p*1.3+3.),vn(p.yx*1.3+11.));float a=abs(vn(p+vec2(T*.12,-T*.3))-.5),b=abs(vn(p*2.3-vec2(T*.2,T*.35)+7.)-.5);return max(smoothstep(.07,.02,a),.6*smoothstep(.05,.015,b));}
// How hot it is under the crust. 0..1, slow.
float heat(vec2 p,float T){float n=fbm(p*.6+vec2(T*.12,-T*.3)),m=fbm(p*1.4+n*2.);return smoothstep(.35,.8,n*.6+m*.5);}
// h: how deep inside the shape. Below 0 nothing, 0 to .13 the skin, then flame-coloured, and a dark crust with cracks further in. p: in pixels of the sprite grid. T: seconds, already stepped.
vec4 blood(float h,vec2 p,float seed,float T){
 if(h<0.)return vec4(0);vec2 q=floor(p);float dz=bayer(q)-.5,wet=vn(q*.13+vec2(-T*.9,seed*17.+T*.4)),k=h+dz*.07;vec3 white=vec3(1.7,1.25,.55);
 if(h<.045)return vec4(.02,.002,0.,.92);if(h<.06+.1*wet)return vec4(mix(vec3(1.5,.62,.13),white,smoothstep(.35,.6,wet)),1.);
 // Then flame that darkens inwards, and only in the middle of something large the crust, with a few cracks in it.
 float hot=heat(q*.07+seed*31.,T),dark=smoothstep(.2,1.05,k+(hot-.5)*-.5),c=cracks(q*.05+seed*13.,T);vec3 body=mix(uBlood*(1.15+.4*wet),uBlood*vec3(.62,.36,.3),smoothstep(0.,.45,dark));body=mix(body,vec3(.075,.01,.006),smoothstep(.4,.95,dark));return vec4(body+uBlood*c*(.1+.7*hot)*dark*dark,1.);}
