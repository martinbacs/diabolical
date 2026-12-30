// Live surface detail, added on top of a baked sculpture. l is a point on the sculpture; cell is one texel there.
uniform float uSurf,uOrg,uCx,uTexRes,uLT;
float pores(vec2 p){float a=.5,s=0.;int n=int(1.+uCx*5.);for(int i=0;i<n;i++){float v=vn(p);s+=a*(i>0?abs(v*2.-1.):v);p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;a*=.55;}return s;}
vec2 texel(vec2 l,float scale){float c=216./uTexRes/scale;return uTexRes>1079.?l:(floor(l/c)+.5)*c;}
void living(vec2 l,inout vec4 n,inout vec4 mat,inout vec4 misc){
 if(misc.x>.9)return; // light sources keep their own surface
 if(uSurf>0.){vec2 q=l*13.;float h=pores(q),e=.09;vec2 g=vec2(pores(q+vec2(e,0)),pores(q+vec2(0,e)))-h;n.xy-=g*uSurf*3.2;mat.rgb*=1.+(h-.5)*uSurf*.8;mat.a=clamp(mat.a+(h-.5)*uSurf*.5,0.,1.);}
 if(uOrg>0.){vec2 w=l*2.2+vec2(vn(l*3.+uLT*.05),vn(l*3.+9.-uLT*.04))*1.4;float a=vn(w*2.),b=vn(w*5.3+4.);float v=pow(1.-abs(a*2.-1.),9.)+.6*pow(1.-abs(b*2.-1.),12.)*uCx*2.;v=min(v,1.);float swell=.7+.3*sin(uLT*1.7+a*9.);
  float mem=smoothstep(.35,.7,vn(l*1.1+20.));mat.rgb=mix(mat.rgb,mat.rgb*vec3(1.12,.62,.6)+vec3(.07,0.,.012),mem*uOrg*.8);mat.rgb*=1.-v*uOrg*.6*swell;mat.a=clamp(mat.a+uOrg*.35*mem,0.,1.);n.xy+=(vec2(a,b)-.5)*v*uOrg*.8;}
}
