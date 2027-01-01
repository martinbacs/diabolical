#include "light.glsl"
// A man eats spaghetti, the way a computer once imagined it. Two carved moments melt into each other, features drift,
// and strands go where strands do not go.
in vec2 uv;
out vec4 o;
uniform sampler2D uA0, uA1, uA2, uB0, uB1, uB2, uF0, uF1, uF2, uP0, uP1, uP2;
uniform vec4 uManB, uFB, uPB, uMan, uFork, uPlate;
uniform vec2 uView, uMouth;
uniform float uT, uMix, uSlurp;
vec2 flow(vec2 l, float s) {
  return vec2(vn(l * s + vec2(uT * 1.3, 3.0)), vn(l * s + vec2(8.0, -uT * 1.2))) - 0.5;
}
vec3 strand(vec3 c, vec2 v, float w) {
  float e = v.x / w;
  if (abs(e) > 1.0) return c;
  vec3 N = vec3(e, 0.25 * sin(v.y * 0.35), sqrt(1.0 - e * e));
  return vec3(0.9, 0.56, 0.2) * (0.22 + 0.95 * max(0.0, dot(N, normalize(vec3(-0.5, 0.5, 0.6))))) +
  vec3(1.0, 0.9, 0.7) * pow(max(0.0, dot(normalize(N), normalize(vec3(-0.25, 0.3, 0.9)))), 30.0) * 0.5;
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * uView;
  p += flow(p * 0.012, 1.0) * 7.0;
  vec4 n, m, x;
  // a restaurant, more or less
  vec2 q = p * 0.011 + flow(p * 0.008 + 3.0, 1.0) * 0.5;
  vec3 c = mix(vec3(0.05, 0.018, 0.012), vec3(0.2, 0.075, 0.03), fbm(q * 1.6 + uT * 0.1));
  for (int i = 0; i < 9; i++) {
    float f = float(i);
    vec2 a = vec2(-210.0 + 52.0 * f + 9.0 * sin(uT * 0.8 + f * 2.0), 62.0 + 34.0 * sin(f * 2.3));
    float d = length((p - a) * vec2(1.0, 0.9 + 0.3 * sin(f + uT)));
    c +=
      mix(vec3(1.0, 0.55, 0.18), vec3(1.0, 0.8, 0.5), h11(f)) *
      (0.34 * smoothstep(15.0 + 8.0 * h11(f + 4.0), 9.0, d) + 0.12 * exp(-d * 0.045));
  }
  // table
  if (p.y < -82.0) {
    vec2 t = vec2(p.x / (140.0 + (-82.0 - p.y) * 1.6) * 7.0, -(p.y + 82.0) * 0.09);
    t += flow(t, 1.3) * 0.35;
    c =
      mix(vec3(0.55, 0.03, 0.025), vec3(0.75, 0.68, 0.58), step(0.5, fract(t.x)) * 0.5 + step(0.5, fract(t.y)) * 0.5) *
      (0.45 + 0.004 * (p.x + 120.0) * 0.3);
  }
  vec2 h = local(p, uMan);
  float busy = uMix * (1.0 - uMix) * 4.0;
  vec2 w = flow(h, 2.2) * (0.045 + 0.2 * busy) + flow(h + 5.0, 6.0) * 0.022;
  // a third ear of light, a drifting jaw: the lower face slides on its own
  w.x += 0.05 * sin(uT * 4.0 + h.y * 3.0) * smoothstep(0.2, -0.4, h.y) * smoothstep(-1.1, -0.6, h.y);
  float pick = vn(h * 3.0 + uT * 0.7) * 0.6 + vn(h * 9.0) * 0.4,
    k = smoothstep(pick - 0.14, pick + 0.14, uMix * 1.28 - 0.14);
  vec3 a = c,
    b = c;
  if (take(uA0, uA1, uA2, uManB, h + w, n, m, x)) a = warm(n, m, x, uMan.w, 1.0);
  if (take(uB0, uB1, uB2, uManB, h + w * vec2(-0.8, 1.0), n, m, x)) b = warm(n, m, x, uMan.w, 1.0);
  c = mix(a, b, k);
  if (take(uP0, uP1, uP2, uPB, local(p, uPlate) + flow(p * 0.03, 1.0) * 0.09, n, m, x)) c = warm(n, m, x, 0.0, 1.0);
  // strands from plate to mouth. Two of them have other plans.
  for (int i = 0; i < 12; i++) {
    float f = float(i),
      s = h11(f * 3.0 + 2.0);
    vec2 A = uMouth + vec2((f - 6.0) * 1.5, 2.0 * sin(f * 2.0)),
      B = vec2(uPlate.x - 46.0 + f * 8.4, uPlate.y + 34.0 + 8.0 * sin(f * 3.0));
    if (i == 11) {
      A = uMan.xy + uMan.z * vec2(0.72, 0.34);
      B = uFork.xy + vec2(0, 60.0);
    }
    if (i == 4) A = uMan.xy + uMan.z * vec2(-0.42, 0.02);
    float t = (p.y - B.y) / (A.y - B.y);
    if (t < 0.0 || t > 1.0) continue;
    float X =
      mix(B.x, A.x, t * t * (3.0 - 2.0 * t)) +
      (9.0 * sin(t * 7.0 + f * 1.9 + uT * (uSlurp > 0.5 ? 16.0 : 2.5)) + 4.0 * sin(t * 15.0 - uT * 5.0 + f)) *
        t *
        (1.0 - t) *
        (uSlurp > 0.5
          ? 1.5
          : 2.4);
    if (i % 3 == 0 && uSlurp < 0.5 && t < 0.55 + 0.1 * s && i != 11) continue;
    c = strand(c, vec2(p.x - X, p.y + uT * 90.0 * uSlurp), 1.8 + 0.6 * s);
  }
  vec2 l = local(p, uFork);
  l += flow(l, 2.6) * 0.13;
  if (take(uF0, uF1, uF2, uFB, l, n, m, x)) c = warm(n, m, x, uFork.w, 1.0);
  o = vec4(max(c, 0.0), 1);
}
