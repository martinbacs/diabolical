#include "kit.glsl"
// A cathedral grown instead of built. uPiece 0: the nave, 1: the ledge you fight on, 2: what frames the view.
uniform int uPiece;
uniform float uRuin, uFlesh;
float spine(vec3 p, float s) {
  // along y, processes toward -z
  float id = round(p.y / s);
  vec3 v = vec3(abs(p.x), p.y - id * s, p.z) / s;
  float d = ell(v, vec3(0.62, 0.36, 0.55));
  d = smin(d, cone(v, vec3(0.3, 0, 0), vec3(1.25, 0.25, 0.1), 0.22, 0.06), 0.2);
  d = smin(d, cone(v, vec3(0, 0, -0.3), vec3(0, -0.4, -1.25), 0.2, 0.05), 0.2);
  d = smin(d, length(v.xz) - 0.3, 0.15);
  return d * s * 0.85;
}
vec2 nave(vec3 p) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float cell = clamp(round((p.z - 2.0) / 4.2), 0.0, 4.0);
  vec3 c = vec3(q.x, p.y, p.z - 2.0 - cell * 4.2);
  float hh = h11(cell * 7.0 + sx * 3.0 + 9.0);
  // floor: tendons running toward the altar, crossed by vertebrae
  float fx = abs(fract(p.x / 0.62 + 0.5) - 0.5) * 0.62;
  float fl =
    p.y - 0.1 * sqrt(max(0.0, 1.0 - pow(fx / 0.31, 2.0))) - 0.03 * sin(p.z * 9.0 + floor(p.x / 0.62 + 0.5) * 2.0);
  fl -= 0.45 * smoothstep(3.0, 6.5, q.x) + 0.1 * fbm(p.xz * 1.3);
  vec2 r = vec2(fl * 0.7, STONE);
  // pillars: twisted bundles that flare into the vault
  {
    vec3 k = c - vec3(4.3 + 0.25 * sin(p.y * 0.5 + hh * 6.0), 0, 0);
    float fr = 0.36 + 0.42 * exp(-p.y * 0.9) + 0.05 * sin(p.y * 2.3 + hh * 9.0) + 0.32 * smoothstep(3.6, 6.2, p.y);
    float a = atan(k.z, k.x) + p.y * 0.22 * sx + hh * 6.0;
    float n = 9.0,
      s = 2.0 * PI / n;
    float ai = round(a / s);
    float aa = a - ai * s;
    float rr = length(k.xz);
    vec2 e = vec2(rr * cos(aa) - fr, rr * sin(aa));
    float tr = fr * 0.36;
    float ring = mod(ai, 3.0) < 0.5 ? 0.15 * abs(sin(p.y * 17.0)) : 0.04 * sin(p.y * 7.0 + ai);
    float d = length(e) - tr * (1.0 - ring);
    d = min(d, rr - fr);
    d = max(d, p.y - 6.6 - uRuin * (-3.6 + 3.4 * hh + 0.5 * sin(k.x * 7.0) + 0.3 * sin(k.z * 9.0)));
    r = SU(r, vec2(d * 0.62, mod(ai, 3.0) < 0.5 ? CABLE : mix(BONE, SINEW, step(0.5, uFlesh))), 0.12);
    vec3 sp = k - vec3(-fr - 0.18, 0, -0.18);
    sp.xz = rot(-0.75) * sp.xz;
    float ss = spine(sp, 0.4);
    ss = max(ss, p.y - 6.2 + uRuin * (3.2 - 3.0 * hh));
    r = SU(r, vec2(ss, BONE), 0.09);
    // hollow faces of bone in the pillars
    vec3 f = k - vec3(-0.12, 2.35 + 0.5 * hh, -fr - 0.12);
    f.x = abs(f.x);
    float fc = ell(f, vec3(0.3, 0.66, 0.24));
    fc = smax(fc, -ell(f - vec3(0.14, 0.06, -0.2), vec3(0.09, 0.16, 0.16)), 0.05);
    fc = smax(fc, -ell(f - vec3(0, -0.34, -0.2), vec3(0.1, 0.27, 0.18)), 0.05);
    fc = smax(fc, -ell(f - vec3(0, -0.08, -0.24), vec3(0.035, 0.08, 0.1)), 0.03);
    r = SU(r, vec2(fc * 0.8, BONE), 0.12);
  }
  // vault: great ribs, thin ribs between them
  if (uRuin < 0.5 || hh > 0.55) {
    vec3 k = vec3(q.x, p.y - 4.4, c.z);
    float a = atan(k.y, k.x);
    float R = 4.35 + 0.5 * sin(a * 2.0);
    float w = length(k.xy) - R;
    float th = 0.2 + 0.07 * abs(sin(a * 20.0));
    float d = length(vec2(w, k.z)) - th;
    d = max(d, -k.y - 0.1);
    r = SU(r, vec2(d * 0.7, BONE), 0.14);
    float tz = c.z - clamp(round(c.z / 0.7), -3.0, 3.0) * 0.7;
    float d2 = length(vec2(w - 0.35, tz)) - 0.075 - 0.02 * sin(a * 34.0);
    d2 = max(d2, -k.y);
    if (uRuin > 0.5) d2 = max(d2, -(sin(a * 5.0 + cell * 3.0) - 0.2));
    r = SU(r, vec2(d2 * 0.7, uFlesh > 0.5 ? SINEW : BONE), 0.05);
    if (uRuin < 0.5) {
      float sk = -(length(k.xy) - R - 0.62 - 0.12 * fbm3(p * 1.4)) * 0.8;
      r = U(r, vec2(max(sk, -k.y), SINEW));
    }
  }
  // side walls of pipe and rib
  {
    float wx = q.x - 6.1 - 0.25 * sin(p.y * 0.6 + cell);
    float id = round(p.z / 0.46);
    float z = p.z - id * 0.46;
    float d = length(vec2(wx, z)) - 0.21 * (1.0 - 0.12 * abs(sin(p.y * (9.0 + 4.0 * h11(id)))));
    float hr = length(vec2(wx + 0.12, p.y - round(p.y / 1.1) * 1.1 - 0.1 * sin(p.z * 1.4))) - 0.08;
    d = smin(d, hr, 0.07);
    d = max(d, p.y - 7.0 + uRuin * (3.6 + 2.0 * sin(p.z * 0.9) + 0.6 * sin(p.z * 3.0)));
    r = SU(r, vec2(d * 0.7, CABLE), 0.08);
  }
  // slack cables across the nave
  for (int i = 0; i < 4; i++) {
    float f = float(i),
      z = 3.2 + f * 3.1,
      h = 5.7 - 0.45 * f + 0.4 * sin(f * 3.0);
    float y = h - 0.9 * (1.0 - pow(q.x / 4.6, 2.0)) * (0.6 + 0.5 * h11(f + 3.0)) - 0.0;
    float d = length(vec2(p.y - y, p.z - z - 0.3 * sin(p.x + f))) - 0.045 - 0.01 * abs(sin(p.x * 22.0));
    d = max(d, q.x - 4.6);
    r = U(r, vec2(d * 0.7, CABLE));
  }
  // altar window: a wheel of ribs
  {
    vec3 k = p - vec3(0, 5.1, 20.0);
    float rr = length(k.xy),
      a = atan(k.y, k.x);
    float R1 = 4.3;
    float d = length(vec2(rr - R1, k.z)) - 0.42 - 0.07 * abs(sin(a * 24.0));
    float s = 2.0 * PI / 18.0;
    float ai = round(a / s);
    vec2 e = rot(ai * s) * k.xy;
    float sw = 0.35 * sin(rr * 1.4);
    float sp = length(vec2(abs(e.y - sw * 0.4), k.z)) - 0.075 - 0.07 * abs(sin(rr * 5.0));
    sp = max(sp, rr - R1);
    sp = max(sp, 1.0 - rr);
    d = smin(d, sp, 0.12);
    d = smin(d, length(vec2(rr - 1.15, k.z)) - 0.2, 0.1);
    d = smin(d, length(vec2(rr - 2.7, k.z)) - 0.1, 0.1);
    if (uRuin > 0.5) d = max(d, k.y - 1.0 + k.x * 0.8 + 0.5 * sin(k.x * 4.0));
    r = U(r, vec2(d * 0.7, BONE));
    float wl = max(abs(k.z - 0.4) - 0.3, R1 - rr);
    wl = max(wl, p.y - 9.0 + uRuin * (5.0 + 3.0 * sin(p.x * 0.8)));
    r = U(r, vec2(wl * 0.8 + 0.05 * fbm3(p * 2.0), STONE));
  }
  if (r.x < 0.12) r.x += (fbm3(p * 4.5) - 0.5) * 0.075;
  return r;
}
vec2 ledge(vec3 p) {
  // top at y=0, front face toward viewer, repeats along x
  float s = 1.45;
  float id = round(p.x / s);
  vec3 c = vec3(p.x - id * s, p.yz);
  float hh = h11(id + 31.0);
  float top = max(max(abs(c.x) - 0.69, abs(c.z) - 0.9), abs(p.y + 0.17) - 0.15) - 0.03;
  top += 0.04 * step(0.8, sin(p.x * 3.0 + p.y * 9.0) * 0.5 + 0.5 * fbm(p.xy * 4.0));
  vec2 r = vec2(top * 0.8, STONE);
  vec3 k = vec3(p.x, p.y + 0.36, p.z + 0.88);
  float vr = length(k.yz) - 0.085 * (1.0 - 0.25 * abs(sin(p.x * 13.0)));
  r = SU(r, vec2(vr * 0.8, BONE), 0.03);
  // carved relief: pelvis arches with a skull nested in each
  {
    vec3 q = vec3(abs(c.x), p.y + 0.86, p.z + 0.8);
    float R = length(q.xy * vec2(1.0, 0.92));
    float ar = length(vec2(R - 0.52, q.z)) - 0.09 - 0.02 * sin(atan(q.y, q.x) * 16.0);
    r = SU(r, vec2(ar * 0.8, BONE), 0.05);
    float fc = ell(q - vec3(0, -0.02, 0.05), vec3(0.27, 0.46, 0.2));
    float cl = ell(q - vec3(0, -0.02, -0.12), vec3(0.1 + 0.03 * sin(id * 2.0), 0.37, 0.2));
    fc = smax(fc, -cl, 0.05);
    r = SU(r, vec2(fc * 0.8, SINEW), 0.05);
    // a sealed mouth, stitched shut with its own teeth
    float n = clamp(round(q.y / 0.075), -4.0, 4.0);
    vec3 t = vec3(c.x * (mod(n, 2.0) < 0.5 ? 1.0 : -1.0), q.y - n * 0.075 + 0.02, q.z);
    r = U(r, vec2(cone(t, vec3(0.13, 0.012, -0.05), vec3(-0.05, -0.015, -0.13), 0.028, 0.004), TOOTH));
  }
  float back = max(p.y + 0.3, -(p.z + 0.62)) + 0.0;
  back += 0.12 * fbm3(p * vec3(3.0, 1.0, 3.0));
  r = SU(r, vec2(back * 0.7, SINEW), 0.1);
  // roots and gut hanging below
  {
    float t = 0.21;
    float n = round(p.x / t);
    float x = p.x - n * t + 0.06 * sin(p.y * 2.5 + n * 1.7);
    float L = 1.5 + 1.7 * h11(n + 5.0);
    float d =
      length(vec2(x, p.z + 0.82 + 0.06 * sin(p.y * 3.0 + n))) - 0.055 * (1.0 - 0.2 * abs(sin(p.y * (14.0 + n))));
    d = max(d, p.y + 1.35);
    r = SU(r, vec2(d * 0.6, mod(n, 3.0) < 0.5 ? SINEW : CABLE), 0.05);
  }
  if (r.x < 0.1) r.x += (fbm3(p * 7.0) - 0.5) * 0.05;
  return r;
}
vec2 frame(vec3 p) {
  // heavy growth at the edges of sight
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  vec2 r = vec2(9.0, CABLE);
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      w = 0.42 - 0.045 * f;
    vec3 a = vec3(4.35 + 0.1 * f + 0.3 * sx * sin(f), -3.4, 0.3 * f),
      b = vec3(5.15 - 0.33 * f + 0.2 * sin(f * 3.0 + sx), -0.6 + 0.25 * f, -0.1 + 0.2 * f),
      c = vec3(4.3 - 0.75 * f + 0.3 * sx, 3.5, 0.2 * f);
    r = SU(
      r,
      vec2(
        smin(hose(q, a, b, w, w * 0.8, 17.0, 0.16), hose(q, b, c, w * 0.8, w * 0.75, 19.0, 0.16), 0.15),
        mod(f, 2.0) < 0.5
          ? CABLE
          : SINEW
      ),
      0.08
    );
  }
  {
    vec3 k = q - vec3(4.7 + 0.4 * sin(p.y * 0.7), 0, -0.45);
    float s = spine(k, 0.42);
    r = SU(r, vec2(s, BONE), 0.08);
  }
  {
    float n = round(p.x / 0.5);
    float x = p.x - n * 0.5;
    float L = 0.35 + 1.0 * h11(n + 2.0) * smoothstep(1.0, 4.5, abs(n * 0.5)) + 0.1;
    float yy = 3.05 - p.y;
    float d =
      length(vec2(x + 0.12 * sin(yy * 2.0 + n), p.z - 0.2)) -
      mix(0.13, 0.0, clamp(yy / L, 0.0, 1.0)) * (1.0 - 0.15 * abs(sin(yy * 24.0)));
    d = max(d, yy - L);
    r = SU(r, vec2(d * 0.6, mod(n, 2.0) < 0.5 ? BONE : SINEW), 0.08);
  }
  if (r.x < 0.1) r.x += (fbm3(p * 5.0) - 0.5) * 0.07;
  return r;
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? nave(p)
    : uPiece == 1
      ? ledge(p)
      : frame(p);
}
#include "skin.glsl"
#include "bake.glsl"
