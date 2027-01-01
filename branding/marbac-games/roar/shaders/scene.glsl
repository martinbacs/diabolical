#include "../../../../engine/shaders/common/noise.glsl"
// The whole intro in one pass at a low resolution: backlight, throat, jaw, head, name, dust.
// World units: the screen is 270 high, origin in the middle.
in vec2 uv;
out vec4 o;
uniform sampler2D uC0, uC1, uC2, uJ0, uJ1, uJ2, uN0, uN1, uN2, uG0, uG1, uG2;
uniform vec4 uCB, uJB, uNB, uGB; // boxes the sculptures were carved in
uniform vec4 uHead, uJaw, uName, uGames; // x, y, scale, angle
uniform vec2 uView, uLook;
uniform vec3 uPuff;
uniform float uT, uLit, uEyes, uLid, uSuck, uGlow, uBoom, uNameOn, uGamesOn, uDim;
const vec3 BONEL = vec3(0.72, 0.8, 1.0),
  RED = vec3(1.0, 0.045, 0.05),
  UV = vec3(0.36, 0.07, 1.0);
vec2 local(vec2 p, vec4 m) {
  p = (p - m.xy) / m.z;
  float c = cos(m.w),
    s = sin(m.w);
  return vec2(c * p.x + s * p.y, c * p.y - s * p.x);
}
vec2 warp(vec2 l) {
  return l + (vec2(vn(l * 1.5 + uT * 0.5), vn(l * 1.5 + 9.0 - uT * 0.45)) - 0.5) * 0.05;
}
bool take(sampler2D A, sampler2D B, sampler2D C, vec4 b, vec2 l, out vec4 n, out vec4 m, out vec4 x) {
  vec2 k = (l - b.xy) / b.zw * 0.5 + 0.5;
  n = textureLod(A, k, 0.0);
  m = textureLod(B, k, 0.0);
  x = textureLod(C, k, 0.0);
  n /= max(n.a, 0.01);
  return textureLod(A, k, 0.0).a > 0.5 && all(greaterThan(k, vec2(0))) && all(lessThan(k, vec2(1)));
}
vec3 light(vec4 g, vec4 m, vec4 x, vec2 p, float ang, float key, float rim) {
  float ca = cos(ang),
    sa = sin(ang);
  vec2 a = vec2(ca * g.x - sa * g.y, sa * g.x + ca * g.y);
  vec3 n = vec3(a, sqrt(max(0.04, 1.0 - dot(a, a))));
  vec3 al = m.rgb * m.rgb;
  float ao = x.y;
  float dz = (bayer(gl_FragCoord.xy) - 0.5) * 0.22;
  // cold key from above, stepped like paint; blood and ultraviolet from behind
  float k = max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.5))));
  k = floor(k * 6.0 + 0.5 + dz * 3.0) / 6.0;
  float r = pow(max(0.0, dot(n, normalize(vec3(0.9, -0.05, -0.12)))), 1.5),
    l = pow(max(0.0, dot(n, normalize(vec3(-0.95, -0.25, -0.15)))), 1.7);
  float sp = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.5, 1.1)))), 26.0) * m.a;
  k *= key;
  ao *= ao;
  vec3 c = al * BONEL * k * 2.2 * (0.15 + 0.85 * ao) + BONEL * step(0.35 + dz, sp) * 0.2 * ao * key;
  c += (al + 0.04) * (RED * r * 4.5 + UV * l * 4.0) * ao * rim;
  c += al * RED * uGlow * max(0.0, -n.y * 0.6 + 0.25) * 1.6 * exp(-abs(p.y - uHead.y + 25.0) * 0.03);
  // a vein of light crawling along the grain
  c +=
    mix(RED, UV, 0.5 + 0.5 * sin(x.w * 9.0 + uT)) *
    pow(0.5 + 0.5 * cos(6.283 * (x.w * 9.0 - uT * 0.22)), 50.0) *
    0.5 *
    smoothstep(0.5, 0.8, vn(p * 0.03 + uT * 0.15));
  return c;
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * uView;
  float S = uHead.z;
  vec4 n, m, x;
  vec3 c = vec3(0);
  vec2 h = local(p, uHead);
  // the edges are lit first; the face only shows itself once the eyes have opened, and the spines stay in shadow
  float key = (0.12 + 0.88 * min(1.0, uEyes)) * mix(1.0, 0.38, smoothstep(0.55, 1.25, abs(h.x)));
  // behind: a slow halo of marbled light, enough to cut the silhouette out of the dark
  {
    vec2 q = h * 0.9;
    for (int i = 0; i < 3; i++) {
      float f = float(i) + 1.0;
      q += vec2(sin(q.y * 1.6 / f + uT * 0.5 + f), cos(q.x * 1.4 / f - uT * 0.42 + f * 2.0)) * 0.4 / f;
    }
    float s = fbm(q * 1.7),
      b = 0.5 + 0.5 * sin(s * 24.0 + uT * 0.9),
      r = length(h * vec2(0.75, 0.95) - vec2(0, 0.25));
    c =
      mix(RED * 0.33, UV * 0.28, smoothstep(0.3, 1.9, r + s * 0.6 - 0.3)) *
      (0.12 + s * 0.8) *
      (0.55 + 0.55 * pow(b, 2.0)) *
      exp(-r * r * 0.42) *
      uLit *
      (1.0 + uBoom * 2.5);
  }
  // the throat
  vec2 jl = local(p, uJaw);
  float open = max(0.0, (uHead.y - uJaw.y) / S - 0.24);
  {
    vec2 t = h - vec2(0, -0.62 - open * 0.5);
    float e = length(t / vec2(0.46, 0.26 + open * 0.52));
    if (e < 1.0) {
      float ring = 0.5 + 0.5 * sin((e * 9.0 + uT * (1.0 + uSuck * 9.0) * 0.9) * 3.0);
      vec3 f =
        vec3(0.035, 0.004, 0.008) * uLit * (0.3 + ring) +
        RED * uGlow * (0.05 + 0.95 * ring * ring * ring) * pow(1.0 - e, 1.3) * 1.35;
      c = mix(c, f, smoothstep(1.0, 0.86, e));
    }
  }
  // strings of sinew that stretch as the mouth opens
  {
    float sx = abs(h.x),
      yy = (h.y + 0.42) / (-0.2 - open);
    if (yy > 0.0 && yy < 1.0) {
      for (int i = 0; i < 3; i++) {
        float f = float(i),
          xx = 0.36 + 0.07 * f + 0.05 * sin(yy * 3.14) * (f - 1.0) + 0.012 * sin(h.y * 30.0 + f * 3.0);
        float w = 0.03 * (1.0 - 0.7 * sin(yy * 3.14) * min(1.0, open * 1.4));
        if (abs(sx - xx) < w) c = vec3(0.16, 0.02, 0.02) * uLit * (0.4 + 0.6 * step(sx, xx));
      }
    }
  }
  if (take(uJ0, uJ1, uJ2, uJB, warp(jl), n, m, x)) c = light(n, m, x, p, uJaw.w, key * 0.8, 1.0) * uLit;
  if (take(uC0, uC1, uC2, uCB, warp(h), n, m, x)) {
    c = light(n, m, x, p, uHead.w, key, 1.0) * uLit;
    vec2 e = vec2(abs(h.x), h.y) - vec2(0.35, -0.05);
    e = rot(-0.28) * e;
    float sk = length(e / vec2(0.25, 0.215));
    c *= mix(0.05, 1.0, smoothstep(0.62, 0.98, sk));
    c += RED * uEyes * 0.035 * smoothstep(1.1, 0.6, sk);
    vec2 ns = (vec2(abs(h.x), h.y) - vec2(0.065, -0.36)) / vec2(0.075, 0.13);
    c *= mix(0.08, 1.0, smoothstep(0.55, 1.05, length(ns)));
  }
  // eyes: two coals that can look around
  {
    float s = h.x < 0.0 ? -1.0 : 1.0;
    vec2 e = h - vec2(s * 0.33, -0.06) - uLook;
    float r = length(e / vec2(1.0, max(0.06, uLid)));
    vec2 b = vec2(abs(h.x), h.y) - vec2(0.35, -0.05);
    if (length(rot(-0.28) * b / vec2(0.25, 0.215)) < 0.95) {
      c += mix(RED * 5.0, vec3(3.5, 1.3, 0.5), smoothstep(0.055, 0.015, r)) * smoothstep(0.075, 0.06, r) * uEyes;
      c += RED * 0.32 * exp(-r * r * 150.0) * uEyes;
    }
  }
  if (uNameOn > 0.0 && take(uN0, uN1, uN2, uNB, local(p, uName), n, m, x))
    c = light(n, m, x, p, uName.w, 1.25, 0.45) * (1.0 + uBoom * 3.0) + RED * uBoom * 0.25;
  if (uGamesOn > 0.0 && take(uG0, uG1, uG2, uGB, local(p, uGames), n, m, x))
    c = light(n, m, x, p, uGames.w, 1.35, 0.3) * 1.25;
  // dust: drifts, and streams into the mouth while the thing breathes in
  {
    vec2 mo = uHead.xy - vec2(0, S * (0.65 + open * 0.5));
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      vec2 q = p * (0.05 + 0.02 * f) + vec2(uT * 0.35, -uT * 0.22) * (1.0 + f) + f * 7.0;
      vec2 id = floor(q),
        l = fract(q) - 0.5,
        j = h22(id + f * 31.0) - 0.5;
      float d = length(l - j * 0.8) + step(0.13, h21(id + 77.0));
      c += mix(BONEL, RED, step(0.6, h21(id))) * step(d, 0.045) * 0.32 * uLit * (1.0 - uSuck);
    }
    if (uSuck > 0.0) {
      vec2 v = p - mo;
      float r = length(v),
        a = atan(v.y, v.x) + 3.1416 + 0.22 * sin(r * 0.03);
      float N = 110.0,
        k = floor(a / 6.2832 * N),
        rn = h11(k + 3.0),
        fl = fract(rn + uT * (0.7 + rn) * 1.35 + r * 0.0052);
      float w = abs(fract(a / 6.2832 * N) - 0.5) * 6.2832 / N * r;
      c +=
        mix(BONEL, vec3(1.0, 0.35, 0.3), h11(k + 9.0)) *
        step(w, 0.62) *
        smoothstep(0.9, 1.0, fl) *
        uSuck *
        0.7 *
        smoothstep(12.0, 60.0, r) *
        step(0.35, rn);
    }
  }
  // one small, disappointing puff
  if (uPuff.z > 0.0) {
    vec2 v = (p - uPuff.xy) / (12.0 + 34.0 * (1.0 - uPuff.z));
    float f = fbm(v * 2.2 + vec2(0, uT));
    c = mix(
      c,
      vec3(0.62, 0.58, 0.62) * (0.35 + f),
      smoothstep(1.05, 0.35, length(v) + (f - 0.4) * 0.9) * min(1.0, uPuff.z * 1.6) * 0.7
    );
  }
  o = vec4(max(c, 0.0) * uDim, 1);
}
