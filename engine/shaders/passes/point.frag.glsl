in vec2 vS;in vec3 vC;out vec4 o;void main(){float d=dot(vS,vS),k=max(0.,1.-d);o=vec4(vC*(k*k*.55+exp(-d*9.)*.75*k),0.);}
