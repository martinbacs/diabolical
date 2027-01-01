#include "kit.glsl"
// The Pelvic Saint: a pelvis worn as a skull, hung from its own spine.
uniform int uPiece;
float disp(vec3 p, float d, float k) {
  return d < 0.12
    ? d + k * (fbm3(p * 9.0) - 0.5) * 0.055 + k * 0.03 * (abs(fbm3(p * vec3(5.0, 3.0, 5.0) + 4.0) - 0.5) - 0.1)
    : d;
}
vec2 skull(vec3 p) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = cone(q, vec3(0, 0.66, 0.02), vec3(0, -0.22, -0.16), 0.3, 0.12);
  {
    float y = clamp(round((p.y - 0.1) / 0.17), -1.0, 3.0) * 0.17 + 0.1;
    d = smin(d, ell(vec3(p.x, p.y - y, p.z + 0.2 + 0.02 * y), vec3(0.07, 0.075, 0.17)), 0.05);
    vec3 h = vec3(q.x - 0.15 - 0.03 * y, p.y - y - 0.05, p.z + 0.26);
    d = smax(d, -(length(h) - 0.042), 0.03);
  }
  vec3 w = q - vec3(0.62, 0.46, 0.02);
  w.xy = rot(0.42) * w.xy;
  w.xz = rot(-0.5) * w.xz;
  float wing = ell(w, vec3(0.42, 0.68, 0.2));
  wing = smax(wing, -ell(w - vec3(-0.03, 0.07, -0.19), vec3(0.35, 0.55, 0.2)), 0.05);
  d = smin(d, wing, 0.12);
  {
    float k = -1.0;
    float br = sx > 0.0 ? 1.0 : 0.0;
    vec3 a = vec3(0.86, 0.93, 0.02),
      b = vec3(1.24, 1.16, -0.06),
      c = vec3(1.46, 1.62, -0.2),
      e = vec3(1.3, 2.15, -0.42);
    float an = atan(q.z + 0.05, q.x - 1.1);
    float hr = 0.93 + 0.07 * sin(length(q.xy - a.xy) * 38.0);
    float h = smin(cone(q, a, b, 0.17 * hr, 0.125 * hr), cone(q, b, c, 0.125 * hr, 0.085 * hr), 0.05);
    if (br < 0.5) h = smin(h, cone(q, c, e, 0.085 * hr, 0.008), 0.04);
    else
      h = smax(
        h,
        dot(q - c, normalize(vec3(0.2, 1, 0))) + 0.14 + 0.05 * sin(q.x * 50.0) + 0.04 * sin(q.z * 70.0),
        0.02
      );
    d = smin(d, h, 0.09);
  }
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 a = vec3(0.36 + f * 0.13, 1.02 - 0.02 * f * f, 0.02);
    d = smin(d, cone(q, a, a + vec3(0.02 + 0.06 * f, 0.34 - 0.05 * f, -0.1), 0.055, 0.006), 0.04);
  }
  vec3 c = q - vec3(0.8, -0.04, -0.02);
  d = smin(d, length(c) - 0.2, 0.08);
  d = smax(d, -(length(c - vec3(0.1, -0.02, -0.13)) - 0.15), 0.03);
  vec3 e = q - vec3(0.37, -0.27, -0.16);
  e.xy = rot(0.3) * e.xy;
  float ring = length(vec2(length(e.xy * vec2(0.82, 1.25)) - 0.23, e.z + 0.2 * e.x)) - 0.095;
  d = smin(d, ring, 0.08);
  d = smax(d, -ell(e, vec3(0.225, 0.18, 0.6)), 0.05);
  d = smin(d, cone(q, vec3(0.1, -0.02, -0.33), vec3(0.78, 0.05, -0.22), 0.045, 0.11), 0.07);
  d = smin(d, cone(q, vec3(0, -0.3, -0.24), vec3(0, -0.6, -0.3), 0.085, 0.06), 0.07);
  d = smin(
    d,
    smin(
      cone(q, vec3(0.58, -0.42, -0.1), vec3(0.62, -0.8, -0.22), 0.12, 0.085),
      cone(q, vec3(0.62, -0.8, -0.22), vec3(0.5, -1.24, -0.42), 0.085, 0.008),
      0.05
    ),
    0.08
  );
  d = smin(d, cone(q, vec3(0.03, -0.6, -0.28), vec3(0.52, -0.5, -0.14), 0.065, 0.08), 0.06);
  d = smax(d, -cone(q, vec3(0.2, 0.5, -0.36), vec3(0.3, 0.02, -0.42), 0.05, 0.02), 0.05);
  d = smax(d, -cone(q, vec3(0.9, 0.7, -0.2), vec3(0.72, 0.2, -0.3), 0.045, 0.02), 0.05);
  vec2 r = vec2(disp(p, d, 1.0), BONE);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(0.05 + f * 0.1, -0.6 + f * 0.025, -0.29 + 0.03 * f);
    float L = 0.08 + 0.42 * pow(h11(f * 7.3 + sx * 2.0), 2.0) + 0.1 * step(3.5, f);
    r = U(r, vec2(cone(q, a, a + vec3(0.015, -L, -0.07), 0.038, 0.004), TOOTH));
  }
  {
    vec3 u = q - vec3(0.35, -0.26, 0.02);
    r = U(r, vec2(ell(u, vec3(0.026, 0.1, 0.05)), FIRE));
    float y = clamp(round((p.y - 0.1) / 0.17), -1.0, 3.0) * 0.17 + 0.1;
    vec3 h = vec3(q.x - 0.15 - 0.03 * y, p.y - y - 0.05, p.z + 0.2);
    r = U(r, vec2(length(h) - 0.026, FIRE));
  }
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    r = SU(
      r,
      vec2(
        muscle(q, vec3(0.3 + 0.2 * f, 0.2 - 0.1 * f, 0.18), vec3(0.5 + 0.16 * f, 1.2, 0.4), 0.05, 0.03, 0.07, 8.0),
        SINEW
      ),
      0.04
    );
  }
  return r;
}
vec2 jaw(vec3 p) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = cone(q, vec3(0.68, 0.42, 0.06), vec3(0.62, -0.02, 0.0), 0.07, 0.11);
  d = smin(d, cone(q, vec3(0.62, -0.02, 0.0), vec3(0.34, -0.36, -0.22), 0.11, 0.1), 0.08);
  d = smin(d, cone(q, vec3(0.34, -0.36, -0.22), vec3(0, -0.5, -0.34), 0.1, 0.12), 0.08);
  d = smin(d, cone(q, vec3(0.0, -0.5, -0.36), vec3(0.0, -0.88, -0.42), 0.09, 0.01), 0.07);
  d = smin(d, cone(q, vec3(0.22, -0.44, -0.28), vec3(0.28, -0.72, -0.36), 0.06, 0.008), 0.05);
  d = smin(d, cone(q, vec3(0.46, -0.26, -0.14), vec3(0.58, -0.5, -0.2), 0.06, 0.008), 0.05);
  vec2 r = vec2(disp(p, d, 1.0), BONE);
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      k = f / 5.0;
    vec3 a = mix(vec3(0.05, -0.42, -0.36), vec3(0.55, -0.06, -0.04), k);
    float L = 0.08 + 0.38 * pow(h11(f * 5.7 + sx * 3.0), 1.6);
    r = U(r, vec2(cone(q, a, a + vec3(-0.01, L, -0.05), 0.036, 0.004), TOOTH));
  }
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    r = SU(
      r,
      vec2(
        muscle(
          q,
          vec3(0.52 - 0.1 * f, -0.05 - 0.1 * f, 0.08),
          vec3(0.56 - 0.13 * f, 0.62, 0.16),
          0.04,
          0.022,
          0.04,
          7.0
        ),
        SINEW
      ),
      0.03
    );
  }
  // a tongue that is a throat
  float s = hose(p, vec3(0, 0.25, 0.25), vec3(0.04, -0.3, -0.1), 0.17, 0.1, 9.0, 0.16);
  r = U(r, vec2(s, SINEW));
  return r;
}
vec2 body(vec3 p) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  // hanging spine
  float zc = 0.42 + 0.12 * sin(p.y * 0.8);
  float id = round(p.y / 0.27);
  float y = p.y - id * 0.27;
  vec3 v = vec3(q.x, y, p.z - zc);
  float d = ell(v, vec3(0.25, 0.115, 0.23));
  d = smin(d, cone(v, vec3(0.1, 0, 0), vec3(0.46, 0.07, 0.06), 0.075, 0.025), 0.06);
  d = smin(d, cone(v, vec3(0, 0, -0.1), vec3(0, -0.11, -0.4), 0.07, 0.018), 0.05);
  d = smin(d, length(v.xz) - 0.13, 0.05);
  vec2 r = vec2(d, BONE);
  // ribs opened like a gate
  {
    float yy = p.y + 0.15;
    float a = atan(-(p.z - 0.3), q.x);
    float R = 1.05 - 0.12 * yy * yy + 0.09 * sx * sin(yy * 2.0);
    float yr = yy + 0.34 * (a + 0.4) - 0.0;
    float n = clamp(round(yr / 0.33), -3.0, 4.0);
    float ry = yr - n * 0.33;
    float ln = length(vec2(q.x * 0.92, (p.z - 0.3) * 1.15));
    float th = 0.058 * (1.1 - 0.35 * a);
    float rib = length(vec2(ln - R * (1.0 - 0.03 * n * n * 0.6), ry)) - th * (1.0 + 0.12 * sin(a * 30.0));
    rib = smax(rib, a - 1.12 - 0.12 * sin(n * 2.3 + sx), 0.05);
    r = SU(r, vec2(rib * 0.72, BONE), 0.07);
  }
  // shoulders
  float sh = muscle(q, vec3(0.1, 1.32, 0.32), vec3(1.5, 1.12, 0.12), 0.3, 0.26, 0.24, 16.0);
  sh = smin(sh, muscle(q, vec3(0.15, 2.1, 0.4), vec3(1.4, 1.2, 0.15), 0.14, 0.13, 0.16, 10.0), 0.12);
  sh = smin(sh, muscle(q, vec3(0.3, 0.7, 0.0), vec3(1.42, 1.08, 0.08), 0.12, 0.17, 0.16, 12.0), 0.1);
  r = SU(r, vec2(sh, SINEW), 0.08);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(0.5 + f * 0.25, 1.42 - 0.05 * f, 0.2);
    r = SU(
      r,
      vec2(cone(q, a, a + vec3(0.12 + 0.08 * f, 0.55 - 0.07 * f + 0.15 * sin(f * 4.0 + sx), 0.05), 0.1, 0.006), BONE),
      0.07
    );
  }
  // the furnace it carries where a child would be
  {
    vec3 c = p - vec3(0, -0.42, 0.12);
    float b = ell(c, vec3(0.52, 0.66, 0.42));
    float k = fbm3(p * 4.0);
    b += 0.05 * sin(c.y * 17.0 + 5.0 * k) * 0.6;
    float cr = abs(vn3(p * 4.2) - 0.5);
    r = SU(r, vec2(b * 0.8, cr < 0.035 || length(c.xy * vec2(1.7, 1.0)) < 0.1 ? FIRE : MEMB), 0.03);
  }
  // fibres across the ribs
  {
    float n = round(q.x / 0.15);
    float xx = q.x - n * 0.15 + 0.03 * sin(p.y * 5.0 + n * 2.0);
    float zz = p.z + 0.25 + 0.35 * q.x * q.x - 0.1 * sin(p.y * 3.0 + n);
    float f = length(vec2(xx, zz)) - 0.017 - 0.012 * sin(p.y * 8.0 + n * 3.0);
    f = max(f, abs(p.y + 0.3) - 1.15 - 0.3 * sin(n * 5.0));
    f = max(f, q.x - 0.85);
    f = max(f, 0.2 - q.x);
    r = SU(r, vec2(f * 0.6, SINEW), 0.05);
  }
  // trunk melting into roots
  float tr = muscle(p, vec3(0, -0.95, 0.35), vec3(0, -2.9, 0.4), 0.4, 0.36, 0.5, 18.0);
  r = SU(r, vec2(tr, SINEW), 0.15);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(0.12 + 0.1 * f, -1.5 - 0.12 * f, 0.1),
      b = vec3(0.5 + 0.33 * f, -2.35 - 0.05 * f, -0.25 - 0.1 * sin(f * 2.0 + sx)),
      c = vec3(0.85 + 0.5 * f + 0.1 * sx, -2.78, -0.3);
    float w = 0.15 - 0.012 * f;
    r = SU(
      r,
      vec2(
        smin(hose(q, a, b, w, w * 0.85, 13.0, 0.13), hose(q, b, c, w * 0.85, 0.04, 13.0, 0.13), 0.06),
        mod(f, 2.0) < 0.5
          ? CABLE
          : SINEW
      ),
      0.06
    );
  }
  // feed lines from the vault
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(0.3 + 0.35 * f, 3.6, 0.5),
      b = vec3(0.42 + 0.3 * f, 2.0 - 0.12 * f * f * 0.3, 0.35 - 0.05 * f),
      c = vec3(0.3 + 0.16 * f, 1.2, 0.0);
    r = U(r, vec2(min(hose(q, a, b, 0.065, 0.06, 26.0, 0.14), hose(q, b, c, 0.06, 0.05, 17.0, 0.14)), CABLE));
  }
  r.x = r.x < 0.1 && r.y != FIRE && r.y != MEMB ? r.x + (fbm3(p * 8.0) - 0.5) * 0.05 : r.x;
  return r;
}
vec2 upper(vec3 p) {
  // shoulder at origin, elbow at y=-1.6
  float d = smin(length(p - vec3(0, 0, 0.05)) - 0.2, cone(p, vec3(0, 0, 0), vec3(0, -1.6, 0), 0.1, 0.085), 0.1);
  d = smin(d, ell(p - vec3(0, -1.6, 0), vec3(0.2, 0.14, 0.15)), 0.08);
  d = smin(d, cone(p, vec3(-0.1, -1.6, 0), vec3(-0.52, -1.42, 0.02), 0.1, 0.006), 0.06);
  vec2 r = vec2(disp(p, d, 1.0), BONE);
  r = SU(r, vec2(muscle(p, vec3(0.1, 0.0, -0.05), vec3(0.05, -1.35, -0.05), 0.12, 0.17, 0.04, 14.0), SINEW), 0.05);
  r = SU(r, vec2(muscle(p, vec3(-0.14, 0.02, 0.05), vec3(-0.08, -1.45, 0.05), 0.14, 0.13, 0.04, 12.0), SINEW), 0.05);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 a = vec3(-0.12, -0.15 - 0.3 * f, 0);
    r = SU(r, vec2(cone(p, a, a + vec3(-0.34 + 0.05 * f, 0.16, 0.0), 0.07, 0.005), BONE), 0.05);
  }
  r = U(r, vec2(hose(p, vec3(0.24, 0.1, -0.05), vec3(0.2, -1.5, -0.12), 0.045, 0.04, 24.0, 0.16), CABLE));
  return r;
}
vec2 fore(vec3 p) {
  // elbow at origin, palm at y=-1.55, claws below
  float d = cone(p, vec3(-0.09, 0, 0), vec3(-0.05, -1.5, 0), 0.095, 0.05);
  d = smin(d, cone(p, vec3(0.1, -0.05, 0.02), vec3(0.07, -1.5, 0), 0.07, 0.075), 0.02);
  vec2 r = vec2(disp(p, d, 1.0), BONE);
  r = SU(r, vec2(muscle(p, vec3(0.02, -0.05, -0.08), vec3(0.0, -1.2, -0.07), 0.09, 0.12, 0.025, 12.0), SINEW), 0.04);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    r = U(
      r,
      vec2(cone(p, vec3(-0.1 + 0.07 * f, -0.5, -0.1), vec3(-0.12 + 0.085 * f, -1.6, -0.1), 0.016, 0.014), SINEW)
    );
  }
  float h = ell(p - vec3(0, -1.6, 0), vec3(0.2, 0.16, 0.1));
  r = SU(r, vec2(h, BONE), 0.06);
  for (int i = 0; i < 5; i++) {
    float f = float(i),
      a = (f - 2.0) * 0.42;
    vec2 u = vec2(sin(a), -cos(a));
    vec3 k0 = vec3(u.x * 0.14, -1.62 + u.y * 0.1, 0),
      k1 = k0 + vec3(u * 0.36 + vec2(u.x * 0.12, 0.1), -0.16),
      k2 = k1 + vec3(u.x * 0.22, -0.3, -0.05),
      k3 = k2 + vec3(u.x * 0.02, -0.33, 0.06);
    float g = smin(cone(p, k0, k1, 0.06, 0.05), length(p - k1) - 0.068, 0.03);
    g = smin(g, cone(p, k1, k2, 0.052, 0.038), 0.03);
    r = SU(r, vec2(g, BONE), 0.03);
    r = U(r, vec2(cone(p, k2, k3, 0.045, 0.003), CABLE));
  }
  return r;
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? body(p)
    : uPiece == 1
      ? skull(p)
      : uPiece == 2
        ? jaw(p)
        : uPiece == 3
          ? upper(p)
          : fore(p);
}
#include "skin.glsl"
#include "bake.glsl"
