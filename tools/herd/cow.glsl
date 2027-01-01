#version 300 es
// One of the herd, sculpted: x is ahead of it, y up, z to its right. A frame is a pose: where it is in its step, how far the blade is lifted, how far it has come down.
precision highp float;
out vec4 o;
uniform vec2 uAt, uCell;
uniform vec4 uPose; /* step 0..1, lifted 0..1, down 0..1, leads them */
float h31(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vn(vec3 p) {
  vec3 i = floor(p),
    f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(
      mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x),
      mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x),
      f.y
    ),
    f.z
  );
}
float fbm(vec3 p) {
  return vn(p) * 0.5 + vn(p * 2.03 + 3.0) * 0.3 + vn(p * 4.1 + 7.0) * 0.2;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}
float cap(vec3 p, vec3 a, vec3 b, float r, float s) {
  vec3 d = b - a;
  float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0);
  return length(p - a - d * h) - mix(r, s, h);
}
float ell(vec3 p, vec3 r) {
  float k = length(p / r);
  return k * (k - 1.0) / length(p / (r * r));
}
vec3 bend(vec3 a, vec3 b, float la, float lb, vec3 way) {
  vec3 d = b - a;
  float L = min(length(d), (la + lb) * 0.995);
  d = normalize(d);
  float x = (L * L + la * la - lb * lb) / (2.0 * L),
    y = sqrt(max(0.0, la * la - x * x));
  return a + d * x + normalize(way - d * dot(way, d)) * y;
}
vec2 pick(vec2 a, vec2 b) {
  return a.x < b.x
    ? a
    : b;
}
// The pose: a cow that has got up on its hind legs. Starved, and mended with iron: pistons for shins, a forearm of rods, ribs of bar iron where its side is open, a steel jaw, and a whole cow's head on top.
vec3 P, B, C, Hd, G, D, N, hR, hL, sR, sL, eR, eL, K[2], Q[2], F[2], Hp[2];
float hs;
void pose() {
  float ph = uPose.x * 6.2831853,
    up = uPose.y,
    dn = uPose.z,
    w = max(up, dn),
    bob = -abs(cos(ph)) * 0.9 * (1.0 - w) - dn * 2.5;
  hs = sin(ph) * (1.0 - w);
  P = vec3(-1.5 - up + dn * 1.0, 16.0 + bob, hs * 1.2);
  B = P + vec3(2.6 + dn * 1.5 - up * 1.0, 6.6, -hs * 0.5);
  C = P + vec3(1.6 + dn * 5.0 - up * 2.5, 16.0 - dn * 2.5 + up * 0.6, -hs * 0.9);
  Hd = C + vec3(5.6 + dn * 2.5 - up * 0.5, 9.6 - dn * 3.5 + up * 1.2, hs * 0.4);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1.0 : -1.0,
      f = ph + (i == 0 ? 0.0 : 3.14159),
      st = sin(f) * (1.0 - w),
      li = max(0.0, cos(f)) * (1.0 - w);
    Hp[i] = P + vec3(0.5, -0.5, s * 4.2);
    vec3 foot = vec3(st * 4.6 + w * s * 3.0 + 0.5, 1.5 + li * 3.2, s * (5.2 + w * 1.8));
    vec3 hock = foot + vec3(-3.6 - li * 1.6, 6.8 + li * 0.6, 0.0);
    K[i] = bend(Hp[i], hock, 6.4, 6.0, vec3(1.0, 0.1, s * 0.35));
    Q[i] = hock;
    F[i] = foot;
  }
  vec3 d0 = normalize(vec3(0.46, 0.78, -0.42)),
    d1 = normalize(vec3(-0.55, 0.8, -0.1)),
    d2 = normalize(vec3(0.72, -0.69, -0.06)),
    top = normalize(vec3(0.75, 0.62, -0.1));
  D = mix(d0, d1, smoothstep(0.0, 1.0, up));
  if (dn > 0.0) D = dn < 0.5 ? mix(d1, top, dn * 2.0) : mix(top, d2, dn * 2.0 - 1.0);
  D = normalize(D);
  G = mix(C + vec3(10.5, -4.0, 1.0), C + vec3(5.0, 13.0, 0.0), up);
  if (dn > 0.0) G = mix(C + vec3(6.0, 11.0, 0.0), C + vec3(13.5, -7.0, 0.0), dn);
  vec3 ref = mix(vec3(1.0, -0.25, 0.0), vec3(-0.5, -1.0, 0.0), smoothstep(0.4, 1.0, dn));
  N = normalize(ref - D * dot(ref, D));
  hR = G - D * 8.0;
  hL = G + D * 4.5;
  sR = C + vec3(0.5, 2.6, 8.2);
  sL = C + vec3(1.0, 2.6, -8.2);
  eR = bend(sR, hR, 8.4, 8.6, vec3(-0.5, -1.0, 0.8));
  eL = bend(sL, hL, 8.4, 8.6, vec3(-0.1, -1.0, -0.9));
}
// x: how far; y: what it is. 1 hide, 2 muzzle and udder, 3 horn, 4 iron, 5 wood, 6 raw, 7 hoof, 8 the edge, 9 the eye, 10 what still glows, 11 bone
vec2 map(vec3 p) {
  float lead = uPose.w;
  float b = ell(p - P, vec3(4.9, 4.8, 5.6));
  b = smin(b, ell(p - B - vec3(-1.0, 0.0, 0.0), vec3(4.6, 9.0, 5.2)), 3.0);
  b = smin(b, ell(p - C, vec3(6.9, 7.8, 7.8)), 4.0);
  b = smin(b, ell(p - C - vec3(-3.0, 4.6, 0.0), vec3(5.4, 4.6, 6.6)), 2.5);
  b = smin(b, cap(p, C + vec3(1.5, 4.0, 0.0), Hd + vec3(-2.2, -1.0, 0.0), 4.5, 3.5), 3.0);
  for (int i = 0; i < 2; i++) {
    vec3 h = i == 0 ? hR : hL,
      e = i == 0 ? eR : eL,
      sh = i == 0 ? sR : sL;
    float a = ell(p - sh, vec3(3.7, 4.2, 3.4));
    a = smin(a, cap(p, sh, e, 2.8, 1.9), 1.6);
    if (i == 1) a = smin(a, cap(p, e, h, 2.0, 1.3), 1.1);
    b = smin(b, a, 1.8);
    float l = ell(p - mix(Hp[i], K[i], 0.35), vec3(3.9, 4.9, 3.4));
    l = smin(l, cap(p, Hp[i], K[i], 3.6, 2.3), 1.5);
    b = smin(b, l, 2.0);
  }
  vec3 tb = P + vec3(-7.0, 3.0, 0.0),
    tm = P + vec3(-11.0, -3.0, hs * 2.0),
    te = P + vec3(-10.5, -9.0, hs * 3.5);
  b = smin(b, cap(p, tb, tm, 1.0, 0.7), 1.0);
  b = smin(b, cap(p, tm, te, 0.7, 0.6), 0.6);
  b = smin(b, ell(p - te, vec3(1.4, 2.8, 1.4)), 1.0);
  // What keeps it walking.
  vec2 o2 = vec2(1e3, 4.0);
  for (int i = 0; i < 2; i++) {
    vec3 u = normalize(cross(Q[i] - K[i], vec3(0.0, 0.0, 1.0))),
      z = vec3(0.0, 0.0, 1.2);
    o2.x = min(o2.x, length(p - K[i]) - 2.5);
    o2.x = min(o2.x, cap(p, K[i], mix(K[i], Q[i], 0.55), 1.9, 1.9));
    o2.x = min(o2.x, cap(p, K[i], Q[i], 0.95, 0.95));
    o2.x = min(o2.x, cap(p, K[i] + u * 2.6, Q[i] + u * 1.4, 0.7, 0.7));
    o2.x = min(o2.x, length(p - Q[i]) - 1.9);
    o2.x = min(o2.x, cap(p, Q[i], F[i] + vec3(0.0, 1.4, 0.0), 1.3, 1.6));
  }
  {
    vec3 u = normalize(cross(hR - eR, vec3(0.3, 1.0, 0.2)));
    o2.x = min(o2.x, length(p - eR) - 2.3);
    o2.x = min(o2.x, cap(p, eR + u * 0.9, hR + u * 0.7, 0.85, 0.7));
    o2.x = min(o2.x, cap(p, eR - u * 1.1, hR - u * 0.7, 0.85, 0.7));
  }
  for (int i = 0; i < 3; i++) {
    /* three worn plates, one over the other */
    float f = float(i);
    vec3 z = p - sR - vec3(-0.4, 1.6 - f * 2.7, 0.2 + f * 0.5);
    float pl = max(
      abs(ell(z, vec3(5.0 - f * 0.35, 4.6, 4.9 - f * 0.3))) - 0.35,
      max(0.9 + 0.16 * f - z.y + 0.22 * abs(z.x), -z.z - 1.5)
    );
    pl += 0.5 * max(0.0, vn(p * 0.8) - 0.72);
    o2.x = min(o2.x, pl);
  }
  // Its side is open, and somebody has put iron where the ribs were.
  vec3 wo = p - C - vec3(0.6, -7.4, 7.0);
  float cut = ell(wo, vec3(5.2, 5.8, 4.6) + 0.5 * sin(p.y * 1.7));
  b += (fbm(p * 0.9) - 0.5) * 0.3;
  vec2 o1 = vec2(b, 1.0);
  if (-cut > b - 0.1 || cut < 0.5 && b < 2.0) o1.y = 6.0;
  o1.x = smax(b, -cut, 0.5);
  for (int i = 0; i < 3; i++) {
    float y = 3.6 - float(i) * 3.5;
    vec3 a = C + vec3(-5.2, -7.0 + y, 4.6),
      e = C + vec3(5.4, -8.2 + y, 4.4),
      c = C + vec3(1.0, -7.6 + y, 8.6 - 0.35 * abs(y - 1.0));
    o2.x = min(o2.x, min(cap(p, a, c, 0.85, 0.95), cap(p, c, e, 0.95, 0.7)));
  }
  o1 = pick(o1, o2);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec3 a = Hd + vec3(-3.6 - f * 0.4, 0.4 - f * 1.6, 3.4 - f * 0.2),
      e = C + vec3(-4.6 + f * 3.4, 5.6 - f * 1.6, 4.6 + f * 0.7),
      c = mix(a, e, 0.5) + vec3(-1.5 + f * 0.6, -0.8, 2.6);
    o1 = pick(o1, vec2(smin(cap(p, a, c, 0.85, 0.85), cap(p, c, e, 0.85, 0.85), 0.5), 13.0));
  }
  // The head, whole: a long face, a wet muzzle, ears that hang, and an iron plate across its brow.
  vec3 q = p - Hd;
  float an = -0.3 + 0.22 * uPose.y - 0.25 * uPose.z;
  q.xy = mat2(cos(an), sin(an), -sin(an), cos(an)) * q.xy;
  vec3 m = vec3(q.xy, abs(q.z));
  float op = uPose.y * 1.6 + uPose.z * 1.2;
  float s = ell(q - vec3(0.0, 1.2, 0.0), vec3(4.9, 4.5, 4.3));
  s = smin(s, cap(q, vec3(2.0, 0.8, 0.0), vec3(9.0, -1.4, 0.0), 3.5, 2.6), 2.0);
  s = smin(s, cap(m, vec3(1.2, 4.4, 3.4), vec3(6.2, 1.9, 2.6), 1.5, 1.0), 0.8);
  float ear = ell(m - vec3(-2.6, 1.6, 6.6), vec3(1.4, 1.5, 3.6));
  ear = smax(ear, -ell(m - vec3(-1.5, 1.3, 7.0), vec3(1.0, 0.9, 2.7)), 0.3);
  s = smin(s, ear, 0.8);
  o1 = pick(o1, vec2(s + (fbm(p * 1.3) - 0.5) * 0.3, 1.5));
  float mz = ell(q - vec3(10.4, -1.5, 0.0), vec3(2.9, 2.6, 3.2));
  mz = smax(mz, -ell(m - vec3(12.8, -0.7, 1.6), vec3(1.3, 1.0, 0.95)), 0.3);
  o1 = pick(o1, vec2(mz + (fbm(p * 1.6) - 0.5) * 0.25, 2.0));
  {
    vec3 A = vec3(0.6, -2.6, 3.4),
      E = vec3(11.4, -5.4 - op * 1.5, 1.9);
    o1 = pick(
      o1,
      vec2(
        min(
          cap(m, A, E, 1.25, 1.15),
          max(ell(q - vec3(10.6, -5.5 - op * 1.5, 0.0), vec3(2.8, 1.5, 2.9)), -q.y - 7.0 - op * 1.5)
        ),
        4.0
      )
    );
    o1 = pick(o1, vec2(length(m - A) - 1.7, 4.0));
    o1 = pick(o1, vec2(cap(m, vec3(3.4, 0.2, 4.2), mix(A, E, 0.6), 0.55, 0.55), 4.0));
    for (int i = 0; i < 4; i++) {
      float x = 7.4 + 1.35 * float(i);
      vec3 a = vec3(x, -4.7 - op * (0.5 + 0.25 * float(i)), 2.0 - 0.18 * float(i));
      o1 = pick(o1, vec2(cap(m, a, a + vec3(0.2, 1.9, 0.0), 0.62, 0.12), 11.0));
    }
  }
  o1.x = smax(o1.x, -ell(m - vec3(4.3, 1.1, 3.9), vec3(2.1, 0.8, 1.6)), 0.25);
  o1 = pick(o1, vec2(length(m - vec3(4.1, 1.1, 2.7)) - 0.8, 12.0));
  vec3 h0 = vec3(-0.6, 4.8, 2.6),
    h1 = vec3(-1.2, 7.6, 7.2),
    h2 = vec3(3.8, 12.6, 8.2);
  float hn = smin(cap(m, h0, h1, 1.5, 1.2), cap(m, h1, h2, 1.2, 0.1), 0.6);
  if (lead > 0.5) {
    vec3 a1 = vec3(-1.4, 7.6, 9.5),
      a2 = vec3(0.5, 15.0, 14.5),
      a3 = vec3(5.5, 21.0, 12.5);
    hn = smin(smin(cap(m, h0, a1, 2.4, 2.1), cap(m, a1, a2, 2.1, 1.4), 0.8), cap(m, a2, a3, 1.4, 0.15), 0.6);
  }
  hn += 0.11 * sin(length(q - h0) * 3.4);
  o1 = pick(o1, vec2(hn, 3.0));
  {
    float pl = max(
      abs(ell(q - vec3(0.6, 1.4, 0.0), vec3(5.5, 4.9, 4.5))) - 0.3,
      max(2.6 + 0.3 * abs(q.z) - q.y, -q.x - 2.2)
    );
    o1 = pick(o1, vec2(pl, 4.0));
    for (int i = 0; i < 2; i++)
      o1 = pick(o1, vec2(length(m - vec3(3.4 - float(i) * 3.0, 5.0 - 0.2 * float(i), 2.2)) - 0.55, 4.0));
  }
  if (lead > 0.5) {
    /* A crown that was forged on the head it sits on: nails as long as an arm, and it has never cooled. */
    vec3 c = q - vec3(-1.0, 6.0, 0.0);
    float R = length(c.xz);
    o1 = pick(o1, vec2(max(abs(R - 4.4) - 0.55, abs(c.y) - 1.3), 4.0));
    float A = atan(c.z, c.x);
    float n = 7.0,
      g = (floor(A / 6.2831853 * n) + 0.5) / n * 6.2831853;
    vec3 k = vec3(cos(g), 0.0, sin(g)),
      a = k * 4.5 + vec3(0.0, 0.6, 0.0),
      e = k * 6.6 + vec3(0.0, 7.2 + 2.2 * sin(g * 2.0 + 1.0), 0.0);
    o1 = pick(o1, vec2(cap(c, a, e, 1.25, 0.12) * 0.85, 10.0));
    o1 = pick(o1, vec2(ell(c - vec3(0.0, 0.4, 0.0), vec3(4.0, 1.2, 4.0)), 10.0));
  }
  for (int i = 0; i < 2; i++) {
    vec3 f = p - F[i];
    float hf = max(cap(f, vec3(0.1, 0.9, 0.0), vec3(2.1, -0.2, 0.0), 2.2, 2.3), -(f.y + 1.4));
    hf = max(hf, 0.3 - abs(f.z) * step(0.8, f.x) - step(f.x, 0.8) * 9.0);
    o1 = pick(o1, vec2(hf, 7.0));
  }
  for (int i = 0; i < 2; i++) {
    vec3 h = i == 0 ? hR : hL;
    o1 = pick(o1, vec2(ell(p - h, vec3(2.3)) + 0.25 * sin(dot(p - h, D) * 3.0), 7.0));
  }
  // A pole longer than the cow, a crescent of old iron on it, and a hook for the meat.
  vec3 g = p - G;
  float U = dot(g, D),
    V = dot(g, N),
    Wd = dot(g, cross(D, N));
  o1 = pick(
    o1,
    vec2(max(length(vec2(V, Wd) + 0.2 * vec2(sin(U * 0.5), cos(U * 0.37))) - 0.85, abs(U - 1.0) - 22.0), 5.0)
  );
  float u = (U - 15.5) * 1.15;
  V *= 1.15;
  vec2 cv = vec2(u, V);
  float cr = max(length(cv - vec2(0.0, 1.5)) - 9.2, -(length(cv - vec2(0.0, -6.2)) - 9.4)),
    th = mix(0.7, 0.08, clamp((length(cv - vec2(0.0, 1.5)) - 4.0) / 5.2, 0.0, 1.0));
  cr = min(cr, max(abs(u) - 2.0, max(-V - 1.2, V - 5.0)));
  cr += 0.35 * max(0.0, sin(u * 2.1 + 1.0) - 0.55);
  float bl = max(cr, abs(Wd) - th) + 0.1 * (fbm(p * 1.3) - 0.5);
  bool ed = length(cv - vec2(0.0, 1.5)) > 7.7 && V > 0.5;
  o1 = pick(o1, vec2(bl * 0.85, ed ? 8.0 : 4.0));
  o1 = pick(
    o1,
    vec2(
      min(
        cap(vec3(u, V, Wd), vec3(1.0, -0.5, 0.0), vec3(3.0, -5.0, 0.0), 0.9, 0.6),
        cap(vec3(u, V, Wd), vec3(3.0, -5.0, 0.0), vec3(-2.0, -6.4, 0.0), 0.6, 0.1)
      ),
      4.0
    )
  );
  return o1;
}
vec3 nor(vec3 p) {
  vec2 e = vec2(0.07, 0.0);
  return normalize(
    vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)
  );
}
void main() {
  pose();
  vec3 v = normalize(vec3(0.78, 0.4, 0.62)),
    rt = normalize(cross(vec3(0, 1, 0), v)),
    up = cross(v, rt);
  vec3 sum = vec3(0.0);
  float cov = 0.0,
    glow = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 s = (gl_FragCoord.xy - uAt + (vec2(k & 1, k >> 1) - 0.5) * 0.5) / uCell.x * 100.0 + vec2(-50.0, -14.0);
    vec3 ro = rt * s.x + up * s.y + v * 70.0,
      p;
    float t = 0.0;
    vec2 h;
    bool on = false;
    for (int i = 0; i < 110; i++) {
      p = ro - v * t;
      h = map(p);
      if (h.x < 0.02) {
        on = true;
        break;
      }
      t += h.x * 0.8;
      if (t > 150.0) break;
    }
    if (!on) continue;
    vec3 n = nor(p);
    float ao = 1.0;
    for (int i = 1; i < 6; i++) {
      float d = float(i) * 1.1;
      ao -= (d - map(p + n * d).x) * 0.13 / float(i);
    }
    ao = clamp(ao, 0.0, 1.0);
    vec3 key = normalize(rt * -0.45 + vec3(0, 1.15, 0) + v * 0.55),
      rim = normalize(rt * 0.9 + vec3(0, 0.5, 0) - v * 0.55);
    float sh = 1.0,
      tt = 1.0;
    for (int i = 0; i < 22; i++) {
      float d = map(p + n * 0.3 + key * tt).x;
      sh = min(sh, 7.0 * d / tt);
      tt += clamp(d, 0.5, 4.0);
      if (sh < 0.02 || tt > 50.0) break;
    }
    sh = clamp(sh, 0.0, 1.0);
    float di = max(0.0, dot(n, key)) * sh,
      ri = pow(max(0.0, dot(n, rim)), 1.4),
      sp = pow(max(0.0, dot(reflect(-key, n), v)), 22.0) * sh,
      g = fbm(p * 1.1);
    vec3 c;
    float shine = 0.25;
    if (h.y < 1.8) {
      /* Black and white, as cows are. The belly is pale, the legs are muddy, and some of it has burnt. */
      vec3 z = p - B;
      float m = fbm(vec3(z.x * 0.075, z.y * 0.075, z.z * 0.075) + vec3(5.3, 2.6, 8.1)),
        belly = smoothstep(2.0, 6.0, z.x - abs(z.z) * 0.35) * smoothstep(13.0, 4.0, z.y);
      float wb = (fbm(p * 0.33 + 3.0) - 0.5) * 7.0,
        bl = min(length(p - C - vec3(-5.0, 4.0, 4.0)) - 6.5, length(p - C - vec3(6.5, -4.5, 2.5)) - 3.9);
      /* placed by hand, a few big ones, or it is no cow at this size */
      bl = min(bl, length(p - C - vec3(3.0, 1.0, -8.0)) - 4.5);
      bl = min(bl, length(p - P - vec3(1.0, -4.0, 5.5)) - 4.3);
      bl = min(bl, length(p - P - vec3(4.5, 2.0, -3.5)) - 3.6);
      bl = min(bl, length(p - eL) - 3.2);
      bl = min(bl, length(p - P - vec3(-11.0, -4.0, 0.0)) - 7.5);
      float black = smoothstep(0.25, -0.25, bl + wb);
      if (h.y > 1.2) {
        vec3 q = p - Hd;
        float blaze = smoothstep(2.5, 1.7, abs(q.z) + 0.1 * q.x);
        black = 1.0 - blaze;
        if (q.x < -1.0 && q.y > 6.0) black = 1.0;
      }
      c = mix(vec3(0.66, 0.61, 0.56), vec3(0.022, 0.018, 0.019), black);
      c = mix(c, vec3(0.5, 0.36, 0.31), belly * 0.25 * (1.0 - black));
      c *= 0.72 + 0.5 * g;
      float dirt = smoothstep(8.0, 0.0, p.y);
      c = mix(c, vec3(0.085, 0.055, 0.042), dirt * 0.7);
      float burn = smoothstep(0.6, 0.66, fbm(p * 0.19 + 21.0));
      c = mix(c, vec3(0.03, 0.016, 0.013), burn * 0.25);
      c = mix(c, vec3(0.2, 0.028, 0.02), smoothstep(0.66, 0.76, fbm(p * 0.36 + 9.0)) * 0.7);
    } else if (h.y < 2.5) {
      c = vec3(0.36, 0.215, 0.19) * (0.55 + 0.7 * g);
      c = mix(c, vec3(0.13, 0.02, 0.016), smoothstep(0.5, 0.62, fbm(p * 0.5 + 4.0)) * 0.75);
      shine = 0.7;
    } else if (h.y < 3.5) {
      c =
        mix(
          vec3(0.34, 0.29, 0.22),
          vec3(0.05, 0.04, 0.036),
          smoothstep(5.0, 13.0, length(p - Hd) * (uPose.w > 0.5 ? 0.6 : 1.0))
        ) *
        (0.5 + g);
      shine = 0.5;
    } else if (h.y < 4.5) {
      float gr = fbm(vec3(p.x * 0.55, p.y * 0.16, p.z * 0.55) + 30.0);
      c = mix(vec3(0.06, 0.06, 0.068), vec3(0.07, 0.032, 0.02), smoothstep(0.46, 0.62, g)) * (0.45 + 0.8 * g);
      c = mix(c, vec3(0.01, 0.009, 0.009), smoothstep(0.45, 0.62, gr) * 0.85);
      c += vec3(0.1, 0.1, 0.11) * smoothstep(0.66, 0.74, fbm(p * vec3(1.9, 0.5, 1.9) + 5.0));
      shine = 1.5 * (1.0 - 0.7 * smoothstep(0.45, 0.62, gr));
    } else if (h.y < 5.5) {
      c = vec3(0.095, 0.055, 0.034) * (0.5 + g);
    } else if (h.y < 6.5) {
      c = vec3(0.19, 0.03, 0.026) * (0.5 + g);
      shine = 0.9;
    } else if (h.y < 7.5) {
      c = vec3(0.045, 0.035, 0.032) * (0.6 + g);
      shine = 0.5;
    } else if (h.y < 8.5) {
      c = vec3(0.46, 0.46, 0.48) * (0.6 + 0.6 * g);
      shine = 1.4;
    } else if (h.y < 9.5) {
      c = vec3(0.3, 0.24, 0.2);
      shine = 2.0;
    } else if (h.y < 10.5) {
      c = vec3(0.05, 0.03, 0.025);
    } else if (h.y > 12.5) {
      c = vec3(0.028, 0.022, 0.024);
      shine = 0.9;
    } else if (h.y > 11.5) {
      c = vec3(0.02);
      shine = 2.0;
    } else {
      c = vec3(0.55, 0.49, 0.39) * (0.45 + 0.8 * g);
    }
    vec3 l =
      c *
        (di * vec3(1.95, 1.9, 1.84) +
          0.2 * ao * (0.6 + 0.4 * n.y) * vec3(0.75, 0.85, 1.1) +
          ri * ao * vec3(0.34, 0.4, 0.52)) +
      sp * shine * vec3(0.3, 0.31, 0.34);
    l *= mix(0.35, 1.0, ao);
    if (h.y > 9.5 && h.y < 10.5)
      l +=
        mix(vec3(0.3, 0.035, 0.012), vec3(1.0, 0.34, 0.07), smoothstep(14.0, 7.0, length(p - Hd))) *
        (0.25 + 0.75 * smoothstep(15.0, 6.0, length(p - Hd)));
    if (h.y > 11.5 && h.y < 12.5) l += vec3(0.75, 0.1, 0.015) * 0.6;
    sum += l;
    cov += 1.0;
    if (h.y > 7.5 && h.y < 9.5) glow += 1.0;
  }
  if (cov < 2.0) {
    o = vec4(0.0);
    return;
  }
  sum /= cov;
  /* as the eye sees it, so that the dark keeps its steps. Alpha: 1 a body, .7 what can burn rose */
  o = vec4(pow(clamp(sum, 0.0, 1.0), vec3(1.0 / 2.2)), glow > cov * 0.5 ? 0.7 : 1.0);
}
