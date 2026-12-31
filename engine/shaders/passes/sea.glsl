// A sea of waves up to the horizon, drawn as single lines, each hiding what lies behind it. Where its waves add up it stands in towers; where they cancel it lies flat.
// uSwells: where, how high, how broad, how far along it is to being decided (0..1). uShore: from, to, how much of the sea is there, the time of its last breath (0 none).
uniform sampler2D uW0,uH0;uniform vec4 uView,uSwells[5],uShore,uGaze;uniform vec3 uEye,uRight,uUp,uBack;uniform vec2 uRes;uniform float uT,uGrid,uLens,uFar,uUnit;out vec4 o;
float height(float x,float z){
 float back=clamp(-z*.0022,0.,1.6),h=(.7+7.*back)*(sin(x*.052+uT*1.1+z*.021)+.7*sin(x*.031-uT*.8-z*.034)+.4*sin(x*.113+uT*1.9+z*.05))*uShore.z;
 for(int i=0;i<5;i++){vec4 s=uSwells[i];if(s.y<.3)continue;float d=x-s.x,r=sqrt(d*d+z*z*.35),e=exp(-r*r/(s.z*s.z));h+=s.y*e*(.74+.26*cos(r*.34-uT*7.))+s.y*.1*exp(-r*.011)*cos(r*.17-uT*6.);}
 return h-3.;}
void main(){
 vec2 g=vec2(floor(uGrid*uRes.x/uRes.y),uGrid),uv=(floor(gl_FragCoord.xy/uRes*g)+.5)/g,P=uView.xy+(uv*2.-1.)*uView.zw;float px=2.*uView.w/uGrid,k=uLens/108.;
 vec3 dir=-uBack+uRight*P.x*k+uUp*(P.y-108.)*k;float solid=texture(uW0,uv).z,hero=texture(uH0,uv).a;vec4 c=vec4(0);
 for(int i=0;i<34;i++){
  float f=float(i),z=i<5?72.-f*18.:-14.*pow(1.135,f-5.)*(f-4.)*.62,t=(z-uEye.z)/dir.z;if(t<4.)continue;vec3 w=uEye+dir*t;
  float deep=(uFar-t)*uUnit,at=deep<0.?-170.*log(1.-deep/170.):min(deep,95.);if(solid>at+1.5)break;if(hero>.5&&z<=0.)break;
  float room=60.+max(0.,-z)*1.1,edge=smoothstep(uShore.x-room*step(z,-20.),uShore.x+30.,w.x)*smoothstep(uShore.y+room*step(z,-20.),uShore.y-30.,w.x);if(edge<.02)continue;
  float unit=px*t*k,h=height(w.x,z),h2=height(w.x+unit,z),slope=(h2-h)/unit,d=(w.y-h)/unit/sqrt(1.+slope*slope*.8);
  if(d<.75){
   float line=smoothstep(.9,.25,abs(d)),tall=clamp((h+3.)/62.,0.,1.),hot=0.,look=0.;for(int j=0;j<5;j++){vec4 s=uSwells[j];float n=exp(-(w.x-s.x)*(w.x-s.x)/(s.z*s.z*1.6))*exp(-z*z/9000.);hot=max(hot,s.w*n);}
   look=smoothstep(uGaze.w,0.,length(vec3(w.x,w.y,z*.5)-vec3(uGaze.xy,0.)));float far=exp(z*.0021);
   vec3 v=mix(vec3(.12,.07,.42),vec3(.5,.45,.85),far*(.35+.65*tall));v=mix(v,vec3(.75,.25,.6),.45*tall*(.5+.5*sin(w.x*.05+f)));v=mix(v,vec3(1.,.96,.9),clamp(tall*tall*.7+hot+look*.6,0.,1.));
   vec3 water=vec3(.007,.005,.02)+v*.036*exp(min(0.,d)*.09)*(.4+tall+look);float a=hero>.5?line*.8:1.;
   c=vec4(mix(water,v*(.28+.5*far+1.1*tall+hot+.6*look),line)*edge*a,edge*a);break;}
 }
 o=c;}
