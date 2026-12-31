// The cloth: one point of light for each cell, and a dark skin between them that hides what is behind a fold.
uniform sampler2D uMap;uniform mat4 uPV;uniform vec4 uAt;uniform vec4 uHero;uniform vec2 uSize;uniform float uDots,uPx,uFar;
out vec4 vM;out vec3 vN;out vec2 vP;out float vEdge,vS;
float hi(ivec2 c){return texelFetch(uMap,clamp(c,ivec2(0),ivec2(uSize)-1),0).x;}
void main(){int w=int(uSize.x);ivec2 c=ivec2(gl_VertexID%w,gl_VertexID/w);vM=texelFetch(uMap,c,0);
 vec2 g=vec2(hi(c+ivec2(1,0))-hi(c-ivec2(1,0)),hi(c+ivec2(0,1))-hi(c-ivec2(0,1)))/(2.*uAt.z);vN=normalize(vec3(-g.x,1.,-g.y));
 // The net is drawn together where it is lifted: that is all one sees of a wave.
 vec2 q=(vec2(c)+uAt.xy+.5)*uAt.z-g*.9*uAt.z*uDots;vP=q;vec2 e=vec2(c)/uSize;e=min(e,1.-e);vEdge=smoothstep(0.,.12,min(e.x,e.y));
 gl_Position=uPV*vec4(q.x,vM.x+.6*uDots,q.y,1.);float lift=clamp(length(g)*.7+vM.y,0.,1.);vS=max(1.,uPx/gl_Position.w*(.95+.75*lift+.5*vM.z));gl_PointSize=vS+1.;gl_Position.z-=.0012*uDots*gl_Position.w;}
