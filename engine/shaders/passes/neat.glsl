#include "../common/noise.glsl"
// Today's picture, touched up: the place is left exactly as it is, and he, the creatures and the things that matter get clean surfaces, a dark line round them and light along their upper edges.
// Drawn once for each of his pixels, not for each of the screen's, since it looks around a lot; neaten.glsl lays it over the picture. Alpha 1: rgb is the clean colour. Alpha 0: the place stays, times r plus g.
// uC is the finished lit picture; its alpha says where the nearest thing is not covered by growth in front.
in vec2 uv;out vec4 o;uniform sampler2D uC,uW0,uW2,uS0,uS2,uH0,uH2;uniform vec2 uRes,uGrid;uniform float uK,uGround;uniform vec4 uView;uniform int uScene;
bool big(vec4 w){return w.a>1.004&&w.a<2.5;}
ivec2 at(vec2 c){return ivec2((c+.5)/uGrid*uRes);}
// 0 the place, 2 a creature or a thing, 3 he.
int who(vec2 c){ivec2 I=at(c);if(any(lessThan(I,ivec2(0)))||any(greaterThanEqual(I,ivec2(uRes))))return -1;if(texelFetch(uC,I,0).a<.5&&uScene==0)return 0;if(texelFetch(uH0,I,0).a>.5)return 3;vec4 w=texelFetch(uW0,I,0);if(w.a>2.5||uScene==1&&big(w))return 2;if(texelFetch(uS0,I,0).a>.5&&!(w.z>10.&&w.a>.5))return 2;return 0;}
bool inW(ivec2 I){return texelFetch(uW0,I,0).a>1.004;}
vec4 g0(int k,ivec2 I){return k==3?texelFetch(uH0,I,0):inW(I)?texelFetch(uW0,I,0):texelFetch(uS0,I,0);}
vec4 g2(int k,ivec2 I){return k==3?texelFetch(uH2,I,0):inW(I)?texelFetch(uW2,I,0):texelFetch(uS2,I,0);}
void main(){
 vec2 c=floor(uv*uGrid);ivec2 I=at(c);int k=who(c);
 if(k<=0){
  float line=0.,near=0.,m=1.,add=0.;for(int i=0;i<4;i++){if(who(c+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0))>1)line=1.;}
  if(line<.5)for(int i=0;i<12;i++){float a=float(i)*2.4,r=2.+float(i)*.55;if(who(c+floor(vec2(cos(a),sin(a))*r+.5))>1)near+=1./12.;}
  // The edge he stands on catches the light.
  vec4 w=texelFetch(uW0,I,0);if(k==0&&texelFetch(uC,I,0).a<.5&&w.a>.5&&w.z>-10.&&texelFetch(uW0,at(c+vec2(0,1)),0).z<w.z-8.&&line<.5){m=1.+1.1*uK;add=.006*uK;}
  float q=1.-uK*.42*min(1.,near*2.);// what is right behind them is a little quieter
  q*=mix(1.,.05,uK*line);o=vec4(m*q,add*q,0,0);
 }else{
  vec4 a=g0(k,I),e=g2(k,I);int h=int(e.z*8.+.5);bool giant=k==2&&inW(I)&&texelFetch(uW0,I,0).a<2.5,large=giant||k==2&&!inW(I)&&(h==0||h==5||h==6);vec3 L=vec3(0);vec2 n=vec2(0);float ao=0.,w=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=c+vec2(x,y);if(who(q)!=k)continue;ivec2 J=at(q);vec4 t=g0(k,J);if(abs(t.z-a.z)>6.)continue;float m=x==0&&y==0?2.:1.;vec3 l=texelFetch(uC,J,0).rgb;L+=l/(1.+lum(l))*m;n+=t.xy*m;ao+=g2(k,J).y*m;w+=m;}
  L/=w;L/=max(.05,1.-lum(L));n/=w;ao/=w;vec3 N=normalize(vec3(n*1.2,sqrt(max(.04,1.-dot(n,n)))));float d=dot(N,normalize(vec3(-.42,.78,.46)));
  float top=0.,fold=0.;for(int i=0;i<4;i++){vec2 q=c+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);int j=who(q);if(j<0)continue;if(i==2&&j<k)top=1.;if(j==k&&g0(k,at(q)).z-a.z>4.)fold=1.;if(j>k)fold=1.;}
  // Light and shade follow the big shapes, in a few clean steps, in the colours it already has.
  vec3 own=texelFetch(uC,I,0).rgb;bool slab=k==2&&!inW(I)&&h==5,small=k==2&&!large;L=mix(L,own,k==3?.85:small?.6:.35);float sh=(giant?.50:.42)+(giant?1.15:1.3)*smoothstep(-.3,.95,d)*(.4+.6*ao);vec3 s=L*sh*(k==3?1.02:giant?1.6:slab?1.9:large?1.45:1.22);s=mix(vec3(lum(s)),s,1.12);float l=pow(lum(s)+1e-5,1./2.2),st=k==3?12.:large?11.:9.,f=(floor(l*st)+.5)/st;s*=pow(mix(l,f,giant?.0:large?.35:k==3?.3:.5)/l,2.2);
  if(top>.5&&d>-.1)s=s*1.7+L*.25+vec3(.010,.011,.013);if(fold>.5)s*=giant?.45:.22;
  // What burns keeps its own light.
  float hot=smoothstep(.22,.4,e.x);s=mix(s,own*(h==6&&k==2&&!inW(I)?.45+1.1*smoothstep(-.1,.9,d):1.12),hot);
  o=vec4(s,1);
 }
}
