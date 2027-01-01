// Live surface detail, added on top of a baked sculpture. l is a point on the sculpture; cell is one texel there.
uniform float uSurf, uOrg, uCx, uTexRes, uLT;
float pores(vec2 p) {
  float a = 0.5,
    s = 0.0;
  int n = int(1.0 + uCx * 5.0);
  for (int i = 0; i < n; i++) {
    float v = vn(p);
    s += a * (i > 0 ? abs(v * 2.0 - 1.0) : v);
    p =
      mat2(
         0.8,  0.6,
        -0.6,  0.8
      ) *
        p *
        2.07 +
      3.1;
    a *= 0.55;
  }
  return s;
}
vec2 texel(vec2 l, float scale) {
  float c = 216.0 / uTexRes / scale;
  return uTexRes > 1079.0
    ? l
    : (floor(l / c) + 0.5) * c;
}
void living(vec2 l, inout vec4 n, inout vec4 mat, inout vec4 misc) {
  if (misc.x > 0.9) return; // light sources keep their own surface
  if (uSurf > 0.0) {
    vec2 q = l * 13.0;
    float h = pores(q),
      e = 0.09;
    vec2 g = vec2(pores(q + vec2(e, 0)), pores(q + vec2(0, e))) - h;
    n.xy -= g * uSurf * 3.2;
    mat.rgb *= 1.0 + (h - 0.5) * uSurf * 0.8;
    mat.a = clamp(mat.a + (h - 0.5) * uSurf * 0.5, 0.0, 1.0);
  }
  if (uOrg > 0.0) {
    vec2 w = l * 2.2 + vec2(vn(l * 3.0 + uLT * 0.05), vn(l * 3.0 + 9.0 - uLT * 0.04)) * 1.4;
    float a = vn(w * 2.0),
      b = vn(w * 5.3 + 4.0);
    float v = pow(1.0 - abs(a * 2.0 - 1.0), 9.0) + 0.6 * pow(1.0 - abs(b * 2.0 - 1.0), 12.0) * uCx * 2.0;
    v = min(v, 1.0);
    float swell = 0.7 + 0.3 * sin(uLT * 1.7 + a * 9.0);
    float mem = smoothstep(0.35, 0.7, vn(l * 1.1 + 20.0));
    mat.rgb = mix(mat.rgb, mat.rgb * vec3(1.12, 0.62, 0.6) + vec3(0.07, 0.0, 0.012), mem * uOrg * 0.8);
    mat.rgb *= 1.0 - v * uOrg * 0.6 * swell;
    mat.a = clamp(mat.a + uOrg * 0.35 * mem, 0.0, 1.0);
    n.xy += (vec2(a, b) - 0.5) * v * uOrg * 0.8;
  }
}
