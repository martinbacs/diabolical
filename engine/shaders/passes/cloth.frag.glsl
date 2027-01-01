// The field is not drawn. What is drawn is the light that comes through it: bent where it moves, gathered into soft threads where it is folded, and nothing at all where it is at rest.
in vec2 vP,vQ;out vec4 o;uniform sampler2D uStill,uLens,uBelow,uFlow;uniform float uT;uniform vec4 uHero,uAt,uBurst;uniform vec2 uSize;uniform vec3 uRose,uBack;uniform vec2 uRest;
void main(){vec4 m=texture(uStill,vQ),l=texture(uLens,vQ);vec2 g=l.xy;float bend=length(g),far=length(vP-uHero.xy),near=exp(-far*far/3400.);
 float hole=smoothstep(-3.,-15.,m.x),torn=smoothstep(.3,.8,m.w);vec2 e=min(vQ,1.-vQ);float edge=smoothstep(0.,.13,min(e.x,e.y));
 vec2 off=-g*13./(1.+.30*bend)/(uSize*uAt.z);vec4 fl=texture(uFlow,vQ);
 // What lies below is dragged along by the current, and sways a little even where nothing happens.
 off-=(fl.xy*.085+2.4*vec2(sin(vP.y*.021+uT*.55)+sin(vP.x*.013-uT*.31),cos(vP.x*.019-uT*.47)))/(uSize*uAt.z);vec3 c=vec3(texture(uBelow,vQ+off*1.10).r,texture(uBelow,vQ+off).g,texture(uBelow,vQ+off*.90).b);
 vec3 n=normalize(vec3(-g.x,1.6,-g.y));float key=max(0.,dot(n,normalize(vec3(-.55,.5,-.55)))),sheen=smoothstep(.05,1.1,bend);
 // Threads of light, cold where they are faint and white where they meet.
 float w0=.10+.65*l.w,tw=max(w0,fwidth(l.z)*.9),th=tw/(abs(l.z)+tw);th*=th*smoothstep(.02,.16,l.w)*min(1.,w0/tw+.35);float back=exp(-far*far/90000.);vec3 pearl=mix(vec3(.30,.48,1.),vec3(1.,.95,.92),smoothstep(.25,1.,th));
 float lit=th*(.13+.42*th*th)*smoothstep(.02,.5,bend+.25*abs(m.y))*(.35+.65*back)*smoothstep(3.,1.2,bend)+sheen*pow(key,10.)*.05;
 // Long waves that only breathe: where two of them cancel it stays dark.
 float y=m.y*m.y;c+=vec3(.010,.021,.050)*y*back*1.3;
 // The glow a blow leaves behind, soft and blue, until the current has carried it off.
 c+=vec3(.004,.008,.026)*fl.z*fl.z/(1.+fl.z*fl.z)*1.3*back;
 c+=pearl*lit*(1.-torn)+vec3(.0015,.013,.017)*near;
 // The softer pictures: what nothing stands on steps back, and bright threads give up some of their light.
 c*=1.-uRest.x*.35*(1.-near)-uRest.y*.15;
 // The ridge: a wall of clear glass. Its flanks throw the light aside, and the one colour that hurts burns in its edge.
 float up=smoothstep(.5,20.,m.x),r=clamp(m.z,0.,1.),face=max(0.,dot(n,normalize(vec3(-uBack.x,.55,-uBack.z)))),turn=1.-n.y;
 float flank=up*smoothstep(.02,.22,turn);c*=1.+1.6*flank;c+=(vec3(.030,.040,.090)*(.25+face*face)+vec3(.20,.24,.38)*pow(key,5.))*flank+uRose*.16*up*up*up;
 c=mix(c,c*.5+uRose*(.10+.45*r),smoothstep(.04,.5,r)*.9);c+=uRose*.95*smoothstep(.34,.80,r)+vec3(1.,.80,.84)*smoothstep(.52,1.,r)*.7;
 // One great light under the skin, when a form breaks out of another. Everything between it and the eye is black against it.
 if(uBurst.w>0.){float d=length(vP-uBurst.xy),in1=smoothstep(uBurst.z,uBurst.z*.72,d),lip=exp(-pow((d-uBurst.z*.9)/16.,2.)),web=smoothstep(.0,.05,dot(c,vec3(.33)));c+=vec3(1.,.90,.88)*uBurst.w*(in1*(.50+.35*web+.5*exp(-d*d/9000.))+.8*lip)+uRose*.25*uBurst.w*exp(-max(0.,d-uBurst.z)/40.)*(1.-in1);}
 c*=1.-.97*hole*(1.-.75*min(1.,uBurst.w));o=vec4(c*edge,1.);}
