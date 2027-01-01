// The second half of drawing a 3D creature in the hero's hand (engine/renderer/Ink.ts). It comes in with one point per cell of his grid; here it gets what a drawn figure has:
// no lone cells, a few clear tones instead of a smooth run, and a line where one part stands in front of another. uC: colour, and how far away (0: nothing there). uI.g: leave this alone, it burns.
uniform sampler2D uC,uI;uniform vec4 uInk;/* how many tones, how strictly, how dark the line between two parts, how light the one around it */uniform vec3 uLine;out vec4 o;
vec3 eye(vec3 c){return sqrt(min(c,vec3(1.)));}
vec4 at(ivec2 p){return texelFetch(uC,clamp(p,ivec2(0),textureSize(uC,0)-1),0);}
float far(vec4 a,vec4 b){vec3 d=eye(a.rgb)-eye(b.rgb);return dot(d,d)+(a.a>0.&&b.a>0.?0.:.5);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=at(p);o=a;if(a.a<=0.)return;float keep=texelFetch(uI,p,0).g;
 vec4 n[9];for(int i=0;i<9;i++)n[i]=at(p+ivec2(i%3-1,i/3-1));
 // A cell that fits none of those around it takes the colour of the one that fits them best.
 if(keep<.5){float mine=0.,best=1e9;int w=4;for(int i=0;i<9;i++)mine+=far(a,n[i]);for(int i=0;i<9;i++)if(i!=4&&n[i].a>0.){float s=0.;for(int j=0;j<9;j++)s+=far(n[i],n[j]);if(s<best){best=s;w=i;}}if(mine>best*1.5+.012)o.rgb=n[w].rgb;
  vec3 c=eye(o.rgb);float v=max(c.r,max(c.g,c.b)),t=pow(max(floor(pow(v,.6)*uInk.x+.5),.5)/uInk.x,1.667);/* more steps in the dark, where most of it is */c*=mix(1.,t/max(v,.001),uInk.y);o.rgb=c*c;}
 // Its edge: dim light against what lies behind it all, dark between its own parts.
 float out_=0.,part=0.;for(int i=1;i<9;i+=2){if(n[i].a<=0.)out_=1.;else if(n[i].a>a.a+9.)part=1.;}
 if(keep<.5){if(out_>.5)o.rgb=mix(o.rgb,max(o.rgb,uLine),uInk.w);else if(part>.5)o.rgb*=1.-uInk.z;}
}
