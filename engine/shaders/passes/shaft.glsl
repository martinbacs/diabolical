// Outside the shaft: one dull light high up in the dark, and slow cloud. It stands still on the screen while the shaft tips over
// in front of it, so the eye always has something to hold on to. All light in the shaft comes from there too, so its walls
// change as they turn, and nothing else does.
vec3 abyss(vec2 p){vec2 q=(p-uView.xy)/uView.w;float f=fbm(q*1.3+vec2(uT*.012,0.)),g=fbm(vec2(q.x*2.6+f*1.5,q.y*1.2-uT*.01)),up=smoothstep(-1.1,1.2,q.y);
 vec3 c=mix(uHazeOut*.5,uHazeIn*.42,up*up*(.35+.9*f));c+=uHazeIn*.55*exp(-3.2*length((q-vec2(.25,.62))*vec2(.8,1.25)))*(.5+g);return c*(.5+.75*smoothstep(.3,.75,g));}
vec3 gloom(vec2 p){vec2 q=(p-uView.xy)/uView.w;return mix(uHazeOut*.35,uHazeIn*.13,smoothstep(-1.,1.2,q.y));}
vec3 burn(vec4 g0,vec3 al,vec4 g2,float gloss,float open,vec2 p){vec3 n=vec3(g0.xy,sqrt(max(0.,1.-dot(g0.xy,g0.xy)))),l=normalize(vec3(.28,.86,.42));float near=exp(min(0.,g0.z)*.012),d=max(0.,dot(n,l)),s=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),mix(10.,46.,gloss)),e=pow(1.-n.z,2.)*smoothstep(-.2,.9,n.y);
 return uHazeIn*(al*d*1.5+s*gloss*.16+e*.2)*g2.y*(.35+.65*near)*(1.-step(.25,g2.x));}
