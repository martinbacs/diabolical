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
  } else {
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
vec2 metal(vec3 p, bool m) {
  float n = m ? 6.0 : 5.0,
    w = 1.22,
    i = clamp(floor(p.x / w + n * 0.5), 0.0, n - 1.0);
  vec2 l = vec2(p.x - (i + 0.5 - n * 0.5) * w, p.y);
  int k = int(i);
  int c = m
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
    : k == 0
      ? 5
      : k == 1
        ? 1
        : k == 2
          ? 0
          : k == 3
            ? 6
            : 7;
  float d = caps(l, c) - 0.028,
    z = abs(p.z) - 0.16;
  float b = smax(d, z + max(0.0, d + 0.07) * 1.1, 0.035);
  if (d > 0.2) b = min(b, max(min(l.x + w * 0.5, w * 0.5 - l.x), 0.1));
  return vec2(b * 0.7, METAL);
}
// ---- slop
vec2 slop(vec3 p) {
  float d = ell(p - vec3(0, -0.05, 0.25), vec3(2.25, 1.35, 0.42));
  for (int i = 0; i < 13; i++) {
    float f = float(i),
      a = f * 0.4833 + 0.2 * h11(f + 2.0),
      L = 0.18 + 0.42 * h11(f * 3.1 + 1.0);
    vec2 u = vec2(cos(a), sin(a)),
      e = u * vec2(2.05, 1.2);
    vec3 A = vec3(e, 0.25),
      B = vec3(e + u * L, 0.25);
    float r = 0.13 + 0.12 * h11(f * 5.0 + 4.0);
    d = smin(d, smin(cone(p, A, B, r * 0.9, r * 0.55), length((p - B) * vec3(1, 1, 1.2)) - r, 0.12), 0.22);
  }
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      x = -1.7 + 0.68 * f + 0.2 * h11(f),
      L = 0.25 + 0.55 * h11(f * 7.7 + 2.0),
      r = 0.075 + 0.04 * h11(f + 9.0);
    vec3 A = vec3(x, -1.05, 0.2),
      B = vec3(x, -1.25 - L, 0.16);
    d = smin(d, smin(cone(p, A, B, r * 1.3, r * 0.7), length(p - B) - r * 1.35, 0.08), 0.16);
  }
  d += 0.018 * sin(p.x * 5.0 + 1.0) * sin(p.y * 6.0 + p.x * 2.0);
  vec2 r = vec2(d, GOO);
  float w = 1e3;
  vec2 q;
  q = p.xy - vec2(-0.42, 0.62);
  w = min(
    seg(q, vec2(0, 0.42), vec2(-0.34, -0.36)),
    min(seg(q, vec2(0, 0.42), vec2(0.34, -0.36)), seg(q, vec2(-0.2, -0.12), vec2(0.2, -0.12)))
  ); // A
  q = p.xy - vec2(0.5, 0.62);
  w = min(w, seg(q, vec2(0, 0.4), vec2(0, -0.36))); // I
  q = p.xy - vec2(-1.42, -0.55);
  w = min(
    w,
    min(
      arc(q, vec2(0, 0.22), vec2(0.29, 0.23), 0.5, PI * 1.5 - 0.5),
      arc(q, vec2(0, -0.23), vec2(0.31, 0.22), -PI + 0.5, PI * 1.5 - 0.5)
    )
  ); // S
  q = p.xy - vec2(-0.5, -0.55);
  w = min(w, min(seg(q, vec2(-0.22, 0.44), vec2(-0.22, -0.44)), seg(q, vec2(-0.22, -0.44), vec2(0.24, -0.44)))); // L
  q = p.xy - vec2(0.42, -0.55);
  w = min(w, abs(length(q * vec2(1.18, 0.92)) - 0.4) * 0.95); // O
  q = p.xy - vec2(1.4, -0.55);
  w = min(
    w,
    min(seg(q, vec2(-0.22, 0.44), vec2(-0.22, -0.46)), arc(q, vec2(-0.04, 0.2), vec2(0.3, 0.24), -PI / 2.0, PI))
  );
  w = min(w, min(seg(q, vec2(-0.22, 0.44), vec2(-0.04, 0.44)), seg(q, vec2(-0.22, -0.04), vec2(-0.04, -0.04)))); // P
  float l = length(vec2(w, (p.z + 0.16) * 0.8)) - 0.165;
  r = l < r.x + 0.02 ? vec2(min(l, r.x), WORD) : r;
  r.x = min(r.x, smin(l, d, 0.07));
  return vec2(r.x * 0.8, r.y);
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
vec2 thumb(vec3 p) {
  float d = ell(p - vec3(0, -0.05, 0.1), vec3(0.68, 0.72, 0.36));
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
        0.112 - 0.003 * f
      ),
      0.035
    );
  }
  d = smin(
    d,
    smin(
      cone(p, vec3(-0.05, 0.3, 0.02), vec3(-0.12, 0.85, -0.06), 0.3, 0.235),
      cone(p, vec3(-0.12, 0.85, -0.06), vec3(-0.27, 1.3, 0.06), 0.235, 0.225),
      0.08
    ),
    0.12
  );
  vec2 nail = vec2(1e3, NAIL);
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    nail = U(nail, vec2(ell(p - vec3(-0.36 + 0.05 * f, 0.42 - 0.19 * f, -0.4), vec3(0.085, 0.055, 0.04)), NAIL));
  }
  {
    vec3 q = p - vec3(-0.26, 1.31, -0.14);
    q.xy = rot(-0.3) * q.xy;
    nail = U(nail, vec2(ell(q, vec3(0.145, 0.18, 0.05)), NAIL));
  }
  return U(arm(p, vec2(d * 0.9, SKIN)), nail);
}
vec2 map(vec3 p) {
  return uPiece < 2
    ? metal(p, uPiece == 0)
    : uPiece == 2
      ? slop(p)
      : uPiece == 3
        ? slap(p)
        : thumb(p);
}
void skin(vec3 p, vec3 n, float m, float ao, float cav, out vec3 a, out float g, out float e) {
  e = 0.0;
  g = 0.9;
  if (m < 1.5) a = vec3(0.9);
  else if (m < 2.5) a = vec3(1.0, 0.16, 0.48);
  else if (m < 3.5) a = vec3(1.0, 0.86, 0.12);
  else if (m < 4.5) {
    a = vec3(1.0, 0.62, 0.07);
    g = 0.6;
    a = mix(a, vec3(0.85, 0.3, 0.03), clamp(cav * 0.8, 0.0, 0.5));
  } else if (m < 5.5) a = vec3(1.0, 0.83, 0.5);
  else if (m < 6.5) {
    a = vec3(0.93);
    g = 0.3;
  } else {
    a = mix(vec3(0.05, 0.06, 0.12), vec3(0.3, 0.33, 0.45), smoothstep(0.93, 0.97, cos(atan(p.x, -p.z) * 26.0)));
    g = 0.25;
  }
  g = m < 1.5 ? 1.0 : g;
  e = (m - 1.0) / 16.0;
} // the glow channel carries which material this is; see scene.glsl
#include "../../../../engine/shaders/sculpt/bake.glsl"
