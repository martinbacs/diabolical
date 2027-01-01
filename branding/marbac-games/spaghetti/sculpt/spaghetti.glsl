#include "../../../../engine/shaders/sculpt/kit.glsl"
// MARBAC and GAMES in expensive metal, AI SLOP in slop, and a hand with too many fingers.
uniform int uPiece;
const float METAL = 1.0,
  GOO = 2.0,
  WORD = 3.0,
  SKIN = 4.0,
  NAIL = 5.0,
  SHIRT = 6.0,
  SUIT = 7.0;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a,
    q = p - a;
  return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0));
}
// Distance to an arc that starts at angle a and runs l radians counter-clockwise.
float arc(vec2 p, vec2 c, vec2 r, float a, float l) {
  p -= c;
  float k = min(r.x, r.y);
  vec2 q = p / r;
  float t = mod(atan(q.y, q.x) - a, 2.0 * PI);
  if (t < l) {
    float e = length(q);
    return abs(e - 1.0) * mix(k, length(p) / max(e, 0.001), 0.8);
  }
  return min(length(p - r * vec2(cos(a), sin(a))), length(p - r * vec2(cos(a + l), sin(a + l))));
}
// ---- expensive capitals: thick and thin strokes with small sharp serifs
#define T(ax, ay, bx, by, w) (d = min(d, bar(p, vec2(ax, ay), vec2(bx, by), w)))
#define F(X, Y, W)                                                                                                     \
  (d = min(                                                                                                            \
    d,                                                                                                                 \
    max(abs(p.x - (X)) - (W), abs(p.y - (Y)) - 0.032 - 0.05 * pow(max(0.0, 1.0 - abs(p.x - (X)) / (W)), 2.0))          \
  ))
