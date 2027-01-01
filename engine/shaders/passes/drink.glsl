#include "../common/lit.glsl"
// The heart is beaten and drinks. All light in its chest runs to it through its vessels, from the walls inwards, until only the flesh itself glows, lit from within, with the skull dark inside it.
// Then it beats once. The beat leaves it as light and blood, out through the vessels and round the ribs of the whole chest, and throws him with it. Later it beats and beats, and is only seen while it does.
// uAt: the heart. uK: how dark, how bright inside, how far the last beat has come (under 0: none), 1 when nothing may move. uM: how hard its vessels run inwards, how strong that beat is, units of the stage per unit there, how much light it gives the room.
void main(){
 vec2 p=uView.xy+(uv*2.-1.)*uView.zw,d=p-uAt;float r=length(d),Z=max(uM.z,.05),R=r/Z;vec2 n=d/max(r,1.);Spot s=spot(uv);vec3 c=texture(uC,uv).rgb;
 float flesh=step(.5,s.boss)*step(s.boss,1.5),rope=step(1.5,s.boss),I=uK.y;
 // The dark comes in from the walls.
 float far=mix(620.,30.,uK.x),shut=uK.x<=0.?0.:smoothstep(far-90.,far+40.,R+30.*(vn(n*3.+R*.01)-.5))*min(1.,uK.x*4.);
 float keep=mix(1.,s.he>.5?.62:.045,max(shut,uK.x*uK.x));
 // Lit through: thin flesh lets most of it out, bone and folds stay dark. Under the skin its own small vessels.
 float thin=pow(1.-s.n.z,1.3),folds=smoothstep(.15,.75,s.ao),web=pow(1.-abs(2.*vn(p/Z*.09+3.*vn(p/Z*.05))-1.),5.);
 vec3 in_=mix(uHot*vec3(1.,.45,.4),mix(uHot,PALE,.4),clamp(I*exp(-R/34.),0.,1.))*flesh*I*((.05+thin*folds*.9+.75*web*folds)*mix(.25,1.,s.al.r*3.)+.5*smoothstep(.45,.1,s.ao)*exp(-R/40.))*exp(-R/80.)*1.5;
 // Gulps on their way in.
 float gulp=pow(.5+.5*sin(R*.055+uT*17.),9.),round_=.25+.75*s.n.z;vec3 run=uHot*rope*uM.x*round_*(.05+1.5*gulp)*(.35+2.*s.al.r);
 // The beat on its way out, as light inside the vessels and on every rib it passes. It has no edge of its own: only what it falls on shows it.
 float e=uK.z-R+46.*(vn(p/Z*.03)-.5),front=uK.z<0.?0.:smoothstep(-60.,20.,e)*exp(-max(e,0.)/(60.+.1*uK.z)),lam=.15+.85*max(0.,dot(s.n,normalize(vec3(-n,.45))));
 vec3 beat=mix(uHot,PALE,.3*exp(-max(e,0.)/26.))*front*uM.y*(s.al*lam*(.1+.9*s.ao)*15.*(1.-s.sky)*(1.-.8*flesh)+rope*round_*(.3+1.2*s.al.r))*(s.he>.5?.25:1.);
 // What light it gives the room, with him in its way.
 float T=1.,j=h21(floor(p/.7));if(s.he<.5&&uM.w>.01)for(int k=0;k<18;k++){float q=r*(float(k)+j)/18.;if(q>r-3.)break;T*=1.-.5*step(.5,textureLod(uH0,at(uAt+n*q),0.).a);}
 vec3 room=s.al*mix(uHot,PALE,.35*exp(-R/90.))*lamp(s,p,vec3(uAt,60.*Z),260.*Z)*T*uM.w*11.*(1.-.55*flesh)*(s.he>.5?.35:1.);
 vec3 air=uHot*T*(uM.w*.07+I*.03)*exp(-R/95.)*(.5+vn(p*.03+vec2(0.,uT*.4)));
 o=vec4(c*mix(keep,max(keep,.5),flesh*step(.5,s.em)*min(1.,I))+in_+run+beat+room+air*(s.he>.5?.3:1.),1.);
}
