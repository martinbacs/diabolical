in vec2 vS;in vec3 vC;out vec4 o;void main(){o=vec4(vC*smoothstep(1.,.2,abs(vS.x)*.6),0.);}
