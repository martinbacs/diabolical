in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float k=exp(-dot(q,q)*3.)-.04;if(k<0.)discard;o=vec4(vC.rgb*k,k*.12);}
