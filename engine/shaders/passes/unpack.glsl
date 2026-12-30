// Sorts one carving file into surface buffers. The file's four pictures: normal+coverage, depth+gloss / colour, glow+hollows+flow.
uniform sampler2D uP;uniform vec2 uSize;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
void main(){ivec2 i=ivec2(gl_FragCoord.xy),s=ivec2(uSize);vec4 a=texelFetch(uP,i,0),b=texelFetch(uP,i+ivec2(s.x,0),0),c=texelFetch(uP,i+ivec2(0,s.y),0),d=texelFetch(uP,i+s,0);
 float on=step(.5,a.b);vec2 z=floor(b.rg*255.+.5);o0=vec4((a.rg*255.-128.)/127.,(z.x*256.+z.y)/65535.*1400.-1200.,1.)*on;o1=vec4(c.rgb,b.b)*on;o2=vec4(d.r,d.g,0.,d.b)*on;}
