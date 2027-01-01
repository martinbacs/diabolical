// The light of what burns (blazecast.glsl), laid on the surfaces. What can hurt is never lit or darkened by it. uDim: how much of the other light steps back.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW1,uW2,uS0,uS1,uS2,uH0,uLit,uAir;uniform float uDim;
void main(){
 vec4 C=texture(uC,uv);float s=texture(uS0,uv).a,he=step(.5,texture(uH0,uv).a),be=step(.5,s)*(1.-he),keen=be*clamp(s-1.,0.,1.);vec3 al;vec2 E;float here=1.;
 if(he>.5){al=vec3(.5);E=vec2(0.,1.);}else if(be>.5){al=texture(uS1,uv).rgb;E=texture(uS2,uv).xy;}else{al=texture(uW1,uv).rgb;E=texture(uW2,uv).xy;here=step(.5,texture(uW0,uv).a);}
 float hot=smoothstep(.2,.5,E.x),keep=1.-uDim*(he>.5?0.:be>.5?.6:1.)*(1.-keen)*(1.-hot);
 vec3 c=C.rgb*keep+al*al*texture(uLit,uv).rgb*(.15+.85*E.y)*here*(1.-keen)*(1.-.6*hot)*(he>.5?1.5:be>.5?1.9:5.)+texture(uAir,uv).rgb*.036*(1.-.8*max(he,keen))*(be>.5?.45:1.);
 o=vec4(c,C.a);}
