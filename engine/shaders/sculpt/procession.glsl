#include "kit.glsl"
// The road to the Saint, and what lives on it. uPiece 0: the far choir, 1: the near columns, 2: a hanging slab, 3: the gate.
// 0 and 1 repeat sideways, so everything in them is placed by cell and read from two neighbouring cells.
uniform int uPiece;
float spine(vec3 p, float s) {
  float id = round(p.y / s);
  vec3 v = vec3(abs(p.x), p.y - id * s, p.z) / s;
  float d = ell(v, vec3(0.62, 0.36, 0.55));
  d = smin(d, cone(v, vec3(0.3, 0, 0), vec3(1.25, 0.25, 0.1), 0.22, 0.06), 0.2);
  d = smin(d, cone(v, vec3(0, 0, -0.3), vec3(0, -0.4, -1.25), 0.2, 0.05), 0.2);
  d = smin(d, length(v.xz) - 0.3, 0.15);
  return d * s * 0.85;
}
// A bowed colossus: horned skull, open ribs, arms that became roots. h: its own number, 0..1.
vec2 figure(vec3 p, float h, float w) {
  float lean = (h - 0.5) * 0.5;
  p.x -= lean * smoothstep(1.0, 5.0, p.y);
  float s = 0.86 + 0.3 * h;
  p /= s;
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  vec2 r = vec2(muscle(p, vec3(0, 1.7, 0.2), vec3(0, -0.6, 0.3), 0.42, 0.5, 1.05, 20.0), SINEW);
  {
    float yy = p.y - 2.55;
    float a = atan(-p.z, q.x),
      R = 0.86 - 0.16 * yy * yy,
      yr = yy + 0.3 * (a + 0.4),
      n = clamp(round(yr / 0.25), -3.0, 3.0),
      ry = yr - n * 0.25;
    float rib =
      length(vec2(length(vec2(q.x * 0.95, p.z * 1.2)) - R * (1.0 - 0.035 * n * n * 0.6), ry)) - 0.055 * (1.2 - 0.3 * a);
    rib = smax(rib, a - 1.2 - 0.1 * sin(n * 2.0 + sx + h * 9.0), 0.05);
    r = SU(r, vec2(rib * 0.7, BONE), 0.07);
  }
  r = SU(r, vec2(spine(p - vec3(0, 0, 0.35), 0.24) + max(0.0, p.y - 4.2), BONE), 0.05);
  {
    vec3 c = p - vec3(0, 1.62, -0.18);
    r = SU(r, vec2(ell(c, vec3(0.46, 0.5, 0.36)) + 0.02 * sin(c.y * 19.0 + 3.0 * fbm3(p * 3.0)), MEMB), 0.05);
  }
  float sh = smin(
    muscle(q, vec3(0.1, 3.35, 0.12), vec3(1.22, 3.12, 0.05), 0.26, 0.24, 0.27, 14.0),
    ell(q - vec3(1.2, 3.1, 0.02), vec3(0.34, 0.36, 0.32)),
    0.1
  );
  r = SU(r, vec2(sh, SINEW), 0.08);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 a = vec3(0.5 + f * 0.25, 3.42 - 0.04 * f, 0.1);
    r = SU(r, vec2(cone(q, a, a + vec3(0.14 + 0.1 * f, 0.62 - 0.1 * f, 0.05), 0.09, 0.005), BONE), 0.06);
  }
  // arms: folded in one, reaching down in the next
  {
    float k = step(0.5, fract(h * 7.0));
    vec3 e = mix(vec3(1.5, 1.9, -0.1), vec3(1.62, 1.75, 0), k),
      w = mix(vec3(0.2, 2.35, -0.95), vec3(1.25, 0.35, -0.25), k);
    float arm = smin(
      muscle(q, vec3(1.22, 3.05, 0), e, 0.2, 0.23, 0.12, 10.0),
      muscle(q, e, w, 0.13, 0.16, 0.07, 10.0),
      0.06
    );
    r = SU(r, vec2(arm, SINEW), 0.06);
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      vec3 d = mix(vec3(-0.04 - 0.03 * f, 0.5 - 0.06 * f, -0.03), vec3((f - 1.4) * 0.2, -0.62, -0.1), k);
      r = SU(r, vec2(cone(q, w + vec3(0, 0, -0.04 * f), w + d, 0.055, 0.015), BONE), 0.04);
    }
  }
  // the bowed head, crowned with its own hip bone
  {
    vec3 c = p - vec3(0, 4.15, -0.22);
    c.yz = rot(-0.28) * c.yz;
    c.xy = rot(lean * 0.7) * c.xy;
    if (w > 0.5 && w < 1.5) c.y = -c.y - 0.25;
    if (w > 1.5) c.xy = rot(0.32 * sx) * (c.xy - vec2(sx * 0.34, 0));
    vec3 u = vec3(abs(c.x), c.yz);
    float d = ell(u, vec3(0.42, 0.54, 0.46));
    d = smin(d, ell(u - vec3(0, -0.42, -0.12), vec3(0.25, 0.34, 0.3)), 0.12);
    d = smax(d, -ell(u - vec3(0.17, -0.06, -0.42), vec3(0.115, 0.13, 0.2)), 0.05);
    d = smax(d, -ell(u - vec3(0, -0.28, -0.46), vec3(0.05, 0.1, 0.14)), 0.03);
    d = smin(
      d,
      smin(
        cone(u, vec3(0.3, 0.28, 0), vec3(0.82, 0.62, 0.0), 0.15, 0.1),
        cone(u, vec3(0.82, 0.62, 0), vec3(0.72 + 0.3 * h, 1.35 + 0.3 * h, -0.1), 0.1, 0.008),
        0.06
      ),
      0.08
    );
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      d = smin(
        d,
        cone(u, vec3(0.08 + 0.12 * f, 0.45 - 0.05 * f, -0.05), vec3(0.1 + 0.2 * f, 0.95 - 0.12 * f, 0.0), 0.05, 0.005),
        0.04
      );
    }
    r = SU(r, vec2(d, BONE), 0.04);
    float n = clamp(round(u.x / 0.075), 0.0, 3.0);
    r = U(
      r,
      vec2(
        cone(u, vec3(n * 0.075, -0.58, -0.36), vec3(n * 0.075, -0.86 - 0.08 * h11(n + h * 9.0), -0.38), 0.03, 0.004),
        TOOTH
      )
    );
  }
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(0.2 + 0.1 * f, 0.9 - 0.1 * f, -0.1),
      b = vec3(0.7 + 0.24 * f, 0.1, -0.2 - 0.1 * sin(f * 2.0 + sx)),
      c = vec3(1.05 + 0.38 * f, -0.7, -0.2);
    r = SU(
      r,
      vec2(
        smin(hose(q, a, b, 0.15, 0.12, 13.0, 0.13), hose(q, b, c, 0.12, 0.07, 13.0, 0.13), 0.06),
        mod(f, 2.0) < 0.5
          ? CABLE
          : SINEW
      ),
      0.06
    );
  }
  r.x *= s;
  return r;
}
const float CELL = 5.0;
vec2 choir(vec3 p) {
  vec2 r = vec2(p.y + 0.28 + 0.12 * fbm(p.xz * 2.0) - 0.2 * smoothstep(0.2, 1.6, p.z), STONE);
  float b = floor(p.x / CELL);
  for (int i = 0; i < 2; i++) {
    float id = b + float(i) + (fract(p.x / CELL) < 0.5 ? -1.0 : 0.0) + 0.0;
    id = b + (i == 0 ? 0.0 : fract(p.x / CELL) < 0.5 ? -1.0 : 1.0);
    float w = mod(id, 3.0),
      h = h11(w * 13.7 + 2.0);
    vec3 c = p - vec3((id + 0.5) * CELL, 0, 0.5 * h);
    r = SU(r, figure(c, h, w), 0.1);
    // a broken spire of pipes behind each pair
    vec3 k = c - vec3(CELL * 0.5, 0, 2.1);
    float top = 3.2 + 2.6 * h11(w * 3.0 + 5.0);
    float a = atan(k.z, k.x),
      n = round(a / 0.785),
      aa = a - n * 0.785,
      rr = length(k.xz);
    vec2 e = vec2(rr * cos(aa) - 0.42, rr * sin(aa));
    float d = length(e) - 0.17 * (1.0 - 0.14 * abs(sin(k.y * (11.0 + n))));
    d = max(d, k.y - top + 0.6 * h11(n + w * 9.0));
    r = SU(r, vec2(d * 0.65, CABLE), 0.1);
    // cables from horn to horn
    for (int j = 0; j < 3; j++) {
      float f = float(j),
        x = clamp(k.x, -CELL * 0.5, CELL * 0.5),
        y = 4.9 + 0.35 * f - (1.0 - pow(x / (CELL * 0.5), 2.0)) * (0.9 + 0.5 * h11(w + f * 3.0));
      r = U(
        r,
        vec2(
          (length(vec2(p.y - y, p.z - 0.6 - 0.4 * f)) - 0.035 - 0.01 * abs(sin(p.x * 20.0))) * 0.6 +
            max(0.0, abs(k.x) - CELL * 0.5) * 0.7,
          CABLE
        )
      );
    }
  }
  if (r.x < 0.12) r.x += (fbm3(p * 5.0) - 0.5) * 0.06;
  return r;
}
const float COL = 6.0;
vec2 columns(vec3 p) {
  vec2 r = vec2(9.0, STONE);
  float b = floor(p.x / COL);
  for (int i = 0; i < 2; i++) {
    float id = b + (i == 0 ? 0.0 : fract(p.x / COL) < 0.5 ? -1.0 : 1.0),
      w = mod(id, 3.0),
      h = h11(w * 5.1 + 8.0);
    vec3 k = p - vec3((id + 0.5) * COL + 0.5 * (h - 0.5), 0, 0);
    k.x += 0.16 * sin(p.y * 0.9 + h * 7.0);
    float fr = 0.3 + 0.45 * exp(-p.y * 1.3) + 0.4 * smoothstep(4.4, 6.2, p.y) + 0.04 * sin(p.y * 2.3 + h * 9.0),
      a = atan(k.z, k.x) + p.y * 0.25 + h * 6.0,
      s = 2.0 * PI / 8.0,
      ai = round(a / s),
      aa = a - ai * s,
      rr = length(k.xz);
    vec2 e = vec2(rr * cos(aa) - fr, rr * sin(aa));
    float d =
      length(e) - fr * 0.38 * (1.0 - (mod(ai, 3.0) < 0.5 ? 0.15 * abs(sin(p.y * 17.0)) : 0.04 * sin(p.y * 7.0 + ai)));
    d = min(d, rr - fr);
    r = SU(r, vec2(d * 0.6, mod(ai, 3.0) < 0.5 ? CABLE : mod(ai, 3.0) < 1.5 ? SINEW : BONE), 0.1);
    vec3 sp = k - vec3(0.12 * sin(h * 20.0), 0, -fr - 0.12);
    r = SU(r, vec2(spine(sp, 0.36), BONE), 0.08);
    // faces grown into the bone
    for (int j = 0; j < 2; j++) {
      float f = float(j);
      vec3 u = k - vec3((f - 0.5) * 0.5, 1.5 + 2.0 * f + h, -fr - 0.1);
      u.xy = rot((h - 0.5) * 0.8) * u.xy;
      u.x = abs(u.x);
      float fc = ell(u, vec3(0.25, 0.42, 0.22));
      fc = smax(fc, -ell(u - vec3(0.1, 0.05, -0.2), vec3(0.075, 0.11, 0.15)), 0.04);
      fc = smax(fc, -ell(u - vec3(0, -0.24, -0.18), vec3(0.08, 0.2, 0.16)), 0.04);
      r = SU(r, vec2(fc * 0.8, BONE), 0.1);
    }
    // half ribs reaching across the road
    for (int j = 0; j < 3; j++) {
      float f = float(j);
      for (int m = 0; m < 2; m++) {
        float g = m == 0 ? 1.0 : -1.0;
        vec3 u = vec3(k.x * g, k.yz);
        float y0 = 3.6 + 0.75 * f,
          R = 1.5 - 0.2 * f;
        vec2 c = u.xy - vec2(0.1, y0 - 0.2 * f);
        float an = atan(c.y, c.x),
          l = length(c - vec2(R, 0.0));
        float an2 = atan(c.y, c.x - R);
        float dd =
          length(vec2(l - R, u.z + 0.05)) -
          0.1 * (0.35 + 0.65 * smoothstep(-0.1, 2.4, an2)) * (1.0 + 0.1 * sin(an2 * 22.0));
        dd = max(dd, -c.y);
        dd = max(dd, -(an2 - 0.5 - 0.4 * h));
        r = SU(r, vec2(dd * 0.7, BONE), 0.1);
      }
    }
    // a hanging cage with someone still in it
    {
      vec3 u = p - vec3((id + 1.0) * COL + 0.6 * (h - 0.5) - COL * step(1.0, 0.0), 3.3 + 0.9 * h11(w + 4.0), 0.25);
      if (u.x > COL * 0.5) u.x -= COL;
      float cy = length(vec2(length(u.xz) - 0.03, 0.0));
      float rope = max(length(u.xz) - 0.03, -u.y);
      float an3 = atan(u.z, u.x),
        m = round(an3 / 0.628),
        am = an3 - m * 0.628,
        R = 0.34 * sqrt(max(0.02, 1.0 - u.y * u.y / 0.72));
      vec2 ce = vec2(length(u.xz) * cos(am) - R, length(u.xz) * sin(am));
      float bars = max(length(ce) - 0.026, abs(u.y) - 0.8);
      float ring = length(vec2(length(u.xz) - 0.34 * sqrt(max(0.02, 1.0 - 0.09 / 0.72)), abs(u.y) - 0.3)) - 0.03;
      float who = smin(
        ell(u - vec3(0, 0.3, 0), vec3(0.13, 0.17, 0.13)),
        muscle(u, vec3(0, 0.15, 0), vec3(0, -0.6, 0), 0.13, 0.17, 0.05, 9.0),
        0.05
      );
      r = U(r, vec2(min(rope, min(bars, ring)) * 0.6, CABLE));
      r = U(r, vec2(who, SINEW));
    }
    // heads heaped at its feet
    for (int j = 0; j < 5; j++) {
      float f = float(j);
      vec3 u =
        k -
        vec3(
          (f - 2.0) * 0.42 + 0.1 * sin(f * 9.0 + h * 9.0),
          0.0 + 0.18 * h11(f + w * 7.0),
          -0.55 - 0.12 * mod(f, 2.0)
        );
      u.xy = rot(sin(f * 4.0 + h * 8.0) * 0.6) * u.xy;
      u.x = abs(u.x);
      float fc = smin(ell(u, vec3(0.22, 0.25, 0.24)), ell(u - vec3(0, -0.2, -0.05), vec3(0.14, 0.17, 0.17)), 0.06);
      fc = smax(fc, -ell(u - vec3(0.085, -0.03, -0.2), vec3(0.06, 0.07, 0.12)), 0.03);
      r = SU(r, vec2(fc, BONE), 0.04);
    }
  }
  if (r.x < 0.12) r.x += (fbm3(p * 6.0) - 0.5) * 0.05;
  return r;
}
vec2 slab(vec3 p) {
  // a row of vertebrae you can stand on; top at y=0
  float n = clamp(round(p.x / 0.42), -2.0, 2.0);
  vec3 c = vec3(p.x - n * 0.42, p.y + 0.2, p.z);
  float d = max(max(abs(c.x) - 0.2, abs(c.z) - 0.62), abs(c.y) - 0.17) - 0.035;
  d = smin(d, ell(c - vec3(0, -0.12, -0.55), vec3(0.2, 0.17, 0.18)), 0.06);
  vec2 r = vec2(d * 0.8, STONE);
  r = SU(
    r,
    vec2(cone(c, vec3(0, -0.15, -0.5), vec3(0.1 * n * 0.4, -0.62 - 0.12 * h11(n + 4.0), -0.35), 0.09, 0.008), BONE),
    0.06
  );
  r = SU(r, vec2(hose(p, vec3(-1.05, -0.36, -0.42), vec3(1.05, -0.36, -0.42), 0.075, 0.075, 17.0, 0.2), CABLE), 0.04);
  vec3 q = vec3(abs(p.x), p.yz);
  r = SU(
    r,
    vec2(
      smin(
        cone(q, vec3(0.98, -0.2, -0.2), vec3(1.24, 0.0, -0.25), 0.14, 0.1),
        cone(q, vec3(1.24, 0, -0.25), vec3(1.2, 0.3, -0.25), 0.1, 0.03),
        0.05
      ),
      BONE
    ),
    0.06
  );
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float x = (f - 2.5) * 0.33 + 0.06 * sin(p.y * 7.0 + f * 2.0),
      L = 0.5 + 0.55 * h11(f + 2.0);
    float t = length(vec2(p.x - x, p.z + 0.3)) - 0.03;
    r = SU(r, vec2(max(max(t, p.y + 0.3), -p.y - L - 0.2) * 0.6, SINEW), 0.05);
  }
  if (r.x < 0.1) r.x += (fbm3(p * 9.0) - 0.5) * 0.035;
  return r;
}
vec2 gate(vec3 p) {
  // the way in: a pelvis the size of a church, opened. Floor at y=0
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  vec2 r = vec2(9.0, BONE);
  // wall of flesh and pipe with a tall opening
  float hole = length(vec2(q.x, max(0.0, p.y - 1.05) * 0.8)) - 0.92;
  float wall = max(max(p.z - 0.6, -p.z - 0.05 - 0.1 * sin(p.y * 3.0)), -hole);
  {
    float n = round(p.y / 0.2 + 1.4 * q.x);
    wall = max(wall, q.x - 2.3 - 0.5 * h11(n * 1.7 + sx * 5.0));
    wall -= 0.05 * abs(sin((p.y / 0.2 + 1.4 * q.x) * PI));
  }
  r = U(r, vec2(wall * 0.6, SINEW));
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 a = vec3(1.05 + 0.32 * f, -0.3, -0.1 - 0.05 * f),
      b = vec3(1.25 + 0.34 * f + 0.1 * sin(f * 3.0 + sx), 2.2 + 0.2 * f, -0.25),
      c = vec3(0.5 + 0.42 * f, 4.7 + 0.3 * f, -0.1);
    float w = 0.2 - 0.015 * f;
    r = SU(
      r,
      vec2(
        smin(hose(q, a, b, w, w * 0.9, 15.0, 0.15), hose(q, b, c, w * 0.9, w * 0.6, 17.0, 0.15), 0.1),
        mod(f, 2.0) < 0.5
          ? CABLE
          : SINEW
      ),
      0.08
    );
  }
  // hip bones as gate leaves, spread like wings
  {
    vec3 w = q - vec3(1.25, 3.25, -0.35);
    w.xy = rot(0.5) * w.xy;
    w.xz = rot(-0.4) * w.xz;
    float g = ell(w, vec3(0.72, 1.15, 0.3));
    g = smax(g, -ell(w - vec3(-0.05, 0.1, -0.3), vec3(0.6, 0.95, 0.3)), 0.07);
    g = smax(g, -(length(w - vec3(-0.12, -0.62, -0.05)) - 0.2), 0.05);
    r = SU(r, vec2(g, BONE), 0.1);
  }
  r = SU(
    r,
    vec2(
      smin(
        cone(q, vec3(0.95, 2.4, -0.35), vec3(1.05, 1.1, -0.45), 0.2, 0.13),
        cone(q, vec3(1.05, 1.1, -0.45), vec3(0.86, -0.1, -0.4), 0.13, 0.17),
        0.1
      ),
      BONE
    ),
    0.09
  );
  r = SU(
    r,
    vec2(spine(p - vec3(0, 0, -0.35) - vec3(0, 0, 0.25 * sin(p.y)), 0.42) + max(0.0, 2.55 - p.y) * 1.3, BONE),
    0.1
  );
  // a sleeping face above, horned; its lower jaw is missing, the door is its throat
  {
    vec3 c = p - vec3(0, 3.15, -0.62);
    vec3 u = vec3(abs(c.x), c.yz);
    float d = ell(u, vec3(0.62, 0.78, 0.55));
    d = smin(d, ell(u - vec3(0.38, -0.45, -0.1), vec3(0.24, 0.4, 0.3)), 0.14);
    d = smax(d, -ell(u - vec3(0.26, -0.1, -0.5), vec3(0.19, 0.13, 0.24)), 0.05);
    d = smax(d, -ell(u - vec3(0, -0.42, -0.52), vec3(0.07, 0.16, 0.2)), 0.04);
    d = smin(d, cone(u, vec3(0.05, 0.1, -0.55), vec3(0.5, 0.18, -0.38), 0.07, 0.08), 0.08);
    d = smin(
      d,
      smin(
        cone(u, vec3(0.42, 0.5, 0), vec3(1.25, 0.95, -0.1), 0.24, 0.16),
        cone(u, vec3(1.25, 0.95, -0.1), vec3(1.5, 2.1, -0.3), 0.16, 0.01),
        0.1
      ),
      0.12
    );
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      d = smin(
        d,
        cone(u, vec3(0.07 + 0.13 * f, 0.68 - 0.07 * f, -0.1), vec3(0.1 + 0.26 * f, 1.5 - 0.2 * f, -0.1), 0.07, 0.006),
        0.05
      );
    }
    r = SU(r, vec2(d, BONE), 0.05);
    for (int i = 0; i < 7; i++) {
      float f = float(i);
      vec3 a = vec3(0.06 + 0.115 * f, -0.78 + 0.012 * f * f, -0.32 + 0.05 * f);
      float L = 0.25 + 0.6 * pow(h11(f * 5.3 + sx * 2.0), 1.5);
      r = U(r, vec2(cone(u, a, a + vec3(0.02, -L, -0.03), 0.05, 0.005), TOOTH));
    }
    r = U(r, vec2(ell(u - vec3(0.26, -0.12, -0.3), vec3(0.05, 0.035, 0.06)), FIRE));
  }
  // steps of bowed heads
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 u = q - vec3(1.25 + 0.38 * f, 0.08 + 0.1 * h11(f + sx * 2.0), -0.75);
    u.xy = rot(sin(f * 4.0 + sx) * 0.5) * u.xy;
    float x = abs(u.x);
    u.x = x;
    float fc = smin(ell(u, vec3(0.24, 0.28, 0.26)), ell(u - vec3(0, -0.22, -0.05), vec3(0.15, 0.18, 0.18)), 0.06);
    fc = smax(fc, -ell(u - vec3(0.095, -0.03, -0.22), vec3(0.065, 0.08, 0.13)), 0.03);
    r = SU(r, vec2(fc, BONE), 0.04);
  }
  if (r.x < 0.1 && r.y != FIRE) r.x += (fbm3(p * 6.0) - 0.5) * 0.06;
  return r;
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? choir(p)
    : uPiece == 1
      ? columns(p)
      : uPiece == 2
        ? slab(p)
        : gate(p);
}
#include "skin.glsl"
#include "bake.glsl"
