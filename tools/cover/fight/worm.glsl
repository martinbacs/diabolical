// The one that comes out of the ground: a throat on a neck, four jaws that open like a flower of teeth.
#include "../../../engine/shaders/sculpt/kit.glsl"
uniform vec4 B[24];
uniform mat3 uHeadM;
uniform float uSeed, uJaw;
uniform vec3 uSkinA, uSkinB, uHornC, uEyeC;
vec2 bow(vec3 p, vec3 A, vec3 C, vec3 D) {
  float best = 1e9,
    at = 0.0;
  for (int i = 0; i < 10; i++) {
    float t0 = float(i) / 10.0,
      t1 = float(i + 1) / 10.0;
    vec3 a = mix(mix(A, C, t0), mix(C, D, t0), t0),
      b = mix(mix(A, C, t1), mix(C, D, t1), t1),
      ba = b - a;
    float h = clamp(dot(p - a, ba) / dot(ba, ba), 0.0, 1.0),
      d = length(p - a - ba * h);
    if (d < best) {
      best = d;
      at = mix(t0, t1, h);
    }
  }
  return vec2(best, at);
}
vec2 map(vec3 p) {
  vec2 v = bow(p, B[0].xyz, B[1].xyz, B[2].xyz);
  float seg = v.y * 15.0,
    f = fract(seg);
  float r0 = mix(1.5, 1.0, v.y) * (1.0 + 0.14 * sqrt(f) - 0.05);
  vec2 r = vec2((v.x - r0) * 0.6, 1);
  // the mouth: z runs out of it
  vec3 q = uHeadM * (p - B[2].xyz);
  float a = atan(q.y, q.x),
    l = length(q.xy);
  vec2 h = vec2(1e3, 1);
  if (length(q - vec3(0, 0, 0.8)) < 5.6) {
    float n = 4.0,
      w = 6.2831853 / n,
      c = floor(a / w + 0.5) * w;
    vec2 u = vec2(cos(c), sin(c));
    // one jaw, folded open: y runs along it
    vec3 j = vec3(dot(q.xy, vec2(-u.y, u.x)), dot(q.xy, u) - 0.95, q.z - 0.3);
    float A = uJaw,
      cs = cos(A),
      sn = sin(A);
    vec3 k = vec3(j.x, cs * j.z + sn * j.y, cs * j.y - sn * j.z);
    float wide = mix(0.95, 0.1, smoothstep(0.0, 3.0, k.y));
    k.z += 0.1 * k.y * k.y;
    float sh = ell(vec3(k.x, k.y - 1.3, k.z + 0.05), vec3(1.0, 1.95, 0.5));
    float sk = smax(sh, -(k.z + 0.16 + 0.12 * k.x * k.x) * -1.0 - 0.1, 0.08);
    h = vec2(sk + 0.03 * sin(k.y * 12.0), 1);
    h = U(h, vec2(smax(sh + 0.06, -(k.z + 0.3), 0.08), 4));
    h = U(h, vec2(cone(k, vec3(0, 2.9, 0.1), vec3(0, 4.1, -0.5), 0.26, 0.02), 2));
    for (int i = 0; i < 6; i++) {
      float y = 0.3 + 0.45 * float(i),
        x = 0.84 * sqrt(max(0.0, 1.0 - pow((y - 1.3) / 1.95, 2.0)));
      vec3 t = vec3(x, y, -0.12);
      h = U(h, vec2(cone(vec3(abs(k.x), k.yz), t, t + vec3(0.02, 0.1, -0.75 + 0.06 * float(i)), 0.11, 0.01), 3));
    }
    // the throat with its rings of teeth
    float th = max(abs(l - 1.0 - 0.1 * sin(q.z * 9.0)) - 0.14, abs(q.z + 0.1) - 0.8);
    h = U(h, vec2(th * 0.7, 4));
    for (int i = 0; i < 2; i++) {
      float N = 13.0,
        ww = 6.2831853 / N,
        cc = (floor(a / ww + 0.5 * float(i)) + 0.5 * (1.0 - float(i))) * ww + (i == 1 ? 0.0 : 0.0);
      vec2 uu = vec2(cos(cc), sin(cc));
      vec3 t = vec3(uu * 0.95, 0.45 - 0.5 * float(i));
      h = U(h, vec2(cone(q, t, vec3(uu * 0.45, 0.75 - 0.5 * float(i)), 0.1, 0.01), 3));
    }
  }
  r = SU(r, h, 0.15);
  // thorns along the neck
  float N = 7.0,
    id = floor(seg);
  vec3 c0 = mix(mix(B[0].xyz, B[1].xyz, v.y), mix(B[1].xyz, B[2].xyz, v.y), v.y),
    o = normalize(p - c0);
  float side = dot(o, normalize(B[3].xyz));
  r.x -= 0.5 * pow(max(0.0, side), 14.0) * smoothstep(0.35, 1.0, f) * 0.5;
  r.x -= 0.04 * (fbm3(p * 3.0) - 0.5);
  return r;
}
vec3 colour(vec3 p, vec3 n, float m, float cav, out float g, out float e) {
  float f = fbm3(p * 1.3 + uSeed),
    f2 = fbm3(p * 5.0);
  e = 0.0;
  g = 0.55;
  if (m < 1.5) return mix(uSkinA, uSkinB, smoothstep(0.3, 0.7, f - 0.35 * cav)) * (0.7 + 0.6 * f2);
  if (m < 2.5) return uHornC;
  if (m < 3.5) {
    g = 0.75;
    return hex(0xf0e2b8);
  }
  g = 0.85;
  return mix(hex(0x6a0a18), hex(0xe0505a), f2);
}
#include "march.glsl"
