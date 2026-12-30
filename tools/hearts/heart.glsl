#version 300 es
// The hero's life: a machine heart. Two plates of black steel bolted around a cell of cold light, with the pipes still on.
// uBeat 0..1 swells it, uBreak 0..1 tears it open and puts it out.
precision highp float; out vec4 o; uniform vec2 uCell, uAt; uniform float uBeat, uBreak;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ball(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 xx=pa*l2-ba*y;float x2=dot(xx,xx),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float ring(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float pipe(vec3 p,vec3 a,vec3 b,float r){vec3 d=b-a;float l=length(d);d/=l;vec3 q=p-a;float y=clamp(dot(q,d),0.,l);return length(q-d*y)-r-.022*smoothstep(.2,.6,sin(y*46.));}
// Into the frame of the left or right half.
vec3 side(vec3 p,float e){p.x-=e*(.035+.03*uBeat+.2*uBreak);p.y+=uBreak*(e<0.?.05:.2);p.xy=rot(e*-.3*uBreak)*p.xy;return p;}
// The seams between plates, 0..1: three gills across the lobe and one down its flank. Light leaks out of them.
float seam(vec3 q,float e){vec2 c=q.xy-vec2(e*.40,.30);float r=length(c*vec2(1.,1.15)+vec2(e*.34,.42)),g=0.;for(int i=0;i<3;i++)g=max(g,1.-smoothstep(.018,.05,abs(r-.62-float(i)*.135)));g*=smoothstep(-.12,.0,c.y+.02)*smoothstep(.33,.2,abs(c.x));
  return max(g,(1.-smoothstep(.014,.045,abs(q.x*e-.17+.30*q.y+.02*sin(q.y*30.))))*smoothstep(-.22,-.32,q.y));}
// Distance and material: 1 plate, 2 pipe, 3 light, 4 dark inside, 5 bright metal.
vec2 join(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){
  float s=1.+.055*uBeat;p/=s;vec2 d=vec2(9.,0.);
  for(int i=0;i<2;i++){float e=i==0?-1.:1.;vec3 q=side(p,e);
    float body=ball(q,vec3(e*.37,.27,0.),vec3(e*.03,-.86,0.),.47,.09),zig=.06*(abs(fract(q.y*2.6)-.5)*4.-1.);body=max(body,-(q.x*e-.045-zig*e*.7));
    // Hammered flat into facets, like armour, and cut by its seams.
    body=max(body,dot(q-vec3(e*.40,.30,0.),normalize(vec3(e*.35,.45,.9)))-.335);body=max(body,dot(q-vec3(e*.40,.30,0.),normalize(vec3(e*.95,-.25,.55)))-.37);body=max(body,dot(q,normalize(vec3(e*.25,-.3,.9)))-.315);body+=.05*seam(q,e);
    body=max(body,-(length(q.xy-vec2(0.,.06))-.27));d=join(d,vec2(body,1.));
    for(int k=0;k<3;k++){vec3 b=k==0?vec3(e*.66,.5,.22):k==1?vec3(e*.60,.0,.25):vec3(e*.22,-.52,.2);d=join(d,vec2(length(q-b)-.055,5.));}
    // Thorns along the outer edge, and a blade under the point.
    d=join(d,vec2(ball(q,vec3(e*.72,.40,0.),vec3(e*1.0,.66,-.02),.11,.012),5.));d=join(d,vec2(ball(q,vec3(e*.70,.08,0.),vec3(e*.99,.13,-.02),.10,.012),5.));d=join(d,vec2(ball(q,vec3(e*.52,-.24,0.),vec3(e*.76,-.32,-.02),.09,.012),5.));d=join(d,vec2(ball(q,vec3(e*.06,-.72,0.),vec3(e*.03,-1.08,0.),.09,.01),5.));
    // A claw at the bottom of each half holds the cell in.
    d=join(d,vec2(ball(q,vec3(e*.42,-.22,.36),vec3(e*.13,-.28,.42),.075,.03),5.));
  }
  float fall=uBreak*.3;vec3 c=p-vec3(0.,.06-fall*.1,.3);
  d=join(d,vec2(ring(c,.25,.055),uBreak>.5?1.:5.));d=join(d,vec2(length(vec3(c.xy,c.z*1.6+.02))-.2*(1.-.35*uBreak),3.));
  float bars=max(abs(abs(c.x)-.085)-.018,max(length(c.xy)-.24,abs(c.z-.1)-.05));if(uBreak<.6)d=join(d,vec2(bars,5.));
  d=join(d,vec2(ball(p,vec3(0.,.2,-.06),vec3(0.,-.7,-.06),.3,.05),4.));
  vec3 u=p;u.y-=uBreak*.03;d=join(d,vec2(pipe(u,vec3(-.16,.55,-.05),vec3(-.2,1.02,-.05),.115),2.));d=join(d,vec2(pipe(u,vec3(-.2,.98,-.05),vec3(.3,1.06-.1*uBreak,-.05),.1),2.));d=join(d,vec2(pipe(u,vec3(.42,.6,-.02),vec3(.62,1.,-.02),.09),2.));d=join(d,vec2(pipe(u,vec3(-.52,.55,0.),vec3(-.74,.86,0.),.075),2.));
  d.x*=s*.8;return d;}
vec3 nor(vec3 p){vec2 e=vec2(.004,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
void main(){
  vec4 sum=vec4(0.);const int A=4;
  for(int i=0;i<A*A;i++){vec2 f=(floor(gl_FragCoord.xy-uAt)+(vec2(i%A,i/A)+.5)/float(A))/uCell;vec2 v=(f-.5)*2.;v.x*=uCell.x/uCell.y;v*=1.22;v.y+=.04;
    vec3 p=vec3(v,2.),r=vec3(0.,0.,-1.);p.xz=rot(-.22)*p.xz;r.xz=rot(-.22)*r.xz;p.yz=rot(.1)*p.yz;r.yz=rot(.1)*r.yz;float t=0.,m=0.,near=9.;
    for(int k=0;k<110;k++){vec2 d=map(p+r*t);near=min(near,d.x);if(d.x<.002){m=d.y;break;}t+=d.x;if(t>4.)break;}
    float live=(1.-uBreak);live*=live;vec3 cy=vec3(.16,.78,1.),c=vec3(0.);float a=0.;
    if(m>0.){a=1.;vec3 q=p+r*t,n=nor(q),V=-r;float ao=1.;for(int k=1;k<5;k++){float h=float(k)*.06;ao-=(h-map(q+n*h).x)*1.5/float(k);}ao=clamp(ao,.1,1.);
      vec3 base=m<1.5?vec3(.032,.042,.058):m<2.5?vec3(.03,.032,.042):m<4.5?vec3(.012):vec3(.13,.155,.19);
      vec3 L=normalize(vec3(-.55,.8,.62)),R=normalize(vec3(.9,-.1,.25));vec3 H=normalize(L+V);
      c=base*(.35+1.9*max(dot(n,L),0.))*ao+vec3(.75,.9,1.)*pow(max(dot(n,H),0.),40.)*(m<4.5?.5:1.)*ao*(1.-.55*uBreak)+vec3(.85,.1,.22)*pow(max(dot(n,R),0.),2.)*.34*ao+vec3(.2,.36,.46)*pow(1.-max(dot(n,V),0.),3.)*.4;
      if(m<1.5){float e=side(q,-1.).x<0.&&q.x<0.?-1.:1.;c+=cy*seam(side(q/(1.+.055*uBeat),e),e)*live*(.55+.8*uBeat);}
      vec3 g=q-vec3(0.,.06,.42);c+=cy*live*(.10+.16*uBeat)/(.06+dot(g,g)*2.6)*ao*(m<4.5&&m>3.5?2.2:.42);
      if(m>2.5&&m<3.5){float e=max(dot(n,V),0.);c=mix(cy*(1.1+.9*uBeat),vec3(.95,1.,1.),pow(e,5.)*(.65+.35*uBeat))*live+vec3(.045,.05,.06)*(1.-live)*(1.+2.*e);}
      c=pow(clamp(c,0.,1.),vec3(.4545*1.12));
    }
    sum+=vec4(c*a,a);}
  o=sum/float(A*A);if(o.a>.42)o=vec4(o.rgb/o.a,1.);else o=vec4(0.);
}