float bar(vec2 p, vec2 a, vec2 b, float w) {
  vec2 e = b - a;
  float L = length(e);
  e /= L;
  vec2 q = p - a;
  float t = dot(q, e);
  return max(abs(q.x * e.y - q.y * e.x) - w, max(-t, t - L));
}
float caps(vec2 p, int c) {
  float d = 1e3;
  if (c == 0) {
    T(-0.44, 0.68, -0.44, -0.68, 0.04);
    T(0.44, 0.68, 0.44, -0.68, 0.1);
    T(-0.44, 0.7, 0.02, -0.62, 0.095);
    T(0.42, 0.7, -0.01, -0.62, 0.04);
    F(-0.44, -0.67, 0.17);
    F(0.44, -0.67, 0.22);
    F(-0.5, 0.67, 0.14);
    F(0.5, 0.67, 0.14);
  } else if (c == 1) {
    T(0.0, 0.76, -0.42, -0.68, 0.04);
    T(-0.03, 0.76, 0.4, -0.68, 0.1);
    T(-0.27, -0.2, 0.25, -0.2, 0.035);
    F(-0.43, -0.67, 0.16);
    F(0.41, -0.67, 0.2);
  } else if (c == 2 || c == 3) {
    T(-0.3, 0.68, -0.3, -0.68, 0.1);
    F(-0.32, -0.67, 0.2);
    F(-0.34, 0.67, 0.16);
    float t = c == 2 ? -0.02 : 0.06;
    d = min(
      d,
      arc(p, vec2(0.06, (0.67 + t) * 0.5), vec2(0.3, (0.67 - t) * 0.5), -PI / 2.0, PI) -
        0.045 -
        0.05 * smoothstep(0.1, 0.35, p.x)
    );
    T(-0.3, 0.67, 0.07, 0.67, 0.035);
    T(-0.3, t, 0.07, t, 0.035);
    if (c == 2) T(0.02, -0.02, 0.44, -0.7, 0.09);
    else {
      d = min(
        d,
        arc(p, vec2(0.08, -0.305), vec2(0.36, 0.365), -PI / 2.0, PI) - 0.045 - 0.055 * smoothstep(0.1, 0.4, p.x)
      );
      T(-0.3, -0.67, 0.09, -0.67, 0.035);
    }
    if (c == 2) F(0.45, -0.67, 0.12);
  } else if (c == 4 || c == 5) {
    d = arc(p, vec2(0.06, 0), vec2(0.52, 0.67), 0.72, 4.85) - 0.045 - 0.06 * smoothstep(0.0, -0.4, p.x);
    if (c == 4) {
      T(0.46, 0.72, 0.46, 0.34, 0.03);
    } else {
      T(0.46, 0.72, 0.46, 0.36, 0.03);
      T(0.44, -0.02, 0.44, -0.6, 0.095);
      F(0.42, -0.04, 0.2);
    }
  } else if (c == 6) {
    T(-0.28, 0.68, -0.28, -0.68, 0.1);
    T(-0.4, 0.67, 0.34, 0.67, 0.035);
    T(-0.4, -0.67, 0.38, -0.67, 0.035);
    T(-0.28, 0.02, 0.2, 0.02, 0.035);
    T(0.34, 0.7, 0.34, 0.42, 0.03);
    T(0.38, -0.7, 0.38, -0.38, 0.03);
    T(0.2, 0.15, 0.2, -0.11, 0.03);
  } else if (c == 8) {
    T(0.0, 0.68, 0.0, -0.68, 0.1);
    F(0.0, -0.67, 0.21);
    F(0.0, 0.67, 0.21);
  } // I
  else if (c == 9) {
    T(-0.28, 0.68, -0.28, -0.68, 0.1);
    F(-0.28, 0.67, 0.2);
    T(-0.4, -0.67, 0.38, -0.67, 0.035);
    T(0.38, -0.7, 0.38, -0.36, 0.03);
  } // L
  else if (c == 10) {
    float a = abs(p.x);
    d = arc(p, vec2(0), vec2(0.54, 0.67), 0.0, 2.0 * PI) - 0.04 - 0.065 * smoothstep(0.1, 0.5, a);
  } // O
  else if (c == 11) {
    T(-0.28, 0.68, -0.28, -0.68, 0.1);
    F(-0.28, -0.67, 0.21);
    F(-0.32, 0.67, 0.16);
    d = min(d, arc(p, vec2(0.08, 0.32), vec2(0.32, 0.35), -PI / 2.0, PI) - 0.045 - 0.055 * smoothstep(0.1, 0.38, p.x));
    T(-0.28, 0.67, 0.09, 0.67, 0.035);
    T(-0.28, -0.03, 0.09, -0.03, 0.035);
  } // P
  else {
    d =
      arc(p, vec2(0, 0.335), vec2(0.31, 0.335), 0.6, PI * 1.5 - 0.6) -
      0.05 -
      0.045 * smoothstep(-0.1, -0.25, p.x) * step(0.0, p.y);
    d = min(
      d,
      arc(p, vec2(0, -0.335), vec2(0.35, 0.335), -PI + 0.45, PI * 1.5 - 0.45) -
        0.05 -
        0.055 * smoothstep(0.1, 0.3, p.x) * step(p.y, 0.0)
    );
    T(0.3, 0.72, 0.3, 0.42, 0.03);
    T(-0.34, -0.72, -0.34, -0.4, 0.03);
  }
  return d;
}
vec2 metal(vec3 p, int which) {
  float n = which == 0 ? 6.0 : which == 1 ? 5.0 : 7.0,
    w = 1.22,
    i = clamp(floor(p.x / w + n * 0.5), 0.0, n - 1.0);
  vec2 l = vec2(p.x - (i + 0.5 - n * 0.5) * w, p.y);
  int k = int(i);
  int c =
    which == 0
      ? k == 0
        ? 0
        : k == 1
          ? 1
          : k == 2
            ? 2
            : k == 3
              ? 3
              : k == 4
                ? 1
                : 4
      : which == 1
        ? k == 0
          ? 5
          : k == 1
            ? 1
            : k == 2
              ? 0
              : k == 3
                ? 6
                : 7
        : k == 0
          ? 1
          : k == 1
            ? 8
            : k == 2
              ? -1
              : k == 3
                ? 7
                : k == 4
                  ? 9
                  : k == 5
                    ? 10
                    : 11;
  float d = c < 0 ? 0.6 : caps(l, c) - 0.012,
    z = abs(p.z) - 0.16;
  float b = smax(d, z + max(0.0, d + 0.07) * 1.1, 0.035);
  if (d > 0.2) b = min(b, max(min(l.x + w * 0.5, w * 0.5 - l.x), 0.1));
  return vec2(b * 0.7, METAL);
}
// ---- food
const float NOODLE = 8.0,
  MEAT = 9.0,
  HAIR = 10.0,
  EYE = 11.0,
  LEAF = 12.0,
  PLATE = 13.0,
  TIE = 14.0,
  LIP = 15.0,
  DARK = 16.0;
