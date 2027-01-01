#include "../../spaghetti/shaders/light.glsl"
// One tall picture: a plate on a table, and above it a man, the way a computer once imagined him. The camera moves over it.
in vec2 uv;
out vec4 o;
uniform sampler2D uA0, uA1, uA2, uB0, uB1, uB2, uF0, uF1, uF2, uP0, uP1, uP2;
uniform vec4 uManB, uFB, uPB, uMan, uFork, uPlate;
uniform vec2 uView, uMouth;
uniform float uT, uTime, uMix, uSlurp, uCamera, uZoom, uLight, uReach, uOdd;
const float EDGE = -80.0; // where the table begins
vec2 flow(vec2 l, float s) {
  return vec2(vn(l * s + vec2(uT * 1.3, 3.0)), vn(l * s + vec2(8.0, -uT * 1.2))) - 0.5;
}
vec2 ease(vec2 l, float s) {
  return vec2(vn(l * s + vec2(uTime * 0.9, 3.0)), vn(l * s + vec2(8.0, -uTime * 0.8))) - 0.5;
}
vec3 strand(vec3 c, vec2 v, float w) {
  float e = v.x / w;
  if (abs(e) > 1.0) return c;
  vec3 N = vec3(e, 0.25 * sin(v.y * 0.35), sqrt(1.0 - e * e));
  return vec3(0.9, 0.56, 0.2) * (0.22 + 0.95 * max(0.0, dot(N, normalize(vec3(-0.5, 0.5, 0.6))))) +
  vec3(1.0, 0.9, 0.7) * pow(max(0.0, dot(normalize(N), normalize(vec3(-0.25, 0.3, 0.9)))), 30.0) * 0.5;
}
void main() {
  vec2 s = (uv * 2.0 - 1.0) * uView,
    p = s / uZoom + vec2(0, uCamera);
  p += flow(p * 0.012, 1.0) * 7.0 * uOdd;
  vec4 n, m, x;
  vec3 c;
  if (p.y > EDGE) {
    // a restaurant, more or less
    vec2 q = p * 0.011 + flow(p * 0.008 + 3.0, 1.0) * 0.5;
    c = mix(vec3(0.05, 0.018, 0.012), vec3(0.2, 0.075, 0.03), fbm(q * 1.6 + uT * 0.1));
    for (int i = 0; i < 9; i++) {
      float f = float(i);
      vec2 a = vec2(-210.0 + 52.0 * f + 9.0 * sin(uT * 0.8 + f * 2.0), 62.0 + 34.0 * sin(f * 2.3));
      float d = length((p - a) * vec2(1.0, 0.9 + 0.3 * sin(f + uT)));
      c +=
        mix(vec3(1.0, 0.55, 0.18), vec3(1.0, 0.8, 0.5), h11(f)) *
        (0.34 * smoothstep(15.0 + 8.0 * h11(f + 4.0), 9.0, d) + 0.12 * exp(-d * 0.045));
    }
    vec2 h = local(p, uMan);
    float busy = uMix * (1.0 - uMix) * 4.0;
    vec2 w = flow(h, 2.2) * (0.045 + 0.2 * busy) + flow(h + 5.0, 6.0) * 0.022;
    w.x += 0.05 * sin(uT * 4.0 + h.y * 3.0) * smoothstep(0.2, -0.4, h.y) * smoothstep(-1.1, -0.6, h.y);
    float pick = vn(h * 3.0 + uT * 0.7) * 0.6 + vn(h * 9.0) * 0.4,
      k = smoothstep(pick - 0.14, pick + 0.14, uMix * 1.28 - 0.14);
    vec3 a = c,
      b = c;
    if (take(uA0, uA1, uA2, uManB, h + w, n, m, x)) a = warm(n, m, x, uMan.w, 1.0);
    if (take(uB0, uB1, uB2, uManB, h + w * vec2(-0.8, 1.0), n, m, x)) b = warm(n, m, x, uMan.w, 1.0);
    c = mix(a, b, k);
  } else {
    // the table: a checked cloth, and one candle's worth of light on the plate
    float dn = EDGE - p.y;
    vec2 t = vec2(p.x / (150.0 + dn * 0.42) * 4.6, dn * (0.05 - 0.00006 * dn));
    t += ease(t, 1.1) * 0.05 + flow(t, 1.3) * 0.3 * uOdd;
    vec2 g = smoothstep(-0.03, 0.03, abs(fract(t) - 0.5) - 0.25);
    float weave = 0.93 + 0.07 * sin(p.x * 2.6) * sin(p.y * 2.6),
      fold = 0.85 + 0.3 * vn(p * vec2(0.011, 0.02) + 4.0);
    c = mix(vec3(0.4, 0.018, 0.016), vec3(0.62, 0.52, 0.42), (g.x + g.y) * 0.5) * weave * fold;
    vec2 d = (p - uPlate.xy) * vec2(0.62, 1.0);
    c *= 0.035 + 0.5 * exp(-dot(d - vec2(-30, 40), d - vec2(-30, 40)) * 0.00009);
    float sh = length((p - uPlate.xy - vec2(9, -9)) / vec2(4.35, 2.72) / uPlate.z);
    c *= mix(0.25, 1.0, smoothstep(0.93, 1.16, sh));
  }
  // the plate.
  vec2 l = local(p, uPlate),
    lw = l + ease(l * 1.4, 1.6) * (0.006 + 0.05 * uOdd);
  if (take(uP0, uP1, uP2, uPB, lw, n, m, x)) {
    c = warm(n, m, x, 0.0, 0.7);
    float id = floor(x.x * 16.0 + 1.5);
    c *= id == 13.0 ? vec3(0.04, 0.05, 0.07) : vec3(0.8, 0.77, 0.68);
    if (id == 13.0)
      c += vec3(0.5, 0.42, 0.32) * 0.07 * pow(max(0.0, dot(normal(n, 0.0), normalize(vec3(-0.3, 0.45, 0.85)))), 24.0);
    c *= 0.6 + 0.55 * exp(-dot(l - vec2(-1.0, 0.8), l - vec2(-1.0, 0.8)) * 0.09);
  }
  if (p.y <= EDGE) c *= mix(vec3(1.32, 1.06, 0.82), vec3(1), uOdd);
  // strands from the plate to his mouth. Two of them have other plans.
  if (uReach > 0.0)
    for (int i = 0; i < 12; i++) {
      float f = float(i),
        r = h11(f * 3.0 + 2.0);
      vec2 A = uMouth + vec2((f - 6.0) * 1.5, 2.0 * sin(f * 2.0)),
        B = vec2(
          uPlate.x + 45.5 * (floor(f * 0.5) - 2.5) + (i % 2 == 0 ? -5.0 : 5.0),
          uPlate.y + 48.0 + 5.0 * sin(f * 3.0)
        );
      if (i == 11) {
        A = uMan.xy + uMan.z * vec2(0.72, 0.34);
        B = uFork.xy + vec2(0, 60.0);
      }
      if (i == 4) A = uMan.xy + uMan.z * vec2(-0.42, 0.02);
      float t = (p.y - B.y) / (A.y - B.y);
      if (t < 0.0 || t > uReach * (1.15 - 0.15 * r)) continue;
      float X =
        mix(B.x, A.x, t * t * (3.0 - 2.0 * t)) +
        (9.0 * sin(t * 7.0 + f * 1.9 + uT * (uSlurp > 0.5 ? 16.0 : 2.5)) + 4.0 * sin(t * 15.0 - uT * 5.0 + f)) *
          t *
          (1.0 - t) *
          (uSlurp > 0.5
            ? 1.5
            : 2.4);
      if (i % 3 == 0 && uSlurp < 0.5 && t < 0.55 + 0.1 * r && i != 11 && uReach >= 1.0) continue;
      if (i == 11 && uOdd < 1.0) continue;
      c = strand(c, vec2(p.x - X, p.y + uT * 90.0 * uSlurp), 1.8 + 0.6 * r);
    }
  l = local(p, uFork);
  l += flow(l, 2.6) * 0.13;
  if (take(uF0, uF1, uF2, uFB, l, n, m, x)) c = warm(n, m, x, uFork.w, 1.0);
  // steam
  {
    vec2 q = vec2(p.x * 0.018, p.y * 0.009 - uTime * 0.22);
    float v = fbm(q + vec2(fbm(q * 1.7 + 3.0), 0.0) * 0.9);
    c += vec3(1.0, 0.86, 0.7) * 0.035 * smoothstep(0.45, 0.8, v) * exp(-p.x * p.x * 0.00006) * (1.0 - uOdd);
  }
  c *= uLight * step(abs(s.y), 135.0);
  o = vec4(max(c, 0.0), 1);
}
