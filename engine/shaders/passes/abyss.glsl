// The sky over the giants: a black sun, a storm that turns around it, and a sea of cloud with no ground under it. d: which way we look, in the world.
uniform mat3 uSkyCam;uniform vec4 uSkyLens;uniform vec3 uSun;
vec3 abyss(vec2 p){
 vec2 s=(p-uView.xy)/uView.zw;vec3 d=normalize(uSkyCam*vec3(s*uSkyLens.xy,-1.));float up=d.y,t=uT;
 vec3 sx=normalize(cross(vec3(0,1,0),uSun)),sy=cross(uSun,sx);vec2 q=vec2(dot(d,sx),dot(d,sy));float ang=acos(clamp(dot(d,uSun),-1.,1.)),g=atan(q.y,q.x),R=uSkyLens.w;
 // Storm: rings of cloud dragged round the sun, slower further out.
 float turn=t*.05/(.35+ang)+2.4*exp(-ang*1.6);vec2 h=vec2(cos(g+turn),sin(g+turn))*ang;float a=fbm(h*3.2+vec2(t*.01,0.)),b=fbm(h*7.5+a*2.6-vec2(0.,t*.015)),m=a*.6+b*.5;
 float near=exp(-ang*2.1),band=smoothstep(.38,.85,m);vec3 c=mix(uHazeOut*.5,uHazeIn*.24,near)*(.06+.95*band*band);c+=mix(uVeinA,uVeinB,a)*pow(.5+.5*sin(m*26.+t*.3),6.)*.05*smoothstep(.2,1.,ang);
 // Crown of fire, eaten by the dark in front of it.
 float ray=fbm(vec2(g*2.6,t*.06))+.5*fbm(vec2(g*9.,t*.11-ang*2.)),x=ang-R;c+=uHazeIn*(exp(-max(x,0.)*mix(26.,7.,smoothstep(.35,1.1,ray)))*(.16+1.15*ray*ray)*.9+exp(-abs(x)*150.)*2.6);c*=smoothstep(-.006,.004,x);
 // The sea of cloud.
 float low=smoothstep(.05,-.1,up);if(low>0.){float D=1./max(.06,-up+.06);vec2 w=vec2(dot(d,sx),dot(d,cross(sx,vec3(0,1,0))))*D;w+=uSkyLens.z*.0004;float e=fbm(w*.8+t*.012),f=fbm(w*2.3+e*2.-t*.02),glint=pow(max(0.,dot(normalize(vec2(d.x,d.z)),normalize(uSun.xz))),6.);vec3 k=mix(uHazeOut*.2,uSmokeC*.42,smoothstep(.35,.8,f*.7+e*.4))+uHazeIn*.38*glint*smoothstep(.45,.75,f)*exp(up*3.);float fl=step(.965,vn(vec2(floor(t*7.),3.)))*smoothstep(.5,.9,fbm(w*.35+floor(t*.7)*5.));k+=uVeinB*fl*.6;c=mix(c,k,low*smoothstep(R*.9,R*1.2,ang));}
 return c;}
// The colour of the air in front of the giant: the same sky without the sun, or it would shine through him.
vec3 gloom(vec2 p){vec2 s=(p-uView.xy)/uView.zw;vec3 d=normalize(uSkyCam*vec3(s*uSkyLens.xy,-1.));float ang=acos(clamp(dot(d,uSun),-1.,1.));return mix(uHazeOut*.45,uHazeIn*.2,exp(-ang*2.2))*(.55+.45*smoothstep(-.4,.1,d.y));}
