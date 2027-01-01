#include "../common/noise.glsl"
// The field is not drawn. What is drawn is the light that comes through it: bent where it moves, gathered into soft threads where it is folded, and nothing at all where it is at rest.
in vec2 vP,vQ;out vec4 o;uniform sampler2D uStill,uLens,uBelow,uFlow;uniform float uT;uniform vec4 uHero,uAt,uBurst,uFeet[4],uStrand[4],uTaut[4];uniform float uLeak,uEmber,uHush;uniform vec2 uSize;uniform vec3 uRose,uBack;uniform vec2 uRest;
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
 // One great light where it stands, when a form breaks out of another. Its legs stand in the way of it and throw long shadows; before that it only gets out between them.
 if(uBurst.w+uLeak>0.){vec2 q=vP-uBurst.xy;float d=length(q),S=1.;for(int i=0;i<4;i++)for(int j=0;j<2;j++){vec2 F=(j==0?uFeet[i].xy:uFeet[i].zw)-uBurst.xy;float L=max(length(F),1.),along=dot(q,F)/L,off=abs(q.x*F.y-q.y*F.x)/L,w=1.2+3.4*max(along,0.)/L;S*=1.-.86*smoothstep(w*1.35,w*.6,off)*smoothstep(L*.35,L*.7,along);}
  float in1=smoothstep(uBurst.z,uBurst.z*.72,d),lip=exp(-pow((d-uBurst.z*.9)/16.,2.)),web=smoothstep(.0,.05,dot(c,vec3(.33)));vec3 cold=mix(vec3(.62,.52,.86),vec3(1.,.93,.90),exp(-d*d/16000.)),hot=mix(vec3(1.,.13,.07),vec3(1.,.84,.70),exp(-d*d/14000.)*smoothstep(.16,.5,uBurst.w)),tint=mix(cold,hot,uEmber);
  c+=tint*uBurst.w*(in1*(mix(.16,.50,uEmber)+.35*web+mix(1.1,.5,uEmber)*exp(-d*d/mix(16000.,9000.,uEmber)))*S+.8*lip)+uRose*.25*uBurst.w*exp(-max(0.,d-uBurst.z)/40.)*(1.-in1);
  if(uLeak>0.){vec2 e1=q/max(d,1.);float gap=vn(e1*2.3+vec2(uT*.35,7.))*.65+vn(e1*6.1-vec2(3.,uT*.8))*.35,ray=smoothstep(.74-.34*uLeak,.86-.24*uLeak,gap);c+=mix(vec3(.95,.05,.03),vec3(1.,.80,.62),exp(-d/34.))*uLeak*S*(ray*exp(-d/105.)*1.5+.5*exp(-d*d/500.));}}
 c*=1.-.97*hole*(1.-.75*min(1.,uBurst.w));c*=1.-.72*uHush*(1.-.6*near);
 // The strands of its web. They tremble before they tear.
 for(int i=0;i<4;i++){vec4 A=uStrand[i],Q=uTaut[i];if(Q.x<=0.)continue;vec2 D=A.zw-A.xy;float L=max(length(D),1.);D/=L;vec2 q=vP-A.xy;float u=dot(q,D),s=q.x*D.y-q.y*D.x,in1=smoothstep(0.,12.,u)*smoothstep(L,L-12.,u),b=Q.z*sin(u*.11-uT*46.)*sin(3.14159*clamp(u/L,0.,1.)),d=abs(s-b*(1.-Q.y)),w=max(.7,fwidth(s)*.8);
  c+=in1*Q.x*(mix(vec3(.62,.66,.95)*.75,vec3(1.,.86,.88),Q.y)*w/(d*d/w+w)+uRose*(.05*exp(-d/7.)*(1.-Q.y)+Q.y*(1.1*smoothstep(10.,4.,d)+.5*exp(-d/10.)))+vec3(1.,.8,.84)*Q.y*smoothstep(5.,1.,d));}
 o=vec4(c*edge,1.);}
