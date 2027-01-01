#include "../../../../engine/shaders/common/noise.glsl"
// Before the smack: black, metal and gold dust. After it: everything else.
in vec2 uv;
out vec4 o;
uniform sampler2D uM0, uM1, uM2, uG0, uG1, uG2, uS0, uS1, uS2, uH0, uH1, uH2, uT0, uT1, uT2;
uniform vec4 uMB, uGB, uSB, uHB, uTB, uMarbac, uGames, uSlop, uHand, uThumb;
uniform vec2 uView, uFade, uLook, uEyes, uShake;
uniform float uT, uSquash, uSweep, uFlash, uParty, uTypo, uSplat, uStrings, uDing, uDim, uSpin;
vec2 local(vec2 p, vec4 m) {
  p = (p - m.xy) / m.z;
  float c = cos(m.w),
    s = sin(m.w);
  return vec2(c * p.x + s * p.y, c * p.y - s * p.x);
}
bool take(sampler2D A, sampler2D B, sampler2D C, vec4 b, vec2 l, out vec4 n, out vec4 m, out vec4 x) {
  vec2 k = (l - b.xy) / b.zw * 0.5 + 0.5;
  n = textureLod(A, k, 0.0);
  m = textureLod(B, k, 0.0);
  x = textureLod(C, k, 0.0);
  bool on = n.a > 0.5 && all(greaterThan(k, vec2(0.002))) && all(lessThan(k, vec2(0.998)));
  m /= max(n.a, 0.01);
  x /= max(n.a, 0.01);
  n /= max(n.a, 0.01);
  return on;
}
vec3 normal(vec4 g, float ang) {
  float c = cos(ang),
    s = sin(ang);
  vec2 a = vec2(c * g.x - s * g.y, s * g.x + c * g.y);
  return normalize(vec3(a, sqrt(max(0.02, 1.0 - dot(a, a)))));
}
// A photographer's studio, for metal to reflect.
vec3 room(vec3 r, float sweep) {
  float y = r.y + 0.12 * r.x;
  vec3 c = mix(vec3(0.05, 0.035, 0.03), vec3(0.5, 0.36, 0.22), smoothstep(-0.9, -0.05, y));
  c = mix(c, vec3(0.03, 0.035, 0.06), smoothstep(-0.04, 0.03, y));
  c = mix(c, vec3(0.75, 0.8, 0.95), smoothstep(0.1, 0.95, y));
  c += vec3(1.0, 0.93, 0.8) * smoothstep(0.12, 0.0, abs(y - 0.52)) * 0.7;
  c += vec3(1.0, 0.95, 0.88) * 2.4 * exp(-pow((r.x * 0.9 - r.y * 0.35 - sweep) * 3.2, 2.0));
  return c;
}
vec3 metal(vec4 g, vec4 x, vec2 p, float ang) {
  vec3 n = normal(g, ang);
  vec3 r = reflect(vec3(0, 0, -1), n);
  float s = (uSweep * 2.0 - 1.0) * 2.4 - p.x * 0.009;
  vec3 c = room(r, s) * vec3(1.0, 0.93, 0.84);
  c *= 0.35 + 0.65 * x.y;
  if (uParty > 0.5) c = vec3(1.0, 0.9, 0.62) * (0.62 + 0.45 * n.y + 0.2 * n.z) + c * 0.35;
  return c;
}
vec3 toy(vec4 g, vec4 m, vec4 x, vec2 p, float ang) {
  // jelly, skin and cloth under a very cheerful lamp
  vec3 n = normal(g, ang),
    al = m.rgb * m.rgb,
    L = normalize(vec3(-0.45, 0.7, 0.65)),
    h = normalize(L + vec3(0, 0, 1));
  float id = floor(x.x * 16.0 + 1.5),
    ao = x.y,
    k = max(0.0, dot(n, L)),
    gl = m.a;
  if (id < 1.5) return room(reflect(vec3(0, 0, -1), n), 0.0) * vec3(1.0, 0.85, 0.4);
  vec3 c = al * (0.3 + 0.95 * k) * (0.4 + 0.6 * ao);
  c += al * al * vec3(0.9, 0.5, 0.8) * 0.5 * (1.0 - n.z);
  float sp = pow(max(0.0, dot(n, h)), id < 3.5 ? 70.0 : 28.0);
  c += vec3(1.0) * sp * gl * (id < 3.5 ? 0.95 : 0.3);
  if (id < 3.5) {
    c += vec3(0.25, 0.55, 1.0) * pow(max(0.0, dot(n, normalize(vec3(0.8, -0.45, 0.12)))), 3.0) * 0.55;
    c += smoothstep(0.35, 0.6, vn(n.xy * 3.0 + vec2(uT * 0.2, 4.0))) * pow(max(0.0, n.y), 2.0) * 0.12;
  }
  return c;
}
float star(vec2 v, float s) {
  v = abs(v) / s;
  return max(0.0, 1.0 - pow(pow(v.x, 0.5) + pow(v.y, 0.5), 2.0));
}
vec4 over(vec4 a, vec3 c, float k) {
  return vec4(mix(a.rgb, c, k), 1);
}
// A thick dark line around a name, so it survives the wallpaper.
float ink(sampler2D A, vec4 b, vec2 l, float w) {
  float a = 0.0;
  for (int i = 0; i < 12; i++) {
    float f = float(i) * 0.5236;
    vec2 k = (l + w * vec2(cos(f), sin(f)) - b.xy) / b.zw * 0.5 + 0.5;
    a = max(a, textureLod(A, k, 0.0).a);
  }
  return a;
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * uView * (1.0 - uFlash * 0.05) + uShake * uView.x;
  float px = uView.y * 2.0 / float(textureSize(uM0, 0).y);
  vec4 n, m, x;
  vec3 c;
  if (uParty < 0.5) {
    // ---- respectable
    float r = length(p * vec2(0.6, 1.0));
    c =
      vec3(0.002, 0.0025, 0.006) +
      vec3(0.016, 0.013, 0.026) * exp(-r * r * 0.00012) * (0.7 + 0.5 * fbm(p * 0.012 + uT * 0.06)) * uFade.x;
    for (int i = 0; i < 3; i++) {
      float f = float(i),
        s = 30.0 + 22.0 * f;
      vec2 q = p / s + vec2(uT * 0.05 * (f + 1.0), uT * 0.07 + f * 5.0);
      vec2 id = floor(q),
        l = fract(q) - 0.5,
        j = (h22(id + f * 17.0) - 0.5) * 0.6;
      float d = length(l - j) * s,
        R = 0.55 + f * 1.1;
      c +=
        vec3(1.0, 0.72, 0.36) *
        smoothstep(R, R * 0.35, d) *
        (0.75 - 0.24 * f) *
        (0.5 + 0.5 * sin(uT * 1.5 + h21(id) * 40.0)) *
        step(0.45, h21(id + 3.0));
    }
    // the lens is also expensive
    float sx = (uSweep * 2.0 - 1.0) * 250.0,
      on = sin(uSweep * 3.1416);
    c += vec3(0.55, 0.68, 1.0) * exp(-abs(p.y - 2.0) * 0.42) * exp(-abs(p.x - sx) * 0.011) * 0.75 * on;
    c += vec3(1.0, 0.93, 0.85) * exp(-length((p - vec2(sx, 2.0)) * vec2(0.5, 1.0)) * 0.13) * on;
  } else {
    // ---- not respectable
    vec2 q = p - vec2(0, 4);
    float a = atan(q.y, q.x) + uT * 0.35 * uSpin + 0.12 * sin(length(q) * 0.03 - uT * 3.0 * uSpin),
      r = length(q),
      w = max(0.01, 0.8 / max(r, 1.0) * 8.0);
    float ray = smoothstep(-w, w, sin(a * 12.0));
    c = mix(vec3(0.02, 0.36, 0.62), vec3(0.06, 0.72, 0.78), ray);
    c *= 1.12 - 0.0021 * r;
    c = mix(c, vec3(0.75, 1.0, 0.95), 0.35 * exp(-r * 0.012));
    float dots = length(fract(rot(0.6) * p / 11.0) - 0.5);
    c *= 1.0 - 0.13 * smoothstep(0.02, -0.02, dots - 0.36 * smoothstep(60.0, 250.0, r));
  }
  // a soft shadow under everything
  if (uParty > 0.5) {
    vec2 l = local(p + vec2(-7, 9), uSlop);
    l *= 1.0 + vec2(uSquash, -uSquash);
    vec2 k = (l - uSB.xy) / uSB.zw * 0.5 + 0.5;
    float s = 0.0;
    for (int i = 0; i < 4; i++) s += textureLod(uS0, k + (vec2(i & 1, i >> 1) - 0.5) * 0.02, 0.0).a * 0.25;
    if (all(greaterThan(k, vec2(0))) && all(lessThan(k, vec2(1)))) c *= 1.0 - 0.45 * s;
  }
  if (uParty > 0.5) {
    // flying slop: beads that shoot out, stick to the screen and run down it
    {
      float d = 1e3;
      vec2 g = vec2(0);
      for (int i = 0; i < 16; i++) {
        float f = float(i),
          a = f * 2.399 + 0.4,
          sp = 125.0 + 150.0 * h11(f + 3.0),
          e = 1.0 - exp(-uSplat * 9.0),
          R = 3.5 + 8.0 * h11(f * 3.0 + 7.0);
        float run = max(0.0, uSplat - 0.35) * (5.0 + 22.0 * h11(f + 21.0));
        vec2 A = vec2(cos(a) * 1.25, sin(a) * 0.8) * sp * e + vec2(0, 4),
          B = A - vec2(0, run);
        vec2 ba = B - A - vec2(0, 0.01),
          v = p - A;
        float h = clamp(dot(v, ba) / dot(ba, ba), 0.0, 1.0),
          k = length(v - ba * h) - R * mix(1.0 - 0.58 * min(1.0, run / 9.0), 1.0, h * h);
        if (k < d) {
          d = k;
          g = (v - ba * h) / R;
        }
      }
      if (d < 0.0) {
        vec3 N = normalize(vec3(g, sqrt(max(0.05, 1.0 - dot(g, g)))));
        c =
          vec3(1.0, 0.03, 0.2) * (0.4 + 0.8 * max(0.0, dot(N, normalize(vec3(-0.45, 0.7, 0.65))))) +
          pow(max(0.0, dot(N, normalize(vec3(-0.25, 0.4, 0.9)))), 50.0);
      }
    }
  }
  // the names
  for (int s = 1; s >= 0; s--) {
    float sh = float(s);
    vec2 q = p + vec2(-4, 5) * sh;
    if (uFade.x > 0.0) {
      vec2 l = local(q, uMarbac);
      float i = clamp(floor(l.x / 1.22 + 3.0), 0.0, 5.0),
        f = smoothstep(0.0, 1.0, uFade.x * 2.2 - i * 0.24);
      l.x -= (1.0 - f) * 0.25;
      if (s == 0 && uParty > 0.5 && abs(l.x) < 3.7) c = mix(c, vec3(0.03, 0.01, 0.09), ink(uM0, uMB, l, 0.095));
      if (take(uM0, uM1, uM2, uMB, l, n, m, x))
        c = mix(c, s == 1 ? c * 0.35 : metal(n, x, p, uMarbac.w), f * (s == 1 ? uParty * 0.8 : 1.0));
    }
    if (uFade.y > 0.0) {
      vec2 l = local(q, uGames);
      float i = clamp(floor(l.x / 1.22 + 2.5), 0.0, 4.0),
        f = smoothstep(0.0, 1.0, uFade.y * 2.2 - i * 0.24);
      l.x -= (1.0 - f) * 0.25;
      if (uTypo > 0.5) {
        if (i == 2.0) l.x += 1.22;
        else if (i == 3.0) l.x -= 1.22;
      } // it was generated, after all
      if (s == 0 && uParty > 0.5 && abs(l.x) < 3.1) c = mix(c, vec3(0.03, 0.01, 0.09), ink(uG0, uGB, l, 0.095));
      if (take(uG0, uG1, uG2, uGB, l, n, m, x))
        c = mix(c, s == 1 ? c * 0.35 : metal(n, x, p, uGames.w), f * (s == 1 ? uParty * 0.8 : 1.0));
    }
  }
  if (uParty > 0.5) {
    // the slop itself, wobbling
    vec2 l = local(p, uSlop);
    l *= 1.0 + vec2(uSquash, -uSquash);
    l += vec2(sin(l.y * 3.0 + uT * 4.0), sin(l.x * 2.4 + uT * 3.4)) * (0.018 + abs(uSquash) * 0.25);
    if (take(uS0, uS1, uS2, uSB, l, n, m, x)) c = toy(n, m, x, p, uSlop.w);
    // eyes, on top, where eyes go
    for (int i = 0; i < 2; i++) {
      float s = i == 0 ? -1.0 : 1.0,
        e = i == 0 ? uEyes.x : uEyes.y;
      if (e <= 0.02) continue;
      vec2 q = l - vec2(s * (i == 0 ? 0.86 : 1.12) - 0.02, i == 0 ? 1.42 : 1.3);
      float R = (i == 0 ? 0.44 : 0.34) * e,
        r = length(q);
      if (r < R + 0.045) c = vec3(0.35, 0.0, 0.09);
      if (r < R) {
        float z = sqrt(max(0.0, 1.0 - r * r / (R * R)));
        c = vec3(1.0) * (0.55 + 0.45 * z) * (1.0 - 0.12 * smoothstep(0.0, -1.0, q.y / R));
        vec2 P = q - uLook * vec2(0.42, 0.4) * R - vec2(0, -0.05 * R);
        float pr = length(P);
        c = mix(c, vec3(0.015), smoothstep(0.5 * R, 0.5 * R - 0.015, pr));
        c = mix(c, vec3(1.0), smoothstep(0.15 * R, 0.15 * R - 0.015, length(P - vec2(-0.16, 0.18) * R)));
      }
    }
    // strings between palm and slop
    if (uStrings > 0.0 && uStrings < 0.8)
      for (int i = 0; i < 7; i++) {
        float f = float(i),
          X = -54.0 + 18.0 * f,
          h = uHand.y - 10.0,
          k = (p.y - h) / (-20.0 - h);
        if (k > 0.0 && k < 1.0) {
          float w = (5.5 - uStrings * 6.5) * (1.0 - 0.8 * sin(k * 3.1416));
          if (abs(p.x - X - 6.0 * sin(k * 3.0 + f)) < w) c = vec3(1.0, 0.04, 0.22) * (0.6 + 0.4 * k);
        }
      }
  }
  for (int s = 1; s >= 0; s--) {
    vec2 q = p + vec2(-9, 11) * float(s);
    if (uHand.y > -330.0 && take(uH0, uH1, uH2, uHB, local(q, uHand), n, m, x))
      c = s == 1 ? c * 0.55 : toy(n, m, x, p, uHand.w);
    if (uThumb.y > -262.0 && take(uT0, uT1, uT2, uTB, local(q, uThumb), n, m, x))
      c = s == 1 ? c * 0.6 : toy(n, m, x, p, uThumb.w);
  }
  if (uDing > 0.0) {
    float a = uThumb.w;
    vec2 T = uThumb.xy + uThumb.z * vec2(cos(a) * -0.3 - sin(a) * 1.45, sin(a) * -0.3 + cos(a) * 1.45);
    vec2 v = p - T;
    c += vec3(1.0, 1.0, 0.85) * (star(v, 74.0 * uDing) * 2.5 + star(rot(0.785) * v, 34.0 * uDing));
  }
  c += uFlash * vec3(1.0, 0.75, 0.9) * 0.8;
  o = vec4(max(c, 0.0) * uDim, 1);
}
