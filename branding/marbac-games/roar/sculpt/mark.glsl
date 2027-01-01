#include "../../../../engine/shaders/sculpt/kit.glsl"
// The MARBAC mark: a skull whose brow and two spines spell an M, its jaw, and the carved name.
uniform int uPiece;
float rough(vec3 p, float d) {
  return d < 0.12
    ? d + (fbm3(p * 8.0) - 0.5) * 0.06 + 0.03 * (abs(fbm3(p * vec3(5.0, 3.0, 5.0) + 4.0) - 0.5) - 0.1)
    : d;
}
// ---- the head
vec2 crown(vec3 p) {
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = ell(p - vec3(0, 0.12, 0.22), vec3(0.74, 0.62, 0.5));
  d = smin(d, cone(q, vec3(0.66, -0.12, 0.08), vec3(0.3, -0.42, -0.2), 0.13, 0.1), 0.08); // cheekbones
  d = smin(d, cone(q, vec3(0, 0.1, -0.22), vec3(0, -0.62, -0.26), 0.17, 0.2), 0.12); // muzzle
  d = smin(d, cone(q, vec3(0.06, -0.66, -0.2), vec3(0.46, -0.56, 0.02), 0.15, 0.1), 0.09);
  d = smax(d, -ell(q - vec3(0.5, -0.44, -0.02), vec3(0.13, 0.09, 0.3)), 0.05); // upper jaw
  vec3 e = q - vec3(0.35, -0.05, -0.3);
  e.xy = rot(-0.28) * e.xy;
  d = smax(d, -ell(e, vec3(0.25, 0.215, 0.55)), 0.03); // sockets
  d = smax(d, -cone(q, vec3(0.035, -0.24, -0.42), vec3(0.085, -0.45, -0.4), 0.03, 0.075), 0.02); // nose
  // the middle of the M: a brow that rises from the bridge of the nose into two peaks
  float n = 0.9 + 0.1 * sin(length(q.xy - vec2(0, 0.2)) * 34.0);
  float b = smin(
    cone(q, vec3(0.0, 0.16, -0.34), vec3(0.62, 0.62, -0.24), 0.15, 0.17 * n),
    cone(q, vec3(0.62, 0.62, -0.24), vec3(1.16, 1.5, -0.02), 0.17 * n, 0.1 * n),
    0.08
  );
  b = smin(b, cone(q, vec3(1.16, 1.5, -0.02), vec3(1.3, 1.95 + 0.06 * sx, 0.1), 0.1, 0.006), 0.05);
  d = smin(d, b, 0.07);
  vec2 r = vec2(rough(p, d), BONE);
  // the outer legs of the M: two spines that hang from the peaks
  {
    float y0 = clamp(p.y, -1.25, 1.35),
      u = (1.35 - y0) / 2.6,
      xc = 1.2 + 0.1 * sin(u * 3.1) - 0.12 * u,
      zc = 0.02 - 0.1 * sin(u * 3.1);
    float id = clamp(round((p.y - 0.05) / 0.2), -6.0, 6.0),
      yy = p.y - id * 0.2 - 0.05,
      s = 1.0 - 0.55 * u;
    vec3 v = vec3(q.x - xc, yy, p.z - zc);
    float k = ell(v, vec3(0.17 * s, 0.088, 0.17 * s));
    k = smin(k, cone(v, vec3(0.05, 0, 0), vec3(0.32 * s, 0.07, 0.03), 0.05 * s, 0.008), 0.05);
    k = smin(k, cone(v, vec3(0, 0, -0.05), vec3(-0.03, -0.06, -0.27 * s), 0.05 * s, 0.008), 0.04);
    k = smin(k, max(length(v.xz) - 0.085 * s, abs(p.y - 0.05) - 1.3), 0.05);
    k = smin(k, cone(q, vec3(1.08, -1.2, 0.02), vec3(1.0, -1.62, -0.06), 0.07, 0.004), 0.05);
    r = SU(r, vec2(k * 0.85, BONE), 0.06);
  }
  // teeth, none of them agreeing
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    vec3 a = vec3(0.05 + f * 0.082, -0.75 + f * 0.03, -0.33 + 0.055 * f);
    float L = 0.12 + 0.2 * pow(h11(f * 3.7 + sx * 2.0), 2.0) + (i == 2 ? 0.2 : 0.0);
    r = U(r, vec2(cone(q, a, a + vec3(0.01, -L, -0.03), 0.046, 0.006), TOOTH));
  }
  // sinew from the spines to the cheeks
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    r = SU(
      r,
      vec2(
        muscle(q, vec3(0.6, 0.22 - 0.18 * f, 0.12), vec3(1.16, 0.55 - 0.34 * f, 0.05), 0.06, 0.03, 0.05, 7.0),
        SINEW
      ),
      0.05
    );
  }
  return r;
}
vec2 jaw(vec3 p) {
  // hinge line at y=0
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = cone(q, vec3(0.44, 0.95, 0.24), vec3(0.56, 0.3, 0.12), 0.07, 0.1);
  d = smin(d, cone(q, vec3(0.56, 0.3, 0.12), vec3(0.56, -0.22, 0.04), 0.1, 0.12), 0.06);
  d = smin(d, cone(q, vec3(0.56, -0.22, 0.04), vec3(0.3, -0.5, -0.18), 0.12, 0.11), 0.08);
  d = smin(d, cone(q, vec3(0.3, -0.5, -0.18), vec3(0, -0.58, -0.28), 0.11, 0.14), 0.09);
  d = smin(d, cone(q, vec3(0.08, -0.62, -0.28), vec3(0.13, -0.98, -0.32), 0.09, 0.008), 0.07);
  vec2 r = vec2(rough(p, d), BONE);
  for (int i = 0; i < 6; i++) {
    float f = float(i),
      k = f / 5.0;
    vec3 a = mix(vec3(0.05, -0.48, -0.33), vec3(0.5, -0.22, -0.02), k);
    float L = 0.12 + 0.2 * pow(h11(f * 5.7 + sx * 3.0), 1.6) + (i == 3 ? 0.14 : 0.0);
    r = U(r, vec2(cone(q, a, a + vec3(0.0, L, -0.03), 0.044, 0.006), TOOTH));
  }
  return r;
}
// ---- the name: blades cut from slabs of bone
float cut(vec2 p, vec2 a, vec2 b, float wa, float wb) {
  vec2 e = b - a;
  float L = length(e);
  e /= L;
  vec2 q = p - a;
  float t = dot(q, e);
  return max(abs(q.x * e.y - q.y * e.x) - mix(wa, wb, clamp(t / L, 0.0, 1.0)), max(-t, t - L)) * 0.93;
}
#define K(ax, ay, bx, by, wa, wb) (d = min(d, cut(p, vec2(ax, ay), vec2(bx, by), wa, wb)))
float glyph(vec2 p, int c) {
  float d = 1e3;
  if (c == 0) {
    p.x = abs(p.x);
    K(0.44, 0.78, 0.44, -0.98, 0.14, 0.03);
    K(0.5, 0.8, 0.0, -0.3, 0.13, 0.09);
  } // M
  else if (c == 1) {
    K(-0.02, 0.84, 0.4, -0.72, 0.08, 0.15);
    K(0.02, 0.84, -0.42, -0.8, 0.08, 0.1);
    K(-0.3, -0.26, 0.3, -0.2, 0.055, 0.075);
  } // A
  else if (c == 2) {
    K(-0.3, 0.76, -0.3, -0.92, 0.15, 0.04);
    K(-0.4, 0.62, 0.2, 0.62, 0.1, 0.1);
    K(0.14, 0.72, 0.32, 0.24, 0.1, 0.12);
    K(0.36, 0.3, -0.3, 0.02, 0.1, 0.07);
    K(-0.1, 0.1, 0.42, -0.9, 0.13, 0.03);
  } // R
  else if (c == 3) {
    K(-0.3, 0.76, -0.3, -0.72, 0.15, 0.15);
    K(-0.4, 0.62, 0.16, 0.62, 0.1, 0.1);
    K(0.1, 0.72, 0.27, 0.3, 0.1, 0.11);
    K(0.3, 0.36, -0.3, 0.04, 0.09, 0.07);
    K(-0.3, 0.1, 0.36, -0.18, 0.07, 0.09);
    K(0.35, -0.08, 0.2, -0.7, 0.12, 0.12);
    K(0.3, -0.61, -0.44, -0.61, 0.1, 0.1);
  } // B
  else if (c == 4 || c == 5) {
    K(0.44, 0.74, 0.36, 0.36, 0.09, 0.03);
    K(0.46, 0.62, -0.1, 0.64, 0.1, 0.1);
    K(-0.04, 0.72, -0.36, 0.22, 0.11, 0.14);
    K(-0.33, 0.32, -0.33, -0.32, 0.14, 0.14);
    K(-0.36, -0.22, -0.04, -0.72, 0.14, 0.11);
    K(-0.1, -0.64, 0.46, -0.56, 0.1, c == 4 ? 0.03 : 0.1);
    if (c == 5) {
      K(0.36, -0.64, 0.36, -0.02, 0.12, 0.12);
      K(0.46, -0.1, 0.04, -0.1, 0.08, 0.08);
    }
  } // C, G
  else if (c == 6) {
    K(-0.3, 0.72, -0.3, -0.72, 0.15, 0.15);
    K(-0.4, 0.62, 0.36, 0.62, 0.1, 0.09);
    K(-0.3, 0.0, 0.24, 0.0, 0.09, 0.08);
    K(-0.4, -0.62, 0.4, -0.62, 0.1, 0.09);
  } // E
  else {
    K(0.38, 0.62, -0.34, 0.62, 0.09, 0.1);
    K(-0.29, 0.7, -0.29, 0.06, 0.12, 0.12);
    K(-0.38, 0.12, 0.36, -0.1, 0.1, 0.1);
    K(0.29, -0.04, 0.29, -0.7, 0.12, 0.12);
    K(0.38, -0.62, -0.4, -0.62, 0.1, 0.09);
  } // S
  return d;
}
vec2 name(vec3 p, bool big) {
  int n = big ? 6 : 5;
  float w = big ? 1.16 : 1.12;
  float i = clamp(floor(p.x / w + float(n) * 0.5), 0.0, float(n) - 1.0);
  vec2 l = vec2(p.x - (i + 0.5 - float(n) * 0.5) * w, p.y);
  int k = int(i);
  int c = big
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
  if (big && k == 5) l.x *= 1.0;
  if (!big && k == 2) l.y = max(l.y, -0.72) + (l.y < -0.72 ? l.y + 0.72 : 0.0);
  float d = glyph(l, c);
  d += (vn(p.xy * 7.0) - 0.5) * 0.03;
  float z = abs(p.z) - 0.2,
    b = smax(d, z + max(0.0, d + 0.12) * 1.4, 0.03); // bevelled edges catch the light
  float cr = abs(fbm3(vec3(p.xy * 2.4, 3.0)) - 0.5);
  b = max(b, -(cr - 0.0) + 0.006 - step(p.z, -0.0) * 0.0); // hairline cracks
  b = b < 0.1 ? b + (fbm3(p * 9.0) - 0.5) * 0.045 : b;
  float gap = min(l.x + w * 0.5, w * 0.5 - l.x);
  if (d > 0.2) b = min(b, max(gap, 0.12)); // never step past a neighbouring letter
  return vec2(b * 0.8, BONE);
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? crown(p)
    : uPiece == 1
      ? jaw(p)
      : name(p, uPiece == 2);
}
#include "../../../../engine/shaders/sculpt/skin.glsl"
#include "../../../../engine/shaders/sculpt/bake.glsl"
