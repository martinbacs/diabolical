#include "kit.glsl"
// The Saint's children. Every organ does another organ's job. All face right (+x).
// 0 husk: runs. 1 wing and 2 moth: a hand-winged lung. 3 stalk and 4 petal: a throat that spits. 5 cocoon. 6 lobe: half of a lung in the road. 7 hulk: the matron.
uniform int uPiece;
// Where the husk's spine runs: high over the shoulders, arched over the waist, low at the hip.
float back(float x) {
  return 0.3 + 0.2 * smoothstep(-0.95, -0.15, x) - 0.05 * smoothstep(0.0, 0.5, x);
}
vec2 husk(vec3 p) {
  // a ribcage that learned to run; its open end is the mouth. Starved: deep at the chest, nothing but spine at the waist, and drawn small, so its parts are few
  float y = back(p.x);
  vec2 r = vec2(
    max(length(vec2(p.y - y, p.z - 0.02)) - 0.062 - 0.018 * cos(p.x * 42.0), abs(p.x + 0.2) - 0.72) * 0.7,
    BONE
  );
  r = SU(r, vec2(cone(p, vec3(0.42, 0.16, 0.12), vec3(-0.4, 0.36, 0.08), 0.13, 0.03), CABLE), 0.03); // what is inside is nearly black, so that the ribs count
  for (int i = 0; i < 3; i++) {
    float f = float(i),
      R = 0.19 + 0.085 * f,
      at = -0.24 + 0.33 * f,
      top = back(at),
      x = p.x - at + 0.42 * (p.y - top);
    float rib = length(vec2(length((p.yz - vec2(top - R, 0)) * vec2(1, 1.1)) - R, x)) - 0.07;
    r = SU(r, vec2(rib * 0.65, BONE), 0.025);
  }
  r = SU(r, vec2(ell(p - vec3(-0.8, 0.22, 0), vec3(0.15, 0.17, 0.16)), BONE), 0.06);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec3 k = vec3(-0.5 + 0.42 * f, back(-0.5 + 0.42 * f) + 0.02, 0);
    r = SU(r, vec2(cone(p, k, k + vec3(-0.3, 0.27 + 0.06 * f, 0), 0.075, 0.006), BONE), 0.03);
  }
  // jaws: three long finger bones around the open end, closing sideways
  for (int i = 0; i < 3; i++) {
    float f = float(i) - 1.0;
    vec3 k0 = vec3(0.46, 0.2 + 0.24 * f, -0.1),
      k1 = vec3(0.96, 0.21 + 0.44 * f, -0.18),
      k2 = vec3(1.46 - 0.04 * f * f, 0.16 + 0.2 * f, -0.1);
    float g = smin(cone(p, k0, k1, 0.09, 0.07), length(p - k1) - 0.095, 0.03);
    g = smin(g, cone(p, k1, k2, 0.075, 0.008), 0.03);
    r = SU(r, vec2(g, BONE), 0.02);
  }
  r = U(r, vec2(ell(p - vec3(0.7, 0.2, 0.02), vec3(0.25, 0.25, 0.16)), FIRE));
  r = SU(r, vec2(hose(p, vec3(-0.9, 0.28, 0), vec3(-1.36, 0.62, 0.05), 0.06, 0.012, 7.0, 0.1), CABLE), 0.04);
  if (r.x < 0.06 && r.y != FIRE) r.x += (fbm3(p * 4.0) - 0.5) * 0.02;
  return r;
}
vec2 hulk(vec3 p) {
  // the ribs of the matron, heavy and deep: four ribs, a spine, three pairs of finger bones for jaws
  vec2 r = vec2(cone(p, vec3(-0.8, 0.12, 0.12), vec3(0.4, 0.18, 0.14), 0.1, 0.17), CABLE); // what is inside is nearly black, so that the ribs count
  for (int i = 0; i < 4; i++) {
    float f = float(i),
      R = 0.33 + 0.055 * f,
      x = p.x + 0.66 - 0.34 * f + 0.2 * (p.y - 0.1);
    float rib = length(vec2(length(p.yz - vec2(0.12, 0)) - R, x)) - 0.075;
    rib = smax(rib, -(p.y + 0.5 - 0.05 * f), 0.05);
    r = SU(r, vec2(rib * 0.7, BONE), 0.03);
  }
  r = SU(r, vec2(cone(p, vec3(-0.85, 0.42, 0.02), vec3(0.45, 0.58, 0.02), 0.07, 0.1), BONE), 0.05);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 k = vec3(-0.68 + 0.34 * f, 0.44 + 0.045 * f, 0);
    r = SU(r, vec2(cone(p, k, k + vec3(-0.24, 0.34 + 0.03 * f, 0), 0.095, 0.008), BONE), 0.04);
  }
  // jaws: a fan of finger bones around the open end, closing sideways
  for (int i = 0; i < 3; i++) {
    float f = float(i) - 1.0;
    vec3 k0 = vec3(0.46, 0.2 + 0.24 * f, -0.12),
      k1 = vec3(0.96, 0.22 + 0.46 * f, -0.2),
      k2 = vec3(1.42 - 0.04 * f * f, 0.17 + 0.2 * f, -0.12);
    float g = smin(cone(p, k0, k1, 0.11, 0.085), length(p - k1) - 0.115, 0.03);
    g = smin(g, cone(p, k1, k2, 0.09, 0.01), 0.03);
    r = SU(r, vec2(g, BONE), 0.02);
  }
  r = U(r, vec2(ell(p - vec3(0.66, 0.2, 0.04), vec3(0.24, 0.27, 0.18)), FIRE));
  r = SU(r, vec2(hose(p, vec3(-0.8, 0.14, 0), vec3(-1.3, 0.46, 0.05), 0.12, 0.025, 7.0, 0.12), CABLE), 0.06);
  if (r.x < 0.06 && r.y != FIRE) r.x += (fbm3(p * 4.0) - 0.5) * 0.03;
  return r;
}
vec2 wing(vec3 p) {
  // shoulder at the origin, a flayed hand opening to +x and up
  vec2 r = vec2(cone(p, vec3(0), vec3(0.62, 0.34, 0), 0.075, 0.055), BONE);
  float m = 9.0;
  vec2 w = vec2(0.62, 0.34);
  for (int i = 0; i < 4; i++) {
    float f = float(i),
      a = 1.15 - 0.62 * f;
    vec2 d = vec2(cos(a), sin(a));
    vec3 k0 = vec3(w, 0),
      k1 = vec3(w + d * 0.55, -0.06),
      k2 = k1 + vec3(d * 0.5 + vec2(0.1, -0.16), 0.05),
      k3 = k2 + vec3(d * 0.3 + vec2(0.02, -0.24), 0);
    float g = smin(cone(p, k0, k1, 0.045, 0.035), length(p - k1) - 0.05, 0.02);
    g = smin(g, cone(p, k1, k2, 0.035, 0.025), 0.02);
    g = smin(g, cone(p, k2, k3, 0.025, 0.003), 0.02);
    r = SU(r, vec2(g, BONE), 0.02);
  }
  {
    vec2 c = p.xy - w;
    float an = atan(c.y, c.x),
      l = length(c),
      ph = (an + 0.75) / 0.62,
      sc = abs(fract(ph) - 0.5) * 2.0;
    float L = 0.62 + 0.62 * pow(sc, 1.6) + 0.05 * sin(l * 30.0);
    float d = max(max(abs(p.z) - 0.012, l - L), max(-an - 0.75, an - 1.2));
    r = SU(r, vec2(d * 0.6, MEMB), 0.03);
    vec2 e = p.xy - vec2(0.3, 0.0);
    float in2 = max(
      max(abs(p.z) - 0.012, dot(p.xy - vec2(0, 0.05), normalize(vec2(-0.34, 0.62))) - 0.03),
      length(e * vec2(0.9, 1.3)) - 0.42
    );
    r = SU(r, vec2(in2 * 0.6, MEMB), 0.03);
  }
  r = U(r, vec2(muscle(p, vec3(0.03, -0.03, -0.05), vec3(0.55, 0.28, -0.04), 0.05, 0.08, 0.02, 8.0), SINEW));
  return r;
}
vec2 moth(vec3 p) {
  // two starved lungs, a windpipe for a tail, a beak of teeth
  vec3 q = vec3(p.x, p.y, abs(p.z));
  vec2 r = vec2(ell(p - vec3(0.02, 0.02, -0.08), vec3(0.44, 0.16, 0.16)) - 0.02 * fbm3(p * 8.0), SINEW);
  r = SU(r, vec2(ell(p - vec3(-0.14, 0.1, 0.1), vec3(0.42, 0.13, 0.14)), MEMB), 0.05);
  r = SU(r, vec2(hose(p, vec3(-0.3, 0.0, 0), vec3(-0.72, -0.2, 0), 0.075, 0.055, 9.0, 0.2), CABLE), 0.06);
  r = SU(r, vec2(hose(p, vec3(-0.72, -0.2, 0), vec3(-1.2, -0.62, 0), 0.055, 0.01, 11.0, 0.2), CABLE), 0.05);
  {
    vec3 c = p - vec3(0.46, 0.02, -0.02);
    c.xy = rot(0.25) * c.xy;
    float d = ell(c, vec3(0.3, 0.17, 0.17));
    d = smin(d, cone(c, vec3(0.12, 0.06, 0), vec3(0.78, -0.04, 0), 0.085, 0.02), 0.08);
    d = smin(d, cone(c, vec3(0.08, -0.12, 0), vec3(0.5, -0.3, 0), 0.08, 0.012), 0.06);
    d = smax(d, -ell(c - vec3(0.05, 0.07, -0.2), vec3(0.1, 0.075, 0.12)), 0.03);
    d = smin(d, cone(c, vec3(-0.1, 0.18, 0), vec3(-0.5, 0.5, 0), 0.08, 0.006), 0.05);
    d = smin(d, cone(c, vec3(0.02, 0.2, 0), vec3(-0.12, 0.62, 0), 0.06, 0.005), 0.05);
    r = SU(r, vec2(d, BONE), 0.03);
    r = U(r, vec2(ell(c - vec3(0.05, 0.06, -0.12), vec3(0.06, 0.05, 0.05)), FIRE));
    for (int i = 0; i < 5; i++) {
      float f = float(i);
      vec3 a = vec3(0.2 + 0.09 * f, 0.06 - 0.018 * f, -0.05);
      r = U(r, vec2(cone(c, a, a + vec3(0.02, -0.17 - 0.05 * sin(f * 4.0), 0), 0.024, 0.003), TOOTH));
    }
  }
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec3 a = vec3(0.18 - 0.16 * f, -0.1, -0.08);
    r = SU(r, vec2(cone(p, a, a + vec3(-0.12, -0.42 - 0.1 * sin(f * 3.0), 0), 0.04, 0.004), BONE), 0.03);
  }
  if (r.x < 0.08 && r.y != FIRE) r.x += (fbm3(p * 10.0) - 0.5) * 0.035;
  return r;
}
vec2 stalk(vec3 p) {
  // floor at y=0, throat opens upward at y=1.15
  float x = p.x + 0.1 * sin(p.y * 2.4);
  vec3 u = vec3(x, p.yz);
  vec2 r = vec2(hose(u, vec3(0, -0.2, 0), vec3(0, 1.1, 0), 0.3, 0.27, 8.0, 0.14), SINEW);
  r = SU(r, vec2(ell(u - vec3(0, 0.2, 0), vec3(0.5, 0.42, 0.4)), SINEW), 0.12);
  r = SU(r, vec2(length(vec2(length(u.xz) - 0.29, u.y - 1.12)) - 0.075, BONE), 0.05);
  r = U(r, vec2(ell(u - vec3(0, 1.1, 0), vec3(0.22, 0.09, 0.22)), FIRE));
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      a = f * 1.047 + 0.4;
    vec3 d = vec3(cos(a), 0, sin(a));
    r = SU(
      r,
      vec2(
        smin(
          cone(p, d * 0.3 + vec3(0, 0.35, 0), d * 0.75 + vec3(0, 0.05, 0), 0.11, 0.08),
          cone(p, d * 0.75 + vec3(0, 0.05, 0), d * 1.15 + vec3(0, -0.12, 0), 0.08, 0.02),
          0.05
        ),
        mod(f, 2.0) < 0.5
          ? CABLE
          : SINEW
      ),
      0.06
    );
    r = SU(
      r,
      vec2(
        cone(u, vec3(d.x * 0.27, 0.45 + 0.1 * f, d.z * 0.27), vec3(d.x * 0.6, 0.62 + 0.1 * f, d.z * 0.6), 0.05, 0.004),
        BONE
      ),
      0.04
    );
  }
  if (r.x < 0.08 && r.y != FIRE) r.x += (fbm3(p * 9.0) - 0.5) * 0.045;
  return r;
}
vec2 petal(vec3 p) {
  // half of a lidless mouth, hinged at the origin, closing over +y
  vec3 c = p - vec3(0.02, 0.42, 0);
  float d = ell(c, vec3(0.36, 0.52, 0.4));
  d = smax(d, -ell(c - vec3(-0.2, -0.04, 0), vec3(0.4, 0.5, 0.36)), 0.05);
  vec2 r = vec2(d, BONE);
  r = SU(r, vec2(ell(c - vec3(0.12, -0.2, 0), vec3(0.2, 0.32, 0.3)), SINEW), 0.06);
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float t = f / 5.0;
    vec3 a = vec3(0.2 - 0.2 * t * t, 0.22 + 0.68 * t, -0.2 + 0.08 * t);
    r = U(r, vec2(cone(p, a, a + vec3(-0.34 + 0.1 * t, 0.08, -0.02), 0.035, 0.004), TOOTH));
  }
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec3 a = vec3(0.33 - 0.03 * f, 0.3 + 0.22 * f, -0.05);
    r = SU(r, vec2(cone(p, a, a + vec3(0.3 - 0.06 * f, 0.2, 0), 0.055, 0.005), BONE), 0.04);
  }
  if (r.x < 0.08) r.x += (fbm3(p * 10.0) - 0.5) * 0.035;
  return r;
}
vec2 cocoon(vec3 p) {
  // hangs from the origin; something is folded inside
  vec3 c = p - vec3(0, -1.05, 0);
  float d = ell(c, vec3(0.44 + 0.05 * sin(p.y * 4.0), 0.86, 0.42));
  float n = 0.03 * sin(p.y * 21.0 + 3.0 * fbm3(p * 4.0));
  vec2 r = vec2(d + n, MEMB);
  r = SU(r, vec2(hose(p, vec3(0, 0.2, 0), vec3(0, -0.3, 0), 0.07, 0.13, 9.0, 0.2), CABLE), 0.08);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    float a = f * 1.25 + p.y * 1.2;
    vec3 q = vec3(cos(a), 0, sin(a)) * (0.44 * sqrt(max(0.02, 1.0 - c.y * c.y / 0.8)));
    r = SU(r, vec2((length(vec2(c.x - q.x, c.z - q.z)) - 0.035) * 0.6 + max(0.0, abs(c.y) - 0.85), SINEW), 0.05);
  }
  {
    vec3 u = c - vec3(0.08, 0.3, -0.28);
    u.x = abs(u.x);
    float f = ell(u, vec3(0.17, 0.21, 0.16));
    f = smax(f, -ell(u - vec3(0.065, 0.0, -0.14), vec3(0.05, 0.055, 0.08)), 0.02);
    r = SU(r, vec2(f, BONE), 0.05);
  }
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    r = SU(
      r,
      vec2(
        cone(c, vec3(-0.26 + 0.2 * f, -0.05 - 0.1 * f, -0.32), vec3(-0.05 + 0.15 * f, -0.5, -0.3), 0.045, 0.02),
        BONE
      ),
      0.06
    );
  }
  r = U(r, vec2(cone(c, vec3(0, -0.8, 0), vec3(0.03, -1.12, 0), 0.07, 0.004), SINEW));
  return r;
}
vec2 lobe(vec3 p) {
  // half of a lung that grows out of the road, with half the windpipe; its mirror image completes it
  vec3 c = p - vec3(0.6, 0.5, 0);
  float d = ell(c, vec3(0.6, 0.5, 0.52));
  d = smin(d, ell(c - vec3(-0.12, 0.26, -0.05), vec3(0.44, 0.3, 0.42)), 0.14);
  d = smin(d, ell(c - vec3(0.2, -0.26, -0.02), vec3(0.46, 0.3, 0.46)), 0.12);
  // two deep clefts between its lobes, and a wet skin of branching vessels
  {
    float a = c.y - 0.1 + 0.32 * c.x + 0.03 * sin(c.x * 17.0),
      b = c.y + 0.24 - 0.22 * c.x + 0.03 * sin(c.x * 13.0 + 2.0);
    d += 0.07 * exp(-a * a * 420.0) + 0.055 * exp(-b * b * 420.0);
  }
  d -= 0.035 * fbm3(c * vec3(5.0, 6.0, 5.0));
  vec2 r = vec2(d, MEMB);
  {
    float v = 9.0;
    for (int i = 0; i < 5; i++) {
      float f = float(i),
        y = 0.34 - 0.17 * f;
      vec3 a = vec3(-0.52, 0.12, -0.42),
        b = vec3(0.22 + 0.1 * sin(f * 2.0), y, -0.5 + 0.12 * abs(y)),
        e = vec3(0.5, y * 1.25 - 0.04, -0.22);
      v = smin(v, cone(c, a, b, 0.05, 0.026), 0.03);
      v = smin(v, cone(c, b, e, 0.026, 0.008), 0.03);
    }
    r = SU(r, vec2(v, SINEW), 0.035);
  }
  // the windpipe, ringed, with a soft lip: nothing sharp where he lands
  r = SU(r, vec2(hose(p, vec3(0, -0.3, -0.12), vec3(0, 0.98, -0.14), 0.17, 0.15, 8.0, 0.2), CABLE), 0.05);
  r = SU(r, vec2(length(vec2(length((p - vec3(0, 1.0, -0.14)).xz) - 0.16, p.y - 1.0)) - 0.075, SINEW), 0.05);
  r = SU(r, vec2(hose(p, vec3(0.05, 0.72, -0.12), vec3(0.42, 0.62, -0.36), 0.11, 0.05, 5.0, 0.2), CABLE), 0.05);
  // fingers of the road hold it down
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec3 a = vec3(0.34 + 0.36 * f, -0.12, -0.42 + 0.05 * f),
      b = vec3(0.46 + 0.4 * f, 0.18 + 0.03 * f, -0.6 + 0.16 * f),
      e = vec3(0.34 + 0.34 * f, 0.46 - 0.06 * f, -0.56 + 0.12 * f);
    r = SU(r, vec2(smin(cone(p, a, b, 0.085, 0.06), cone(p, b, e, 0.06, 0.008), 0.03), BONE), 0.03);
  }
  if (r.x < 0.08) r.x += (fbm3(p * 10.0) - 0.5) * 0.03;
  return r;
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? husk(p)
    : uPiece == 1
      ? wing(p)
      : uPiece == 2
        ? moth(p)
        : uPiece == 3
          ? stalk(p)
          : uPiece == 4
            ? petal(p)
            : uPiece == 5
              ? cocoon(p)
              : uPiece == 6
                ? lobe(p)
                : hulk(p);
}
#include "skin.glsl"
#include "bake.glsl"
