#include "./net.glsl"
// A knot of the net: a soft light, many pixels wide, so that it glides and never sparkles.
out vec2 vS;out vec3 vC;
void main(){int wide=int(ceil(uSize.x*uAt.z/uNet.x));vec2 a=floor(uAt.xy*uAt.z/uNet.x)+vec2(gl_InstanceID%wide,gl_InstanceID/wide);float r=h21(mod(a,971.)+17.1),gone;vec4 q=ride(knot(a),gone);vec2 s=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;float e=min(1.,q.w),size=(2.3+2.6*r*r+1.9*e)*2.;
 // Lies flat in the field, and so leans with it.
 vec4 c=uPV*vec4(q.x+s.x*size,q.y,q.z+s.y*size,1.);gl_Position=there(a)?c:vec4(2.,2.,2.,1.);float breath=.75+.25*sin(uT*(.5+.4*r)+r*40.);
 vS=s;vC=mix(vec3(.30,.50,1.),vec3(.70,.83,1.),smoothstep(.25,1.1,q.w))*(uNet.z*(.11+.13*r)*breath+uNet.w*.62*e*e)*dim(q.xz)*(1.-gone);}
