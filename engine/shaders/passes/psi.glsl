// How a thing looks while nobody has decided it: a cloud of single dots, thick where it is likelier to be and thin in its hollows, so its shape can still be guessed, with waves running through it. Material 0 tells the light to leave it alone.
uniform float uSolid,uCell,uTime,uFades,uHint;uniform vec4 uCopy,uGaze;
/** The waves of two sources a little apart. Where they cancel there is nothing at all. x: how likely, y: the phase. */
vec2 psi(vec3 w,float t){vec2 q=w.xy+w.z*vec2(.31,.17);float a=length(q-uModel[3].xy-vec2(-19.,46.))*.36-t*2.1,b=length(q-uModel[3].xy-vec2(23.,-30.))*.36-t*2.1+uCopy.w*1.7;vec2 s=vec2(cos(a)+cos(b),sin(a)+sin(b))*.5;return vec2(dot(s,s),atan(s.y,s.x)/6.2832);}
/** How far each spot has become real: it starts where you look and spreads along a torn edge. Settled above .1. */ float torn(){return uSolid*1.12-.6*clamp(length(vW.xy-uGaze.xy)/uGaze.w,0.,1.)-.4*vn3(vW*.13);}
/** Draws what is not settled yet. No way out in the middle: the compiler that Windows browsers use fails on that. */
void ghost(float f){
 vec2 cell=floor(gl_FragCoord.xy/uCell);vec3 n=normalize(vN),v=normalize(uEye-vW);
 float edge=smoothstep(.045,.0,abs(f-.075))*smoothstep(.0,.12,uSolid)*smoothstep(1.,.9,uSolid)*(1.-uFades),rim=pow(1.-abs(dot(n,v)),1.7);
 vec2 w=psi(vW,uTime);float h=h21(cell+uCopy.w*37.),beat=h21(cell*1.7+floor(uTime*(2.5+3.*h)+h*9.)),like=(.02+(.62*pow(max(0.,dot(n,normalize(vec3(-.35,.75,.55)))),1.6)+.16)*(.3+.7*w.x)+.9*rim*(.35+.65*w.x))*vAO*(uCopy.w==0.?1.5:.45);
 // A hint: the passing crests of its wave light slices of it, nothing more.
 if(uHint>0.)like*=uHint*pow(.5+.5*sin(vW.x*.419-uTime*5.),2.)*3.6;
 like=min(like,.58);// never so dense that it could pass for ground
 if(edge<.5+.4*h&&beat>like)discard;
 // Its colour is the phase of the wave: violet, ash, a sick rose. Never fire, never the hero's cyan.
 vec3 c=mix(vec3(.2,.1,.62),vec3(.6,.55,.72),smoothstep(.1,.9,w.x));c=mix(c,vec3(.6,.2,.5),pow(.5+.5*cos(6.2832*w.y),4.)*.6);c=mix(c*(.22+.5*rim+.3*w.x*w.x),vec3(1.,.96,.88),max(edge*.5,step(.96,h)*step(beat,.1)*.6));
 float far=(uFar+dot(vW-uEye,uCamera[2]))*uUnit;vec3 e=n*uCamera;
 o0=vec4(e.xy*.9,far<0.?-170.*log(1.-far/170.):min(far,95.),1);o1=vec4(sqrt(clamp(c,0.,1.)),0.);o2=vec4(0.,1.,0.,edge);}
