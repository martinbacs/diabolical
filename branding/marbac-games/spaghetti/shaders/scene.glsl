#include "light.glsl"
// The serious part, the smack, and the serious part again.
in vec2 uv;
out vec4 o;
uniform sampler2D uM0, uM1, uM2, uG0, uG1, uG2, uA0, uA1, uA2, uS0, uS1, uS2, uH0, uH1, uH2;
uniform vec4 uMB, uGB, uAB, uSB, uHB, uMarbac, uGames, uAislop, uSlop, uHand;
uniform vec3 uFade;
uniform vec2 uView, uShake, uSwap;
uniform float uT, uTrack, uSquash, uSweep, uFlash, uSplat, uStrings, uDim, uHot, uBars;
// A dark photographer's studio for metal to reflect: one softbox, one strip light, and the sweep.
vec3 room(vec3 r, float sweep) {
  float y = r.y + 0.1 * r.x;
  vec3 c = mix(vec3(0.02, 0.016, 0.013), vec3(0.34, 0.25, 0.16), smoothstep(-0.95, -0.08, y));
  c = mix(c, vec3(0.006, 0.007, 0.012), smoothstep(-0.06, 0.02, y));
  c = mix(c, vec3(0.52, 0.56, 0.66), smoothstep(0.12, 1.0, y));
  c += vec3(1.0, 0.94, 0.84) * smoothstep(0.1, 0.0, abs(y - 0.5)) * 0.6;
  c += vec3(1.0, 0.95, 0.86) * 2.6 * exp(-pow((r.x * 0.9 - r.y * 0.35 - sweep) * 3.4, 2.0));
  return c;
}
vec3 metal(vec4 g, vec4 x, vec2 p, float ang) {
  vec3 n = normal(g, ang),
    r = reflect(vec3(0, 0, -1), n);
  vec3 c = room(r, (uSweep * 2.0 - 1.0) * 2.6 - p.x * 0.0095) * vec3(1.0, 0.93, 0.83) * (0.35 + 0.65 * x.y);
  if (uHot > 0.5) c = c * 1.5 + vec3(1.0, 0.86, 0.66) * (0.3 + 0.3 * n.y + 0.12 * n.z);
  else c *= 1.65;
  return c;
}
// One word. Letters arrive one after another; while two of them trade places the picture cannot decide which is where.
void word(
  inout vec3 c,
  vec2 p,
  vec4 at,
  sampler2D A,
  sampler2D B,
  sampler2D C,
  vec4 box,
  float n,
  float fade,
  float swap,
  float first,
  float dark
) {
  vec2 l = local(p, at);
  float w = 1.22 * uTrack,
    i = floor(l.x / w + n * 0.5);
  if (i < 0.0 || i >= n || abs(l.y) > 0.9) return;
  float f = smoothstep(0.0, 1.0, fade * (1.0 + n * 0.13) - i * 0.13);
  if (f <= 0.0) return;
  l.x -= (i + 0.5 - n * 0.5) * (w - 1.22);
  float busy = swap * (1.0 - swap) * 4.0;
  if (i == first || i == first + 1.0) {
    l += (vec2(vn(l * 4.0 + uT * 3.0), vn(l * 4.0 + 9.0 - uT * 3.0)) - 0.5) * busy * 0.5;
    if (vn(l * 7.0 + uT) * 0.8 + 0.1 < swap) l.x += i == first ? 1.22 : -1.22;
  }
  if (uHot > 0.5) l += (vec2(vn(l * 2.3 + uT * 1.1), vn(l * 2.3 + 5.0 - uT * 1.2)) - 0.5) * 0.05;
  vec4 a, b, x;
  if (take(A, B, C, box, l, a, b, x)) c = mix(c, metal(a, x, p, at.w) * dark, f);
}
void names(inout vec3 c, vec2 p, float dark) {
  word(c, p, uMarbac, uM0, uM1, uM2, uMB, 6.0, uFade.x, uSwap.y, 4.0, dark);
  word(c, p, uGames, uG0, uG1, uG2, uGB, 5.0, uFade.y, uSwap.x, 2.0, dark);
  if (uFade.z > 0.0) word(c, p, uAislop, uA0, uA1, uA2, uAB, 7.0, uFade.z, 0.0, -9.0, dark);
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * uView * (1.0 - uFlash * 0.04) + uShake * uView.x;
  vec4 n, m, x;
  float r = length(p * vec2(0.55, 1.0)),
    on = sin(uSweep * 3.1416),
    sx = (uSweep * 2.0 - 1.0) * 260.0,
    floorY = -24.0;
  vec3 c =
    vec3(0.0004, 0.0004, 0.0007) +
    vec3(0.0042, 0.0037, 0.0058) *
      exp(-r * r * 0.00016) *
      (0.5 + fbm(p * 0.011 + vec2(uT * 0.05, -uT * 0.03))) *
      max(uFade.x, uFade.z);
  // a polished black floor
  if (p.y < floorY) {
    vec2 q = vec2(p.x + (vn(vec2(p.x * 0.05, p.y * 0.7 + uT * 0.3)) - 0.5) * 3.0, 2.0 * floorY - p.y);
    float d = floorY - p.y;
    if (uHot < 0.5) {
      vec3 k = c;
      names(k, q, 1.0);
      c = mix(c, k, 0.2 * exp(-d * 0.045));
    }
    c += vec3(0.5, 0.44, 0.36) * 0.02 * exp(-d * 0.06) * exp(-abs(p.x - sx) * 0.012) * on;
  }
  for (int i = 0; i < 2; i++) {
    float f = float(i),
      s = 44.0 + 30.0 * f;
    vec2 q = p / s + vec2(uT * 0.03 * (f + 1.0), uT * 0.04 + f * 5.0);
    vec2 id = floor(q),
      l = fract(q) - 0.5,
      j = (h22(id + f * 17.0) - 0.5) * 0.6;
    float d = length(l - j) * s,
      R = 0.5 + f * 0.9;
    c +=
      vec3(1.0, 0.8, 0.5) *
      smoothstep(R, R * 0.3, d) *
      (0.4 - 0.16 * f) *
      (0.5 + 0.5 * sin(uT * 1.1 + h21(id) * 40.0)) *
      step(0.6, h21(id + 3.0)) *
      uFade.x;
  }
  c +=
    (vec3(0.6, 0.7, 1.0) * exp(-abs(p.y - 6.0) * 0.7) * exp(-abs(p.x - sx) * 0.009) * 0.4 +
      vec3(1.0, 0.93, 0.85) * exp(-length((p - vec2(sx, 6.0)) * vec2(0.4, 1.0)) * 0.16) * 0.55) *
    on *
    (1.0 - uHot);
  if (uHot > 0.5) c += vec3(0.05, 0.022, 0.008) * exp(-r * r * 0.00012);
  names(c, p, 1.0);
  if (uHot > 0.5) {
    // sauce on the lens
    {
      float d = 1e3;
      vec2 g = vec2(0);
      for (int i = 0; i < 15; i++) {
        float f = float(i),
          a = f * 2.399 + 0.4,
          sp = 120.0 + 150.0 * h11(f + 3.0),
          e = 1.0 - exp(-uSplat * 11.0),
          R = 1.6 + 4.6 * h11(f * 3.0 + 7.0) * h11(f + 1.0);
        float run = max(0.0, uSplat - 0.25) * (3.0 + 16.0 * h11(f + 21.0));
        vec2 A = vec2(cos(a) * 1.25, sin(a) * 0.8) * sp * e + vec2(0, 4),
          ba = vec2(0, -run - 0.01),
          v = p - A;
        float h = clamp(dot(v, ba) / dot(ba, ba), 0.0, 1.0),
          k = length(v - ba * h) - R * mix(1.0 - 0.55 * min(1.0, run / 9.0), 1.0, h * h);
        if (k < d) {
          d = k;
          g = (v - ba * h) / R;
        }
      }
      if (d < 0.0) {
        vec3 N = normalize(vec3(g, sqrt(max(0.05, 1.0 - dot(g, g)))));
        c =
          vec3(0.5, 0.035, 0.006) * (0.25 + 0.9 * max(0.0, dot(N, normalize(vec3(-0.5, 0.62, 0.6))))) +
          vec3(1.0, 0.9, 0.75) * pow(max(0.0, dot(N, normalize(vec3(-0.25, 0.4, 0.9)))), 50.0) * 0.8;
      }
    }
    // the spaghetti, which does not keep still
    vec2 l = local(p, uSlop);
    l *= 1.0 + vec2(uSquash, -uSquash);
    l +=
      (vec2(vn(l * 2.6 + vec2(uT * 1.6, 0)), vn(l * 2.6 + vec2(7.0, -uT * 1.5))) - 0.5) *
      (0.05 + 0.05 * smoothstep(0.5, 1.5, uSplat));
    if (take(uS0, uS1, uS2, uSB, l, n, m, x)) {
      c = warm(n, m, x, uSlop.w, 1.0);
      if (floor(x.x * 16.0 + 1.5) == 3.0) c *= 1.28;
      else c *= 0.72;
    }
    if (uStrings > 0.0 && uStrings < 0.9)
      for (int i = 0; i < 8; i++) {
        float f = float(i),
          X = -56.0 + 16.0 * f,
          h = uHand.y - 6.0,
          k = (p.y - h) / (-16.0 - h);
        if (k > 0.0 && k < 1.0) {
          float w = 2.1 - uStrings * 0.8,
            e = (p.x - X - 9.0 * sin(k * 4.0 + f * 2.0) * (1.0 - uStrings * 0.7)) / w;
          if (abs(e) < 1.0) {
            vec3 N = vec3(e, 0.0, sqrt(1.0 - e * e));
            c = vec3(0.85, 0.5, 0.16) * (0.2 + 0.9 * max(0.0, dot(N, normalize(vec3(-0.5, 0.4, 0.6)))));
          }
        }
      }
    for (int s = 1; s >= 0; s--)
      if (take(uH0, uH1, uH2, uHB, local(p + vec2(-9, 11) * float(s), uHand), n, m, x))
        c = s == 1 ? c * 0.35 : warm(n, m, x, uHand.w, 1.0);
    c += uFlash * vec3(1.0, 0.8, 0.6) * 0.6;
  }
  c *= uDim;
  c *= 1.0 - uBars * smoothstep(100.5, 101.5, abs(p.y));
  o = vec4(max(c, 0.0), 1);
}
