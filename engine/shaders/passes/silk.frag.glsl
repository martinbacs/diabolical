in float vL;in float vS;in vec3 vC;out vec4 o;void main(){o=vec4(vC*vL*smoothstep(1.,.25,abs(vS)*.62),0.);}
