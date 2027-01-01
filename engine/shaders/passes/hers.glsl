// Her web, as a rule and not as a drawing: how far a point is from the nearest strand, where on the strand that is, and which way it runs there. Uneven spokes, rings that sag inwards between them, and holes.
uniform vec4 uWeb;/* hub x, z; seconds since her blow, 0 before it; how bright the web is */
const float SPOKES=17.;
float spoke(float i){return i+(h11(mod(i,SPOKES)*3.7+1.3)-.5)*.62;}
float strand(vec2 q,float seed,out vec2 to,out vec2 way){q+=vec2(vn(q*.011+seed)-.5,vn(q*.011+seed+31.)-.5)*min(34.,length(q)*.22);float r=max(length(q),.001),a=fract(atan(q.y,q.x)/6.2831853+1.)*SPOKES,i=floor(a);if(a<spoke(i))i-=1.;else if(a>=spoke(i+1.))i+=1.;
 float A=spoke(i),B=spoke(i+1.),u=clamp((a-A)/(B-A),0.,1.),near=u<.5?A:B,t=near*6.2831853/SPOKES;vec2 dir=vec2(cos(t),sin(t));float al=dot(q,dir),ds=abs(q.x*dir.y-q.y*dir.x);to=dir*al-q;way=dir;
 float dip=1.-.24*4.*u*(1.-u),k=pow(r/dip/24.,.80),best=1e5;for(float j=max(1.,floor(k)-0.);j<=floor(k)+1.;j++){float id=mod(i,SPOKES)+seed*7.;if(h21(vec2(id,j+.5))<.16)continue;float R=j+(h11(j+seed)-.5)*.5+(h21(vec2(id,j))-.5)*.12,rr=24.*pow(R,1.25)*dip,d=abs(rr-r);if(d<best){best=d;if(d<ds){to=q/r*(rr-r);float s=.24*4.*(1.-2.*u)/dip*SPOKES/(6.2831853*(B-A));way=normalize(vec2(-q.y,q.x)/r-q/r*s);}}}
 return min(ds,best);}
// How far the field has become hers here: her blow runs out from under her, and what it has passed comes to rest in another order.
float since(vec2 p){return uWeb.z-length(p-uWeb.xy)/250.;}
float hers(float t){return smoothstep(.15,2.1,t);}
