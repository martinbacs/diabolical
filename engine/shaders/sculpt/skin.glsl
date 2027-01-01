// Surface paint shared by every sculpture.
void skin(vec3 p, vec3 n, float m, float ao, float cav, out vec3 a, out float g, out float e) {
  float f = fbm3(p * 6.0),
    f2 = fbm3(p * vec3(23.0, 7.0, 23.0)),
    d = smoothstep(0.75, 0.2, ao);
  e = 0.0;
  if (m < 1.5 || m > 5.5 && m < 6.5) {
    a = mix(hex(0x6f675a), hex(0xc9bea4), smoothstep(0.3, 0.7, f));
    a = mix(a, hex(0x3a2c28), smoothstep(0.5, 0.75, f2) * 0.6);
    a = mix(a, hex(0x2b0f10), d * 0.8);
    g = 0.42 + 0.3 * f2;
    if (m > 5.0) a *= 0.55;
  } else if (m < 2.5) {
    a = mix(hex(0x3c0d10), hex(0x8a2a24), f2);
    a = mix(a, hex(0xa88872), smoothstep(0.56, 0.72, f) * 0.5);
    a = mix(a, hex(0x160406), d);
    g = 0.85;
  } else if (m < 3.5) {
    a = mix(hex(0x0d0c10), hex(0x2b282e), f);
    a = mix(a, hex(0x4a1512), smoothstep(0.55, 0.7, f2) * 0.4);
    g = 0.95;
  } else if (m < 4.5) {
    a = mix(hex(0x5a3a22), hex(0xe6d8b4), smoothstep(0.2, 0.8, f + 0.25 * ao));
    g = 0.8;
  } else if (m < 5.5) {
    a = vec3(0.12, 0.01, 0.0);
    e = 1.0;
    g = 0.5;
  } else {
    a = mix(hex(0x471418), hex(0x7c3a34), f);
    float v = pow(1.0 - abs(2.0 * fbm3(p * 3.2) - 1.0), 10.0);
    a = mix(a, hex(0x12030a), v);
    e = 0.18 * (1.0 - v);
    g = 1.0;
  }
  a *= 1.0 + 0.35 * clamp(-cav, -0.6, 1.0);
  a *= mix(0.45, 1.0, ao);
}
