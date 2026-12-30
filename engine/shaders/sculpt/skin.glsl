// Surface paint shared by every sculpture.
void skin(vec3 p,vec3 n,float m,float ao,float cav,out vec3 a,out float g,out float e){
 float f=fbm3(p*6.),f2=fbm3(p*vec3(23.,7.,23.)),d=smoothstep(.75,.2,ao); e=0.;
 if(m<1.5||m>5.5&&m<6.5){a=mix(hex(0x6f675a),hex(0xc9bea4),smoothstep(.3,.7,f));a=mix(a,hex(0x3a2c28),smoothstep(.5,.75,f2)*.6);a=mix(a,hex(0x2b0f10),d*.8);g=.42+.3*f2;if(m>5.)a*=.55;}
 else if(m<2.5){a=mix(hex(0x3c0d10),hex(0x8a2a24),f2);a=mix(a,hex(0xa88872),smoothstep(.56,.72,f)*.5);a=mix(a,hex(0x160406),d);g=.85;}
 else if(m<3.5){a=mix(hex(0x0d0c10),hex(0x2b282e),f);a=mix(a,hex(0x4a1512),smoothstep(.55,.7,f2)*.4);g=.95;}
 else if(m<4.5){a=mix(hex(0x5a3a22),hex(0xe6d8b4),smoothstep(.2,.8,f+.25*ao));g=.8;}
 else if(m<5.5){a=vec3(.12,.01,.0);e=1.;g=.5;}
 else {a=mix(hex(0x471418),hex(0x7c3a34),f);float v=pow(1.-abs(2.*fbm3(p*3.2)-1.),10.);a=mix(a,hex(0x12030a),v);e=.18*(1.-v);g=1.;}
 a*=1.+.35*clamp(-cav,-.6,1.); a*=mix(.45,1.,ao);
}
