// The beasts on the cover. One body with many faces: bulk, snout, horns, wings and pose come from outside. They face +z in their own heads; the viewer looks along +z of the picture.
#include "../../../engine/shaders/sculpt/kit.glsl"
uniform vec4 B[24], W[14];
uniform mat3 uHeadM, uChestM;
uniform float uHead, uBulk, uSnout, uJaw, uHorn, uWing, uTail, uGaunt, uSeed;
uniform vec3 uSkinA, uSkinB, uHornC, uEyeC, uWingC;
const float SKIN = 1.0,
  HORN = 2.0,
  TEETH = 3.0,
  MOUTH = 4.0,
  EYE = 5.0,
  WING = 6.0;
// Distance to a bow from a to c, drawn towards b, and how far along it.
vec2 bow(vec3 p, vec3 A, vec3 Bb, vec3 C) {
  vec3 a = Bb - A,
    b = A - 2.0 * Bb + C + 1e-3,
    c = a * 2.0,
    d = A - p;
  float kk = 1.0 / dot(b, b),
    kx = kk * dot(a, b),
    ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0,
    kz = kk * dot(d, a);
  float q1 = ky - kx * kx,
    q = kx * (2.0 * kx * kx - 3.0 * ky) + kz,
    h = q * q + 4.0 * q1 * q1 * q1;
  if (h >= 0.0) {
    h = sqrt(h);
    vec2 x = (vec2(h, -h) - q) / 2.0,
      u = sign(x) * pow(abs(x), vec2(1.0 / 3.0));
    float t = clamp(u.x + u.y - kx, 0.0, 1.0);
    return vec2(length(d + (c + b * t) * t), t);
  }
  float z = sqrt(-q1),
    v = acos(clamp(q / (q1 * z * 2.0), -1.0, 1.0)) / 3.0,
    m = cos(v),
    n = sin(v) * 1.732050808;
  vec2 t = clamp(vec2(m + m, -n - m) * z - kx, 0.0, 1.0);
  vec3 e = d + (c + b * t.x) * t.x,
    f = d + (c + b * t.y) * t.y;
  float l = dot(e, e),
    k = dot(f, f);
  return l < k
    ? vec2(sqrt(l), t.x)
    : vec2(sqrt(k), t.y);
}
float horn(vec3 p, vec3 a, vec3 b, vec3 c, float ra, float rb, float rings) {
  vec2 v = bow(p, a, b, c);
  float r = mix(ra, rb, pow(v.y, 0.85));
  return (v.x - r * (1.0 + 0.09 * sin(v.y * rings) * (1.0 - v.y))) * 0.8;
}
float tri(vec3 p, vec3 a, vec3 b, vec3 c) {
  vec3 ba = b - a,
    pa = p - a,
    cb = c - b,
    pb = p - b,
    ac = a - c,
    pc = p - c,
    n = cross(ba, ac);
  return sqrt(
    sign(dot(cross(ba, n), pa)) + sign(dot(cross(cb, n), pb)) + sign(dot(cross(ac, n), pc)) < 2.0
      ? min(
        min(
          dot(
            ba * clamp(dot(ba, pa) / dot(ba, ba), 0.0, 1.0) - pa,
            ba * clamp(dot(ba, pa) / dot(ba, ba), 0.0, 1.0) - pa
          ),
          dot(
            cb * clamp(dot(cb, pb) / dot(cb, cb), 0.0, 1.0) - pb,
            cb * clamp(dot(cb, pb) / dot(cb, cb), 0.0, 1.0) - pb
          )
        ),
        dot(ac * clamp(dot(ac, pc) / dot(ac, ac), 0.0, 1.0) - pc, ac * clamp(dot(ac, pc) / dot(ac, ac), 0.0, 1.0) - pc)
      )
      : dot(n, pa) * dot(n, pa) / dot(n, n)
  );
}
// Where on the eye a point lies, for its pupil.
vec3 EYEQ;
float ONFACE;
// The face: x right, y up, z out of it. About one unit from the middle to the cheek.
vec2 face(vec3 q) {
  float bd = length(q - vec3(0, 0.1, 0.3)) - 2.9 - uSnout;
  if (bd > 1.0) return vec2(bd, SKIN);
  float ax = abs(q.x);
  vec3 m = vec3(ax, q.yz);
  float sz = 1.0 + uSnout;
  // skull, brow, cheeks, muzzle
  float d = ell(q - vec3(0, 0.36, -0.12), vec3(0.78, 0.74, 0.98));
  d = smin(d, cone(m, vec3(0.08, 0.2, 0.93), vec3(0.74, 0.56, 0.5), 0.17, 0.16), 0.12);
  d = smin(d, cone(m, vec3(0.3, -0.16, 0.78), vec3(0.8, 0.02, 0.1), 0.15, 0.16), 0.16);
  d = smin(d, ell(q - vec3(0, -0.1, 0.5 + 0.35 * uSnout), vec3(0.4, 0.27, 0.62 * sz)), 0.2);
  d = smin(d, cone(q, vec3(0, 0.3, 0.72), vec3(0, 0.06, 0.95 + uSnout), 0.13, 0.12), 0.12);
  // snarl: folds that run up from the lip
  float fold = smoothstep(0.9, 0.1, abs(q.y - 0.05)) * smoothstep(0.1, 0.5, q.z);
  d += 0.02 * fold * sin(q.z * 26.0 + q.y * 16.0 + ax * 8.0);
  d += 0.022 * smoothstep(0.35, 0.7, q.y) * sin(q.y * 30.0 + ax * 9.0) * step(0.0, q.z);
  // hollows
  d = smax(d, -(length((m - vec3(0.36, 0.13, 0.84)) * vec3(0.8, 1.15, 0.8)) - 0.19), 0.09);
  d = smax(d, -ell(m - vec3(0.13, 0.0, 1.13 + uSnout * 1.02), vec3(0.06, 0.09, 0.14)), 0.05);
  d = smax(d, -uGaunt * 0.5 * (0.3 - length((m - vec3(0.72, -0.22, 0.5)) * vec3(1, 0.8, 0.7))), 0.1);
  d = smin(d, cone(m, vec3(0.04, 0.13, 0.98), vec3(0.74, 0.44, 0.66), 0.11, 0.13), 0.12);
  vec2 r = vec2(d, SKIN);
  // gums of the upper jaw hold the teeth
  EYEQ = (m - vec3(0.36, 0.09, 0.74)) / 0.135;
  float e = length(EYEQ * 0.135) - 0.135;
  r = U(r, vec2(e, EYE));
  // lower jaw: turns about its hinge
  float c = cos(uJaw),
    s = sin(uJaw);
  vec3 h = q - vec3(0, -0.2, -0.05);
  vec3 j = vec3(q.x, c * h.y + s * h.z, c * h.z - s * h.y);
  vec3 jm = vec3(ax, j.yz);
  float w = ell(j - vec3(0, -0.2, 0.52 * sz), vec3(0.44, 0.24, 0.66 * sz));
  w = smax(w, -ell(j - vec3(0, 0.03, 0.5 * sz), vec3(0.29, 0.25, 0.56 * sz)), 0.06);
  w = smin(w, cone(jm, vec3(0.5, 0.02, 0.0), vec3(0.3, -0.22, 0.85 * sz), 0.17, 0.12), 0.12);
  w = smin(w, cone(j, vec3(0, -0.35, 1.0 * sz), vec3(0, -0.66, 1.12 * sz), 0.14, 0.02), 0.12);
  w = smin(w, cone(jm, vec3(0.4, -0.25, 0.4 * sz), vec3(0.56, -0.62, 0.46 * sz), 0.12, 0.02), 0.1);
  r = SU(r, vec2(w, SKIN), 0.05);
  // the sinew at the corner of the mouth
  vec3 k0 = vec3(0.5, -0.12, 0.35),
    k1 = vec3(0.47, 0.0, 0.45),
    K = vec3(k1.x, c * k1.y - s * k1.z, c * k1.z + s * k1.y) + vec3(0, -0.2, -0.05);
  r = SU(r, vec2(cone(m, k0, K, 0.07, 0.06), MOUTH), 0.05);
  r = U(r, vec2(ell(q - vec3(0, -0.34 - 0.2 * uJaw, 0.18), vec3(0.42, 0.28 + 0.3 * uJaw, 0.42)), MOUTH));
  // tongue
  r = U(
    r,
    vec2(
      horn(
        j,
        vec3(0, -0.12, 0.1),
        vec3(0.1, 0.3, 0.75 * sz),
        vec3(0.34 * sin(uSeed * 9.0 + 1.0), -0.3, 1.2 * sz),
        0.19,
        0.03,
        0.0
      ),
      MOUTH
    )
  );
  // teeth, above and below
  float t = 1e3;
  for (int i = 0; i < 6; i++) {
    float f = (float(i) + 0.35) / 6.0,
      a = f * 1.45,
      big = i == 2 ? 1.75 : 0.75 + 0.35 * sin(float(i) * 2.7 + uSeed * 7.0);
    vec3 g = vec3(0.3 * sin(a) + 0.02, -0.24, 0.3 + 0.72 * sz * cos(a));
    t = min(t, horn(m, g, g + vec3(0.03, -0.12 * big, 0.05), g + vec3(0.0, -0.25 * big, 0.02), 0.07, 0.006, 0.0));
    big = i == 1 ? 1.7 : 0.7 + 0.35 * sin(float(i) * 3.9 + uSeed * 11.0);
    g = vec3(0.31 * sin(a) + 0.02, -0.08, 0.3 + 0.74 * sz * cos(a));
    t = min(t, horn(jm, g, g + vec3(0.03, 0.12 * big, 0.04), g + vec3(0.0, 0.25 * big, 0.0), 0.066, 0.006, 0.0));
  }
  r = U(r, vec2(t, TEETH));
  // horns
  float o = 1e3;
  if (uHorn == 1.0) {
    o = horn(m, vec3(0.5, 0.6, 0.0), vec3(1.7, 0.9, -0.5), vec3(1.55, 1.95, 0.75), 0.25, 0.02, 60.0);
    o = min(o, horn(m, vec3(0.28, 0.72, 0.3), vec3(0.42, 1.1, 0.35), vec3(0.3, 1.3, 0.7), 0.11, 0.01, 30.0));
  } else if (uHorn == 2.0) {
    o = horn(m, vec3(0.42, 0.72, 0.1), vec3(0.8, 1.75, -0.2), vec3(1.15, 1.6, -1.7), 0.24, 0.02, 70.0);
    o = min(o, horn(m, vec3(0.72, 0.3, -0.1), vec3(1.25, 0.45, -0.3), vec3(1.35, 0.1, 0.6), 0.14, 0.01, 40.0));
  } else if (uHorn == 3.0) {
    for (int i = 0; i < 4; i++) {
      float f = float(i) / 3.0;
      vec3 g = vec3(0.1 + 0.62 * f, 0.85 - 0.45 * f * f, 0.15 - 0.3 * f);
      o = min(
        o,
        horn(
          m,
          g,
          g + vec3(0.1 + 0.3 * f, 0.42, 0.05),
          g + vec3(0.2 + 0.7 * f, 0.95 - 0.45 * f, -0.4),
          0.12,
          0.01,
          26.0
        )
      );
    }
  }
  r = SU(r, vec2(o, HORN), 0.05);
  // ears like torn blades
  float er = horn(m, vec3(0.68, 0.22, -0.2), vec3(1.05, 0.35, -0.35), vec3(1.5, 0.62, -0.75), 0.15, 0.01, 0.0);
  r = SU(r, vec2(er, SKIN), 0.1);
  return r;
}
// A hand that reaches: along d, its palm towards n.
vec2 hand(vec3 p, vec3 w, vec3 d, vec3 n, float k, float curl, float side) {
  float bd = length(p - w - d * k * 1.1) - k * 2.2;
  if (bd > 0.6 * k) return vec2(bd, SKIN);
  vec3 s = cross(d, n) * side;
  vec2 r = vec2(cone(p, w, w + d * 0.62 * k, 0.3 * k, 0.42 * k), SKIN);
  for (int i = 0; i < 5; i++) {
    bool th = i == 4;
    float f = th ? -1.7 : float(i) - 1.5;
    vec3 a = w + (th ? d * 0.25 + s * -0.34 : d * 0.75 + s * f * 0.27) * k,
      o = normalize(d * (th ? 0.55 : 1.0) + s * f * 0.3),
      b = a + (o * 0.72 - n * 0.14) * k,
      c = b + normalize(o * (1.0 - curl) + n * curl * 1.2) * (th ? 0.45 : 0.62) * k;
    vec2 v = bow(p, a, b, c);
    // knuckles
    float g = v.x - k * mix(0.17, 0.115, v.y) * (1.0 + 0.24 * smoothstep(0.16, 0.0, abs(v.y - 0.5)));
    r = SU(r, vec2(g, SKIN), 0.1 * k);
    vec3 t = normalize(c - b);
    r = U(
      r,
      vec2(
        horn(p, c - t * 0.06 * k, c + (t * 0.4 + n * 0.02) * k, c + (t * 0.6 + n * 0.42) * k, 0.12 * k, 0.008, 0.0),
        HORN
      )
    );
  }
  return r;
}
vec2 limb(vec3 p, vec3 a, vec3 b, vec3 c, float r0, float r1, float r2) {
  float d = muscle(p, a, b, r0, r0 * 1.22, r1, 4.0);
  d = smin(d, muscle(p, b, c, r1 * 1.05, r1 * 1.3, r2, 5.0), r1 * 0.5);
  // a spur at the joint
  vec3 o = normalize(b - (a + c) * 0.5 + 1e-3);
  d = smin(d, cone(p, b, b + o * r1 * 2.6, r1 * 0.75, 0.03), r1 * 0.5);
  return vec2(d, SKIN);
}
vec2 wing(vec3 p, int i) {
  vec3 a = W[i].xyz,
    e = W[i + 1].xyz,
    w = W[i + 2].xyz;
  float d = cone(p, a, e, 0.34, 0.2);
  d = min(d, cone(p, e, w, 0.22, 0.17));
  float m = 1e3;
  vec3 last = a;
  for (int k = 6; k >= 3; k--) {
    vec3 t = W[i + k].xyz,
      o = mix(w, t, 0.55) + (w - e) * 0.16;
    vec2 v = bow(p, w, o, t);
    d = min(d, (v.x - mix(0.15, 0.03, v.y)) * 0.9);
    vec3 from = k == 6 ? e : w;
    float q = min(tri(p, w, mix(w, t, 0.5) + (w - e) * 0.08, last), tri(p, mix(w, t, 0.5) + (w - e) * 0.08, t, last));
    // the torn hem
    vec3 mid = (t + last) * 0.5,
      out1 = normalize(mid - w);
    float L = length(t - last);
    q = max(q - 0.035, -(length(p - mid - out1 * L * 0.32) - L * 0.47));
    m = min(m, q);
    last = t;
  }
  m = min(m, tri(p, a, e, W[i + 6].xyz) - 0.03);
  m = min(m, tri(p, e, w, W[i + 6].xyz) - 0.03);
  m += 0.02 * sin(p.x * 5.0 + p.y * 3.0);
  vec2 r = vec2(m * 0.8, WING);
  r = SU(r, vec2(d, SKIN), 0.12);
  return U(
    r,
    vec2(
      horn(
        p,
        w,
        w + normalize(w - e) * 0.5 + vec3(0, 0.3, 0),
        w + normalize(w - e) * 0.9 + vec3(0, 0.1, -0.5),
        0.17,
        0.01,
        0.0
      ),
      HORN
    )
  );
}
// How far a ball round a to b is, so that what can't be nearest is never looked at.
float ball(vec3 p, vec3 a, vec3 b, float r) {
  return length(p - (a + b) * 0.5) - length(b - a) * 0.5 - r;
}
vec2 map(vec3 p) {
  float k = uBulk;
  vec3 q = uChestM * (p - B[1].xyz),
    m = vec3(abs(q.x), q.yz);
  // trunk: a cage of ribs, breast, belly
  float d = ell(q - vec3(0, 0.1, -0.1), vec3(1.15 * k, 1.35, 0.85 * k));
  d = smin(d, ell(m - vec3(0.55 * k, 0.45, 0.5 * k), vec3(0.72 * k, 0.5, 0.4)), 0.28);
  d = smin(d, cone(m, vec3(0.2, 1.3, -0.15), vec3(1.25 * k, 0.9, -0.1), 0.42, 0.5 * k), 0.3);
  float rib = smoothstep(0.2, -0.3, q.y) * smoothstep(-1.5, -0.9, q.y) * smoothstep(0.1, 0.5, m.x);
  d += (0.05 + 0.06 * uGaunt) * rib * sin(q.y * 15.0 - m.x * 5.0);
  vec3 P = B[0].xyz;
  float belly = cone(
    p,
    B[1].xyz - vec3(uChestM[0][1], uChestM[1][1], uChestM[2][1]) * 0.8,
    P,
    0.72 * mix(1.0, k, 0.6),
    0.62 * mix(1.0, k, 0.6)
  );
  belly += 0.04 * sin(q.y * 9.0) * smoothstep(0.0, 0.5, q.z);
  d = smin(d, belly, 0.35);
  // neck
  vec3 N = B[2].xyz;
  d = smin(
    d,
    muscle(p, B[1].xyz + vec3(uChestM[0][1], uChestM[1][1], uChestM[2][1]) * 1.1, N, 0.62 * k, 0.56 * k, 0.5, 6.0),
    0.3
  );
  vec2 r = vec2(d, SKIN);
  for (int s = 0; s < 2; s++) {
    int i = 3 + s * 3,
      l = 9 + s * 3;
    float sd = s == 0 ? 1.0 : -1.0;
    vec3 S = B[i].xyz;
    r = SU(r, vec2(ell(p - S, vec3(0.62, 0.62, 0.6) * k), SKIN), 0.2);
    if (min(ball(p, S, B[i + 1].xyz, k), ball(p, B[i + 1].xyz, B[i + 2].xyz, k)) < r.x + 0.25)
      r = SU(r, limb(p, S, B[i + 1].xyz, B[i + 2].xyz, 0.4 * k, 0.31 * k, 0.23 * k), 0.22);
    if (length(p - B[i + 2].xyz) - 2.6 * B[15 + s].w < r.x + 0.2)
      r = SU(r, hand(p, B[i + 2].xyz, B[15 + s].xyz, B[17 + s].xyz, B[15 + s].w, B[17 + s].w, sd), 0.08);
    if (min(ball(p, B[l].xyz, B[l + 1].xyz, k), ball(p, B[l + 1].xyz, B[l + 2].xyz, k)) < r.x + 0.25)
      r = SU(r, limb(p, B[l].xyz, B[l + 1].xyz, B[l + 2].xyz, 0.56 * k, 0.38 * k, 0.24 * k), 0.25);
    if (length(p - B[l + 2].xyz) - 2.6 * B[19 + s].w < r.x + 0.2)
      r = SU(r, hand(p, B[l + 2].xyz, B[19 + s].xyz, B[21 + s].xyz, B[19 + s].w, B[21 + s].w, sd), 0.08);
  }
  // spines along the back
  if (min(ball(p, N, P, 1.5), length(q) - 2.4) < r.x + 0.1)
    for (int i = 0; i < 6; i++) {
      float f = float(i) / 5.0;
      vec3 a = mix(N, P, f),
        back = vec3(uChestM[0][2], uChestM[1][2], uChestM[2][2]) * -1.0;
      a = mix(a, B[1].xyz + back * 0.75 * k, 4.0 * f * (1.0 - f) * 0.5) + back * 0.3;
      r = SU(r, vec2(horn(p, a, a + back * 0.5, a + back * 0.8 - vec3(0, 0.45, 0), 0.19, 0.01, 0.0), HORN), 0.08);
    }
  if (uTail > 0.0) {
    vec2 v = bow(p, P, B[23].xyz * 0.5 + P * 0.5 + vec3(0, 1.4, 0.6), B[23].xyz);
    r = SU(r, vec2((v.x - mix(0.42 * k, 0.05, v.y)) * 0.85, SKIN), 0.3);
  }
  if (uWing > 0.0) {
    for (int i = 0; i < 14; i += 7) {
      vec3 o = (W[i].xyz + W[i + 3].xyz + W[i + 5].xyz) / 3.0;
      float R =
        max(
          max(length(W[i].xyz - o), length(W[i + 3].xyz - o)),
          max(max(length(W[i + 5].xyz - o), length(W[i + 2].xyz - o)), length(W[i + 6].xyz - o))
        ) +
        0.8;
      if (length(p - o) - R < r.x) r = U(r, wing(p, i));
    }
  }
  vec3 h = uHeadM * (p - N) / uHead;
  if ((length(h - vec3(0, 0.1, 0.3)) - 2.9 - uSnout) * uHead < r.x + 0.1) {
    vec2 f = face(h);
    f.x *= uHead;
    r = SU(r, f, 0.1);
  }
  // hide: veins and wrinkles
  ONFACE = smoothstep(1.9, 1.2, length(h - vec3(0, 0, 0.4)));
  if (r.x < 0.25 && r.y < 1.5) {
    float was = r.x;
    float v = abs(vn3(p * 1.7 + uSeed * 9.0) * 2.0 - 1.0);
    r.x -= 0.018 * smoothstep(0.16, 0.0, v);
    r.x += 0.05 * (fbm3(p * 4.0) - 0.5);
    // plates and folds, finer towards the head
    vec3 c = p * 3.4 + 0.5 * vec3(vn3(p * 2.0), vn3(p * 2.0 + 9.0), 0);
    float w = abs(fract(c.y + 0.35 * sin(c.x * 1.7 + c.z)) - 0.5);
    r.x += 0.018 * smoothstep(0.16, 0.0, w) * smoothstep(0.55, 0.7, vn3(p * 0.9 + 3.0));
    r.x = mix(
      r.x,
      was + 0.02 * (fbm3(h * 7.0) - 0.5) + 0.014 * sin(h.y * 34.0 + 6.0 * fbm3(h * 3.0)) * smoothstep(0.3, 0.5, h.y),
      ONFACE
    );
  }
  return r;
}
vec3 colour(vec3 p, vec3 n, float m, float cav, out float g, out float e) {
  float f = fbm3(p * 1.3 + uSeed),
    f2 = fbm3(p * 5.0);
  g = 0.35;
  e = 0.0;
  if (m < 1.5) {
    vec3 a = mix(uSkinA, uSkinB, smoothstep(0.3, 0.72, f + 0.25 * n.y - 0.3 * cav));
    a = mix(a, a * a * 1.2, smoothstep(0.5, 0.75, vn3(p * 2.6 + 4.0)) * 0.6 * (1.0 - ONFACE));
    a = mix(a, uSkinB * vec3(1.3, 1.25, 1.0), smoothstep(0.15, 0.6, -cav) * 0.5);
    return a * (0.55 + 0.8 * f2) * (1.0 - 0.5 * smoothstep(0.1, 0.6, cav));
  }
  if (m < 2.5) {
    g = 0.6;
    return mix(uHornC * 0.35, uHornC, smoothstep(0.3, 0.7, f2)) * (1.0 - 0.3 * cav);
  }
  if (m < 3.5) {
    g = 0.75;
    return hex(0xf0e2b8);
  }
  if (m < 4.5) {
    g = 0.8;
    return mix(hex(0x7a0f18), hex(0xd8404a), f2);
  }
  if (m < 5.5) {
    g = 1.0;
    e = 1.0;
    // a burning slit under the brow, not a ball
    float up = EYEQ.y - 0.1 - 0.75 * EYEQ.x,
      low = -0.5 + 0.15 * EYEQ.x - EYEQ.y,
      in1 = max(up, low);
    e = smoothstep(0.12, -0.02, in1);
    vec3 c = mix(uEyeC * 1.25 + 0.12, uEyeC * vec3(1.0, 0.35, 0.1), smoothstep(-0.3, 0.05, in1));
    return mix(vec3(0.02, 0.0, 0.0), c, e);
  }
  g = 0.25;
  float v = smoothstep(0.1, 0.0, abs(vn3(p * 1.7) * 2.0 - 1.0));
  return mix(uWingC * (0.6 + 0.6 * f2), uWingC * 0.3, v * 0.7);
}
#include "march.glsl"
