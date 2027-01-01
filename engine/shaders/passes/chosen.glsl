// The sky of the level he was picked for. It is glass. Night blue at first, and something in it that could be cloud; later it is a face, and it is looking in.
// uLook: how rotten the level is, how much of the face is there. uSun: where it looks, and how far its eyes are open.
float soft0(float a,float b,float x){return smoothstep(a,b,x);}
vec3 abyss(vec2 p){
 vec2 q=(p-uView.xy)/uView.w;float rot0=uLook.x,see=uLook.y,t=uT,f=fbm(q*vec2(1.1,2.1)+vec2(t*.012,0.)),g=fbm(q*vec2(2.3,4.6)+f*1.4-vec2(t*.02,0.)),low=soft0(.75,-.75,q.y);
 vec3 c=mix(uHazeOut*.75,uHazeIn*.34,low*low*(.55+.7*f));c+=uHazeIn*.16*soft0(.42,.75,g)*(.4+.6*low);
 // The face, a little to the left, as large as the sky. Lit from below: by what it is looking at.
 vec2 e=q-vec2(-.18,.28);e.x+=.02*sin(t*.23);e*=.92;float m=abs(e.x),skull=length(e*vec2(.95,.80)+vec2(0.,.05));
 float brow=exp(-pow((e.y-.27-.16*m+.5*m*m)*9.,2.))*soft0(.78,.5,m),cheek=exp(-dot((vec2(m,e.y)-vec2(.40,-.28))*vec2(3.2,5.),(vec2(m,e.y)-vec2(.40,-.28))*vec2(3.2,5.))),nose=exp(-pow(m*11.,2.))*soft0(.2,-.1,e.y)*soft0(-.36,-.2,e.y),rim=exp(-pow((skull-.74)*13.,2.)),jaw=exp(-pow((e.y+.62-.35*m*m)*9.,2.))*soft0(.42,.1,m);
 vec2 s=vec2(m-.285,e.y-.05);float pit=exp(-dot(s*vec2(5.2,6.4),s*vec2(5.2,6.4))*1.1),mouth=exp(-pow((e.y+.47-.10*m*m-.02*sin(m*60.))*26.,2.))*soft0(.34,.2,m);
 float shape=brow*.75+cheek*.8+nose*.6+rim*.30+jaw*.5;vec3 lit=mix(uHazeIn*1.15,vec3(.95,.55,.16),.28);c=mix(c,c*(.30+.25*f),see*soft0(.95,.55,skull)*.75);c+=lit*shape*(.55+.7*g)*.30*see;c*=1.-see*clamp(pit*1.05+mouth*.85,0.,.93);
 // Two lights, wet and far back, that go where he goes.
 vec2 eye=vec2(e.x-sign(e.x)*.285,e.y-.05)-vec2(uSun.x*.045,-.045+.04*uSun.y);float open=uSun.z,lidd=abs(eye.y)/max(.02,.042*open),glint=exp(-dot(eye*vec2(26.,30.),eye*vec2(26.,30.)))*soft0(1.3,.6,lidd)*step(.12,open),slit=soft0(.0045,.010,abs(eye.x));c+=vec3(1.,.64,.2)*glint*(.25+.75*slit)*(.10+1.15*see*see);
 // The glass itself: two long, still reflections.
 float w=q.x*.8+q.y*.55;c+=uHazeIn*.05*(soft0(.035,0.,abs(w-.72))+.6*soft0(.012,0.,abs(w-.80)));return c;}
vec3 gloom(vec2 p){vec2 q=(p-uView.xy)/uView.w;return mix(uHazeOut*.7,uHazeIn*.26,smoothstep(.9,-.7,q.y));}
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){vec3 n=vec3(g0.xy,sqrt(max(0.,1.-dot(g0.xy,g0.xy)))),l=normalize(vec3(-.42,.78,.46));float near=exp(min(0.,g0.z)*.006),d=max(0.,dot(n,l)),s=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),mix(10.,46.,gloss)),e=pow(1.-n.z,2.)*smoothstep(0.,.9,n.y);
 return mix(uHazeIn,vec3(.55,.52,.5),.45)*(al*d*1.25+s*gloss*.10+e*.10)*g2.y*(.3+.7*near)*(1.-step(.25,g2.x));}