// Two layers of strands wandering over a surface. Returns their height, 0..1.
float strands(vec2 p, float k) {
  float h = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 q = rot(f * 1.15 + 0.4) * p + f * 3.7;
    q += (vec2(vn(q * 1.3 + f), vn(q * 1.3 + 9.0 - f)) - 0.5) * 1.5;
    float s = fract(q.y * k) - 0.5;
    h = max(h, sqrt(max(0.0, 1.0 - s * s * 6.5)) * (0.72 + 0.28 * vn(q * 2.1 + f * 5.0)));
  }
  return h;
}
vec2 pasta(vec3 p, float d, vec2 uvw, float k) {
  float h = strands(uvw, k);
  return vec2(d - 0.085 * h, h > 0.42 ? NOODLE : GOO);
}
vec2 word(vec2 p) {
  float w = 1e3;
  vec2 q;
  q = p - vec2(-0.42, 0.66);
  w = min(
    seg(q, vec2(0, 0.44), vec2(-0.36, -0.38)),
    min(seg(q, vec2(0, 0.44), vec2(0.36, -0.38)), seg(q, vec2(-0.2, -0.14), vec2(0.2, -0.14)))
  );
  q = p - vec2(0.52, 0.66);
  w = min(w, seg(q, vec2(0, 0.42), vec2(0, -0.38)));
  q = p - vec2(-1.5, -0.56);
  w = min(
    w,
    min(
      arc(q, vec2(0, 0.23), vec2(0.3, 0.24), 0.5, PI * 1.5 - 0.5),
      arc(q, vec2(0, -0.24), vec2(0.32, 0.23), -PI + 0.5, PI * 1.5 - 0.5)
    )
  );
  q = p - vec2(-0.54, -0.56);
  w = min(w, min(seg(q, vec2(-0.22, 0.46), vec2(-0.22, -0.46)), seg(q, vec2(-0.22, -0.46), vec2(0.24, -0.46))));
  q = p - vec2(0.42, -0.56);
  w = min(w, abs(length(q * vec2(1.16, 0.92)) - 0.42) * 0.95);
  q = p - vec2(1.46, -0.56);
  w = min(
    w,
    min(seg(q, vec2(-0.22, 0.46), vec2(-0.22, -0.48)), arc(q, vec2(-0.04, 0.21), vec2(0.32, 0.25), -PI / 2.0, PI))
  );
  w = min(w, min(seg(q, vec2(-0.22, 0.46), vec2(-0.04, 0.46)), seg(q, vec2(-0.22, -0.04), vec2(-0.04, -0.04))));
  return vec2(w, 0);
}
vec2 slop(vec3 p) {
  float d = ell(p - vec3(0, -0.05, 0.3), vec3(2.3, 1.4, 0.4));
  for (int i = 0; i < 13; i++) {
    float f = float(i),
      a = f * 0.4833 + 0.2 * h11(f + 2.0),
      L = 0.12 + 0.4 * h11(f * 3.1 + 1.0);
    vec2 u = vec2(cos(a), sin(a)),
      e = u * vec2(2.1, 1.25);
    vec3 A = vec3(e, 0.3),
      B = vec3(e + u * L, 0.3);
    float r = 0.1 + 0.1 * h11(f * 5.0 + 4.0);
    d = smin(d, smin(cone(p, A, B, r * 0.9, r * 0.5), length((p - B) * vec3(1, 1, 1.3)) - r, 0.1), 0.2);
  }
  for (int i = 0; i < 5; i++) {
    float f = float(i),
      x = -1.6 + 0.8 * f + 0.2 * h11(f),
      L = 0.2 + 0.5 * h11(f * 7.7 + 2.0),
      r = 0.06 + 0.03 * h11(f + 9.0);
    vec3 A = vec3(x, -1.1, 0.24),
      B = vec3(x, -1.3 - L, 0.2);
    d = smin(d, smin(cone(p, A, B, r * 1.3, r * 0.7), length(p - B) - r * 1.3, 0.07), 0.14);
  }
  vec2 r = vec2(d, GOO);
  // a nest of spaghetti around the words
  float rad = length(p.xy * vec2(0.62, 1.0));
  {
    float b = ell(p - vec3(0, 0, 0.16), vec3(2.12, 1.36, 0.36));
    if (b < 0.3) {
      vec2 n = pasta(p, b, p.xy, 4.6);
      r = U(r, n);
    } else r = U(r, vec2(b - 0.1, NOODLE));
  }
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      a = f * 2.4 + 0.3;
    vec2 c = vec2(cos(a) * 1.95, sin(a) * 1.12);
    float R = 0.2 + 0.07 * h11(f + 3.0);
    float m = length(p - vec3(c, -0.12)) - R;
    if (m < 0.15) m += (fbm3(p * 9.0) - 0.5) * 0.1;
    r = U(r, vec2(m, MEAT));
  }
  for (int i = 0; i < 3; i++) {
    vec3 q = p - vec3(-1.15 + float(i) * 0.17, 1.02 + 0.12 * sin(float(i) * 3.0), -0.32);
    q.xy = rot(float(i) * 1.1 - 0.5) * q.xy;
    r = U(r, vec2(ell(q, vec3(0.2, 0.1, 0.03 + 0.02 * abs(sin(q.x * 9.0)))), LEAF));
  }
  // the words: strands laid side by side along every letter
  float w = word(p.xy).x + 0.016 * sin(p.x * 7.0 + p.y * 5.0);
  float tr = w < 0.27 ? abs(abs(w - 0.105) - 0.068) : w - 0.24;
  if (w >= 0.27) tr = w - 0.173;
  float hz = 0.4 + 0.03 * sin(p.x * 9.0 + w * 30.0) + 0.03 * sin(p.y * 8.0 - w * 20.0) - w * w * 1.1;
  float l = length(vec2(tr, p.z + hz)) - 0.066;
  float core = max(w - 0.2, abs(p.z + 0.18) - 0.2);
  r = U(r, vec2(core, GOO));
  r = U(r, vec2(l, WORD));
  return vec2(r.x * 0.62, r.y);
}
vec2 plate(vec3 p) {
  float d = max(
    length(p.xz * vec2(1.0, 1.0)) - 2.5,
    abs(p.y + 0.62 - 0.12 * smoothstep(1.4, 2.5, length(p.xz))) - 0.05
  );
  vec2 r = vec2(d * 0.8, PLATE);
  float b = ell(p - vec3(0, -0.45, 0), vec3(1.85, 0.85, 1.5));
  if (b < 0.3) r = U(r, pasta(p, b, vec2(atan(p.x, -p.z + 0.6) * 1.7, p.y * 1.6 + p.x * 0.2), 4.2) * vec2(1.0));
  else r = U(r, vec2(b - 0.1, NOODLE));
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 c = vec3(-1.15 + f * 0.6, -0.12 + 0.34 * sin(f * 1.7 + 0.4), -1.02 - 0.12 * cos(f * 2.0));
    float m = length(p - c) - 0.25;
    if (m < 0.15) m += (fbm3(p * 8.0) - 0.5) * 0.1;
    r = U(r, vec2(m, MEAT));
  }
  if (r.y != PLATE) r.x = max(r.x, -(p.y + 0.6));
  return vec2(r.x * 0.62, r.y);
}
// ---- the man. He does not exist, and it shows. v picks one of four moments, each wrong in its own way.
vec2 man(vec3 p, int v) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float m = v == 0 ? 0.12 : v == 1 ? 1.0 : v == 2 ? 0.62 : 0.2,
    bulge = v == 0 ? 0.35 : v == 3 ? 1.0 : 0.0,
    odd = v == 2 ? 1.0 : 0.0;
  float d = ell(p - vec3(0, 0.48, 0.12), vec3(0.74, 0.94, 0.8));
  d = smin(d, ell(p - vec3(0, -0.12 - 0.12 * m, 0.0), vec3(0.55, 0.52, 0.6)), 0.2);
  d = smin(
    d,
    ell(
      q - vec3(0.4 + 0.08 * bulge, -0.02 - 0.04 * bulge, -0.4),
      vec3(0.22 + 0.12 * bulge, 0.2 + 0.1 * bulge, 0.22 + 0.1 * bulge)
    ),
    0.16
  );
  d = smin(d, cone(q, vec3(0.08, 0.56, -0.66), vec3(0.48, 0.55, -0.46), 0.09, 0.08), 0.12);
  vec3 N = p - vec3(0.07 * odd, 0, 0);
  d = smin(d, cone(N, vec3(0, 0.46, -0.68), vec3(0, 0.14, -0.95), 0.07, 0.125), 0.09);
  d = smin(d, length(vec3(abs(N.x) - 0.1, N.y - 0.11, N.z + 0.84)) - 0.08, 0.05);
  d = smax(d, -(length(vec3(abs(N.x) - 0.055, N.y - 0.045, N.z + 0.95)) - 0.035), 0.03);
  d = smin(d, ell(q - vec3(0.8, 0.28, 0.12), vec3(0.09, 0.23, 0.15)), 0.06);
  d = smin(d, cone(p, vec3(0, -0.3, 0.12), vec3(0, -1.3, 0.2), 0.4, 0.42), 0.12);
  // eyes, set in lids
  float big = odd * (sx > 0.0 ? 0.06 : -0.025);
  vec3 ec = vec3(0.29, 0.36 - (sx > 0.0 ? 0.07 * odd : 0.0), -0.53),
    E = q - ec;
  float R = 0.17 + big;
  d = smax(d, -ell(E - vec3(0, 0, -0.17), vec3(R * 1.05, R * 0.72, 0.17)), 0.05);
  float lid = length(E) - R - 0.028;
  float slit = ell(E - vec3(0, -0.005, -R), vec3(R * 0.92, v == 3 ? 0.028 : 0.085 + big * 0.7, 0.2));
  d = smin(d, smax(lid, -slit, 0.015), 0.03);
  // mouth
  vec3 M = p - vec3(0.1 * odd, -0.33 - 0.1 * m, -0.56);
  vec2 mr = vec2(0.21 + 0.05 * m + 0.07 * odd, 0.03 + 0.2 * m);
  d = smax(d, -ell(M, vec3(mr, 0.42)), 0.03);
  float e2 = (length(M.xy / mr) - 1.0) * min(mr.x, mr.y * 1.6 + 0.03);
  float lip = length(vec2(e2, M.z + 0.07 + 0.35 * M.x * M.x * -1.0)) - 0.052;
  d += 0.012 * (fbm3(p * vec3(7.0, 9.0, 7.0)) - 0.5);
  d += 0.006 * sin(p.y * 60.0 + 4.0 * sin(p.x * 5.0)) * smoothstep(0.78, 0.95, p.y) * step(p.z, -0.2);
  vec2 r = vec2(d, SKIN);
  r = SU(r, vec2(lip, LIP), 0.045);
  r = U(r, vec2(length(E) - R, EYE));
  r = U(r, vec2(ell(M - vec3(0, 0, 0.12), vec3(mr * 1.05 + 0.02, 0.12)), DARK));
  if (m > 0.3) {
    float tw = odd > 0.5 ? 0.052 : 0.072,
      n = clamp(round(M.x / tw), -6.0, 6.0);
    vec3 t = vec3(M.x - n * tw, M.y - mr.y * 0.78 + n * n * 0.004, M.z + 0.03);
    r = U(r, vec2(max(ell(t, vec3(tw * 0.56, 0.085, 0.05)), length(M.xy / (mr * 1.02)) - 1.0), SHIRT));
    if (odd > 0.5) {
      t.y = M.y + mr.y * 0.72;
      r = U(r, vec2(max(ell(t, vec3(tw * 0.56, 0.08, 0.05)), length(M.xy / (mr * 1.02)) - 1.0), SHIRT));
    }
  }
  // moustache, eyebrows, side parting
  float cb = 0.014 * sin(q.x * 70.0 + p.y * 40.0);
  float mu =
    smin(
      cone(q, vec3(0.03, -0.06, -0.86), vec3(0.28, -0.13, -0.76), 0.1, 0.085),
      cone(q, vec3(0.28, -0.13, -0.76), vec3(0.52, -0.05 - 0.16 * (v == 3 ? sx : 0.0), -0.55), 0.085, 0.015),
      0.05
    ) +
    cb;
  r = SU(r, vec2(mu * 0.9, HAIR), 0.02);
  r = SU(
    r,
    vec2(cone(q, vec3(0.12, 0.6, -0.78), vec3(0.5, 0.62 + 0.05 * sx * odd, -0.55), 0.045, 0.028) + cb * 0.7, HAIR),
    0.02
  );
  if (v == 2 && sx > 0.0)
    r = SU(r, vec2(cone(q, vec3(0.2, 0.77, -0.72), vec3(0.48, 0.76, -0.55), 0.034, 0.02) + cb * 0.7, HAIR), 0.02);
  float ha =
    ell(p - vec3(-0.02, 0.6, 0.22), vec3(0.86, 0.96, 0.92)) +
    0.02 * sin(p.x * 48.0 + p.z * 30.0 + 6.0 * p.y) +
    0.03 * sin(p.x * 9.0 + 1.0);
  ha = smax(ha, -(p.y - 1.0 + 0.16 * p.x + 1.25 * max(0.0, p.z + 0.5)), 0.06);
  ha = smax(ha, -(p.y - 0.2), 0.05);
  r = SU(r, vec2(ha * 0.8, HAIR), 0.03);
  // suit
  float s = ell(p - vec3(0, -1.95, 0.35), vec3(1.95, 0.92, 0.72));
  float V = q.x - 0.05 - 0.42 * clamp(p.y + 1.75, 0.0, 1.0);
  r = U(r, vec2(smax(s, -V * 0.9 + 0.0, 0.03), SUIT));
  r = U(r, vec2(s + 0.05, SHIRT));
  r = U(
    r,
    vec2(
      smax(abs(length((p - vec3(0, 0, 0.16)).xz) - 0.47) - 0.03, abs(p.y + 1.0 + 0.35 * (p.z + 0.3)) - 0.13, 0.04),
      SHIRT
    )
  );
  r = U(
    r,
    vec2(
      smin(
        ell(p - vec3(0, -1.22, -0.36), vec3(0.13, 0.11, 0.09)),
        cone(p, vec3(0, -1.3, -0.36), vec3(0, -2.4, -0.52), 0.07, 0.17),
        0.04
      ),
      TIE
    )
  );
  return vec2(r.x * 0.8, r.y);
}
// ---- the whole name laid out in loose spaghetti on an empty plate (used by the Supper intro)
// One pen stroke is a handful of separate strands lying side by side, crossing over each other, none of them the same length.
float laid(float s, float v, float z, float len, float seed) {
  float d = 1e3;
  if (abs(v) > 0.36 || s < -0.36 || s > len + 0.36)
    return length(vec3(max(abs(v) - 0.2, 0.0), max(max(-s, s - len) - 0.2, 0.0), max(abs(z) - 0.1, 0.0)));
  for (int k = 0; k < 7; k++) {
    float f = float(k),
      a = h11(seed * 7.3 + f * 3.1),
      b = h11(seed * 3.7 + f * 5.9 + 1.0);
    float e = clamp(s, -0.03 - 0.13 * a * a, len + 0.03 + 0.13 * b * b),
      o = (f - 3.0) * 0.029;
    float w = o + 0.045 * sin(e * (3.2 + 3.0 * a) + b * 6.3) + 0.016 * sin(e * 11.0 + a * 20.0),
      h = 0.03 - 0.075 * b - 0.04 * sin(e * (4.0 + 3.0 * b) + a * 6.3 + f);
    d = min(d, length(vec3(s - e, v - w, z - h)) - 0.033 - 0.004 * a);
  }
  return d;
}
// The strokes of M A R B C G E S, one unit high and centred: a line from xy to zw, or, where BOW has a length, an arc (centre, radii).
const vec4 PEN[28] = vec4[28](
  vec4(-0.3, -0.46, -0.27, 0.46),
  vec4(-0.27, 0.46, 0.0, -0.12),
  vec4(0.0, -0.12, 0.27, 0.46),
  vec4(0.27, 0.46, 0.3, -0.46),
  vec4(-0.3, -0.46, 0.0, 0.48),
  vec4(0.0, 0.48, 0.3, -0.46),
  vec4(-0.19, -0.14, 0.19, -0.14),
  vec4(-0.22, -0.46, -0.22, 0.46),
  vec4(-0.22, 0.46, 0.03, 0.46),
  vec4(-0.22, 0.0, 0.03, 0.0),
  vec4(0.03, 0.23, 0.24, 0.23),
  vec4(0.02, 0.0, 0.29, -0.46),
  vec4(-0.22, -0.46, -0.22, 0.46),
  vec4(-0.22, 0.46, 0.0, 0.46),
  vec4(-0.22, 0.03, 0.02, 0.03),
  vec4(-0.22, -0.46, 0.02, -0.46),
  vec4(0.0, 0.245, 0.22, 0.215),
  vec4(0.02, -0.215, 0.27, 0.245),
  vec4(0.03, 0.0, 0.31, 0.46),
  vec4(0.03, 0.0, 0.31, 0.46),
  vec4(0.26, -0.3, 0.26, -0.13),
  vec4(0.25, -0.11, 0.09, -0.11),
  vec4(-0.22, -0.46, -0.22, 0.46),
  vec4(-0.22, 0.46, 0.25, 0.46),
  vec4(-0.22, 0.01, 0.17, 0.01),
  vec4(-0.22, -0.46, 0.27, -0.46),
  vec4(0.0, 0.225, 0.24, 0.235),
  vec4(0.0, -0.235, 0.26, 0.225)
);
const vec2 BOW[28] = vec2[28](
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(-1.571, 3.142),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(-1.571, 3.142),
  vec2(-1.571, 3.142),
  vec2(0.85, 4.583),
  vec2(1.05, 4.75),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.0, 0.0),
  vec2(0.5, 4.212),
  vec2(-2.642, 4.212)
);
const ivec2 NAME[11] = ivec2[11](
  ivec2(0, 4),
  ivec2(4, 3),
  ivec2(7, 5),
  ivec2(12, 6),
  ivec2(4, 3),
  ivec2(18, 1),
  ivec2(19, 3),
  ivec2(4, 3),
  ivec2(0, 4),
  ivec2(22, 4),
  ivec2(26, 2)
); // first stroke, how many
float letter(vec3 p, int k) {
  float w = 1e3;
  ivec2 g = NAME[k];
  for (int i = 0; i < 6; i++) {
    if (i >= g.y) break;
    vec4 a = PEN[g.x + i];
    vec2 b = BOW[g.x + i];
    float s,
      v,
      l,
      m = 1.0;
    if (b.y > 0.0) {
      vec2 q = (p.xy - a.xy) / a.zw;
      float R = (a.z + a.w) * 0.5,
        e = length(q),
        t = mod(atan(q.y, q.x) - b.x + (2.0 * PI - b.y) * 0.5, 2.0 * PI) - (2.0 * PI - b.y) * 0.5;
      s = t * R;
      l = b.y * R;
      v = (e - 1.0) * mix(min(a.z, a.w), length(p.xy - a.xy) / max(e, 0.001), 0.8);
      m = 0.85;
    } else {
      vec2 e = a.zw - a.xy,
        q = p.xy - a.xy;
      l = length(e);
      e /= l;
      s = dot(q, e);
      v = e.x * q.y - e.y * q.x;
    }
    w = min(w, laid(s, v, p.z, l, float(k * 13 + i)) * m);
  }
  return w;
}
// Letters too far away to matter are left out altogether, which keeps the soft shadows on the plate clean.
float words(vec3 p) {
  float best = 1e3;
  for (int r = 0; r < 2; r++) {
    vec3 a = p - vec3(0, r == 0 ? 0.66 : -0.66, 0);
    if (abs(a.y) > 1.1) continue;
    float n = r == 0 ? 6.0 : 5.0,
      x = a.x / 0.92 + n * 0.5,
      i0 = floor(x),
      side = fract(x) > 0.5 ? 1.0 : -1.0;
    for (int j = 0; j < 2; j++) {
      float i = i0 + side * float(j);
      if (i < 0.0 || i >= n) continue;
      int k = int(i) + r * 6;
      vec3 q = vec3(a.x - (i + 0.5 - n * 0.5) * 0.92, a.yz);
      q.xy = rot((h11(float(k) * 3.1) - 0.5) * 0.13) * q.xy;
      best = min(best, letter(q, k));
    }
  }
  return best;
}
vec2 platter(vec3 p) {
  float e = (length(p.xy / vec2(4.35, 2.72)) - 1.0) * 2.72;
  vec2 r = vec2(max(e, abs(p.z - 0.19 + 0.2 * smoothstep(-0.45, -0.06, e)) - 0.05) * 0.7, PLATE);
  float w = words(p / 1.15) * 1.15;
  return U(r, vec2(w * 0.8, WORD));
}
// ---- the hand
float finger(vec3 p, vec3 a, vec3 b, vec3 c, float r) {
  return smin(
    smin(cone(p, a, b, r * 1.05, r * 0.95), cone(p, b, c, r * 0.95, r * 0.8), 0.04),
    length(p - b) - r * 1.06,
    0.05
  );
}
vec2 arm(vec3 p, vec2 r) {
  float d = cone(p, vec3(0, -0.5, 0.05), vec3(0, -1.6, 0.1), 0.46, 0.36);
  r.x = smin(r.x, d, 0.2);
  float a = length((p - vec3(0, 0, 0.1)).xz * vec2(1.0, 1.15));
  r = U(r, vec2(smax(abs(a - 0.47 - 0.03 * (-1.25 - p.y)) - 0.04, abs(p.y + 1.5) - 0.2, 0.04), SHIRT));
  r = U(r, vec2(smax(abs(a - 0.56 - 0.09 * (-1.6 - p.y)) - 0.05, abs(p.y + 2.6) - 1.0, 0.05), SUIT));
  r = U(r, vec2(length(p - vec3(0.2, -1.5, -0.38)) - 0.055, METAL));
  return r;
}
vec2 slap(vec3 p) {
  float d = smin(
    ell(p - vec3(0, 0.02, 0), vec3(0.8, 0.82, 0.27)),
    ell(p - vec3(0, 0.4, 0.0), vec3(0.86, 0.42, 0.22)),
    0.12
  );
  vec2 nail = vec2(1e3, NAIL);
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      x = (f - 2.5) * 0.262,
      a = (f - 2.5) * 0.125,
      L = 1.2 - 0.075 * (f - 2.7) * (f - 2.7);
    vec2 u = vec2(sin(a), cos(a));
    vec3 A = vec3(x, 0.55 - 0.02 * abs(f - 2.5), -0.02),
      B = A + vec3(u * L * 0.5, -0.07),
      C = A + vec3(u * L, -0.02);
    d = smin(d, finger(p, A, B, C, 0.145), 0.06);
    vec3 q = p - C - vec3(-u * 0.03, -0.085);
    q.xy = mat2(u.y, u.x, -u.x, u.y) * q.xy;
    nail = U(nail, vec2(ell(q, vec3(0.075, 0.105, 0.04)), NAIL));
    d = smax(d, -(length((p - B - vec3(0, 0, -0.16)) * vec3(0.35, 2.4, 1.0)) - 0.05), 0.03);
  }
  d = smin(d, finger(p, vec3(-0.55, -0.25, 0.0), vec3(-1.05, 0.12, -0.06), vec3(-1.3, 0.55, -0.02), 0.165), 0.14);
  nail = U(nail, vec2(ell(p - vec3(-1.29, 0.53, -0.13), vec3(0.085, 0.115, 0.04)), NAIL));
  return U(arm(p, vec2(d * 0.9, SKIN)), nail);
}
vec2 fork(vec3 p) {
  float d = ell(p - vec3(0, -0.05, 0.1), vec3(0.66, 0.7, 0.34));
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      y = 0.42 - 0.19 * f;
    vec3 q = p - vec3(0, y, 0);
    d = smin(
      d,
      finger(
        q,
        vec3(0.62 - 0.03 * f, 0, 0.0),
        vec3(0.3, 0.01, -0.33),
        vec3(-0.36 + 0.05 * f, 0.0, -0.3),
        0.115 - 0.003 * f
      ),
      0.035
    );
  }
  d = smin(d, finger(p, vec3(-0.4, 0.05, 0.0), vec3(-0.36, 0.42, -0.22), vec3(0.02, 0.56, -0.36), 0.15), 0.1);
  vec2 r = vec2(d * 0.9, SKIN);
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    r = U(r, vec2(ell(p - vec3(-0.36 + 0.05 * f, 0.42 - 0.19 * f, -0.4), vec3(0.085, 0.055, 0.04)), NAIL));
  }
  r = arm(p, r);
  float k = cone(p, vec3(-0.05, 0.3, -0.14), vec3(0.02, 1.25, -0.2), 0.05, 0.045);
  k = smin(k, ell(p - vec3(0.02, 1.36, -0.2), vec3(0.2, 0.14, 0.05)), 0.08);
  for (int i = 0; i < 5; i++) {
    float x = -0.15 + 0.085 * float(i);
    k = min(
      k,
      cone(p, vec3(0.02 + x, 1.42, -0.2), vec3(0.02 + x * 1.15 + 0.03 * sin(float(i) * 4.0), 1.95, -0.26), 0.026, 0.016)
    );
  }
  r = U(r, vec2(k, METAL));
  float b = ell(p - vec3(0.04, 1.72, -0.2), vec3(0.34, 0.26, 0.28));
  if (b < 0.25) r = U(r, pasta(p, b, vec2(p.x * 0.4 + 0.6, p.y * 1.9 + 0.35 * p.x), 4.4));
  else r = U(r, vec2(b - 0.1, NOODLE));
  return vec2(r.x * 0.75, r.y);
}
vec2 map(vec3 p) {
  return uPiece < 2
    ? metal(p, uPiece)
    : uPiece == 2
      ? slop(p)
      : uPiece == 3
        ? slap(p)
        : uPiece == 4
          ? fork(p)
          : uPiece == 5
            ? metal(p, 2)
            : uPiece == 6
              ? plate(p)
              : uPiece > 10
                ? platter(p)
                : man(p, uPiece - 7);
}
void skin(vec3 p, vec3 n, float m, float ao, float cav, out vec3 a, out float g, out float e) {
  float f = fbm3(p * 6.0),
    f2 = fbm3(p * 19.0);
  e = 0.0;
  g = 0.9;
  if (m < 1.5) {
    a = vec3(0.9);
    g = 1.0;
  } else if (m < 2.5) {
    a = mix(vec3(0.62, 0.03, 0.01), vec3(0.85, 0.13, 0.02), f);
    a = mix(a, vec3(0.95, 0.4, 0.1), smoothstep(0.62, 0.7, f2) * 0.5);
    g = 1.0;
  } else if (m < 3.5 || m > 7.5 && m < 8.5) {
    a = mix(vec3(0.93, 0.62, 0.2), vec3(1.0, 0.82, 0.42), f);
    if (m > 7.0) a = mix(a, vec3(0.85, 0.2, 0.03), smoothstep(0.45, 0.62, fbm3(p * 3.0 + 5.0)) * 0.6);
    if (m > 7.0 && (uPiece == 2 || uPiece > 10)) a *= vec3(0.8, 0.4, 0.2);
    g = 0.95;
  } else if (m < 4.5) {
    a = mix(vec3(0.72, 0.4, 0.27), vec3(0.86, 0.55, 0.4), f);
    a = mix(a, vec3(0.75, 0.24, 0.18), smoothstep(0.5, 0.7, fbm3(p * 3.0 + 2.0)) * 0.4);
    a = mix(a, vec3(0.5, 0.2, 0.13), clamp(cav * 0.8, 0.0, 0.5));
    g = 0.45 + 0.3 * f2;
  } else if (m < 5.5) a = vec3(0.93, 0.72, 0.62);
  else if (m < 6.5) {
    a = vec3(0.88, 0.86, 0.82);
    g = 0.35;
  } else if (m < 7.5) {
    a = mix(
      vec3(0.05, 0.06, 0.1),
      vec3(0.28, 0.31, 0.42),
      smoothstep(0.9, 0.97, cos(p.x * (uPiece > 6 ? 38.0 : 0.0) + atan(p.x, -p.z) * (uPiece > 6 ? 0.0 : 26.0)))
    );
    g = 0.2;
  } else if (m < 9.5) {
    a = mix(vec3(0.2, 0.07, 0.03), vec3(0.42, 0.18, 0.08), f2);
    g = 0.6;
  } else if (m < 10.5) {
    a = mix(vec3(0.24, 0.08, 0.02), vec3(0.56, 0.24, 0.07), f2);
    g = 0.6;
  } else if (m < 11.5) {
    vec3 c = vec3(0.29, 0.36, -0.53);
    vec2 q = vec2(abs(p.x) - c.x + 0.02 * sign(p.x), p.y - c.y + 0.02);
    if (uPiece == 9 && p.x > 0.0) q.y += 0.07;
    float r = length(q);
    a = mix(vec3(0.9, 0.86, 0.82), vec3(0.7, 0.25, 0.2), smoothstep(0.1, 0.19, r) * 0.5);
    a = mix(a, vec3(0.16, 0.3, 0.34), smoothstep(0.078, 0.07, r));
    a = mix(a, vec3(0.01), smoothstep(0.038, 0.032, r));
    g = 1.0;
  } else if (m < 12.5) {
    a = vec3(0.06, 0.3, 0.05);
    g = 0.6;
  } else if (m < 13.5) {
    a = vec3(0.86, 0.86, 0.84);
    g = 0.9;
  } else if (m < 14.5) {
    a = mix(vec3(0.4, 0.02, 0.04), vec3(0.75, 0.55, 0.2), step(0.8, sin((p.x + p.y) * 32.0)));
    g = 0.5;
  } else if (m < 15.5) {
    a = vec3(0.68, 0.24, 0.2);
    g = 0.8;
  } else {
    a = vec3(0.06, 0.005, 0.005);
    g = 0.6;
  }
  e = (m - 1.0) / 16.0;
} // the glow channel carries which material this is; see the shaders
#include "../../../../engine/shaders/sculpt/bake.glsl"
