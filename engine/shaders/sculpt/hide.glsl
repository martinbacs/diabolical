#include "kit.glsl"
// The skin of the giant: the dead, pressed together and still trying to get out, in wet flesh with a few cables pulled through. Repeats every 8 units both ways.
uniform int uPiece;
const float W = 8.0,
  C = 1.6;
float wave(vec2 p, float k, float s) {
  return sin(p.x * PI * 2.0 / W * k + s + 1.3 * sin(p.y * PI * 2.0 / W + s * 2.0)) *
  sin(p.y * PI * 2.0 / W * k + s * 1.7 + 1.1 * sin(p.x * PI * 2.0 / W - s));
}
vec2 map(vec3 p) {
  vec2 r = vec2(
    -p.z + 0.55 + 0.16 * wave(p.xy, 2.0, 1.0) + 0.07 * wave(p.xy, 5.0, 4.0) + 0.018 * wave(p.xy, 13.0, 2.0),
    SINEW
  );
  r.x *= 0.8;
  // Cords flow round what lies between them: most are bare muscle, a few are pipes.
  float sway = 0.42 * sin(p.x * PI * 2.0 / W + 1.0) + 0.24 * sin(p.x * PI * 4.0 / W + p.y * PI * 2.0 / W);
  float s = 0.8,
    n = round((p.y + sway) / s),
    v = p.y + sway - n * s,
    h = h11(mod(n, 10.0) + 3.0);
  float lift = 0.36 + 0.3 * sin(p.x * PI * 2.0 / W * (1.0 + floor(h * 2.0)) + h * 40.0);
  bool pipe = h > 0.62;
  float rad = pipe ? 0.075 : 0.09 + 0.1 * h,
    cb =
      length(vec2(v, p.z - lift)) -
      rad *
        (pipe
          ? 1.0 - 0.1 * abs(sin(p.x * PI * 2.0 / W * 40.0))
          : 1.0 + 0.13 * sin(atan(p.z - lift, v) * 5.0 + p.x * PI * 2.0 / W * 3.0));
  r = SU(r, vec2(cb * 0.65, pipe ? CABLE : SINEW), 0.12);
  vec2 g = floor(p.xy / C);
  for (int j = -1; j < 2; j++)
    for (int i = -1; i < 2; i++) {
      vec2 c = g + vec2(i, j),
        m = mod(c, 5.0);
      float a = h21(m + 3.0),
        b = h21(m + 17.0),
        e = h21(m + 41.0),
        w = h21(m + 63.0);
      vec3 q = p - vec3((c + 0.5) * C + 0.5 * vec2(a - 0.5, b - 0.5), 0.4 + 0.26 * e);
      q.xy = rot((e - 0.5) * 3.6) * q.xy;
      q.xz = rot((b - 0.5) * 1.1) * q.xz;
      q.z = -q.z;
      float z = 0.78 + 0.42 * b;
      q /= z;
      if (w < 0.52) {
        // a skull, mouth open as far as it goes
        vec3 u = vec3(abs(q.x), q.yz);
        float open = 0.1 + 0.2 * a,
          d = ell(u - vec3(0, 0.08, 0), vec3(0.5, 0.56, 0.5));
        d = smin(d, ell(u - vec3(0.2, -0.26, 0.16), vec3(0.2, 0.15, 0.24)), 0.12);
        d = smin(d, ell(u - vec3(0, -0.42, 0.2), vec3(0.23, 0.14, 0.24)), 0.1);
        float jw = ell(u - vec3(0, -0.6 - open, 0.12), vec3(0.24, 0.1, 0.24));
        jw = smin(jw, cone(u, vec3(0.34, -0.2, 0.0), vec3(0.22, -0.6 - open, 0.12), 0.05, 0.07), 0.08);
        d = min(d, jw);
        d = smin(d, ell(u - vec3(0.19, 0.06, 0.43), vec3(0.17, 0.05, 0.08)), 0.06);
        d = smax(d, -ell(u - vec3(0.19, -0.09, 0.46), vec3(0.135, 0.13, 0.26)), 0.04);
        d = smax(d, -ell(u - vec3(0, -0.28, 0.46), vec3(0.055, 0.1, 0.16)), 0.03);
        r = SU(r, vec2(d * z * 0.8, BONE), 0.07);
        float t = clamp(round(u.x / 0.062), 0.0, 2.0);
        r = U(
          r,
          vec2(
            cone(u, vec3(t * 0.062, -0.5, 0.4 - t * 0.02), vec3(t * 0.062, -0.61, 0.41 - t * 0.02), 0.028, 0.01) * z,
            TOOTH
          )
        );
        r = U(
          r,
          vec2(
            cone(
              u,
              vec3(t * 0.062, -0.56 - open, 0.34 - t * 0.02),
              vec3(t * 0.062, -0.46 - open, 0.35 - t * 0.02),
              0.026,
              0.01
            ) *
              z,
            TOOTH
          )
        );
      } else if (w < 0.7) {
        float yy = q.y,
          k = clamp(round(yy / 0.22), -3.0, 3.0),
          R = 0.66 - 0.09 * abs(k) * 0.7;
        float d =
          length(vec2(length(q.xz * vec2(1.0, 1.2)) - R, yy - k * 0.22 + 0.2 * abs(q.x))) -
          0.05 * (1.0 - 0.4 * abs(q.x));
        r = SU(r, vec2(d * z * 0.65, BONE), 0.06);
        float kn = clamp(round(yy / 0.16), -4.0, 4.0);
        r = SU(r, vec2(ell(q - vec3(0, kn * 0.16, 0.6), vec3(0.09, 0.075, 0.1)) * z, BONE), 0.05);
      } else {
        // an arm that ends in a hand, clawing at the surface
        float d = smin(
          muscle(q, vec3(-0.85, -0.3, -0.1), vec3(0.06, 0.1, 0.22), 0.15, 0.19, 0.1, 8.0),
          ell(q - vec3(0.2, 0.13, 0.26), vec3(0.22, 0.19, 0.11)),
          0.08
        );
        for (int f = 0; f < 5; f++) {
          float k = float(f);
          vec3 o = vec3(0.34 - 0.12 * step(3.5, k), 0.0 + 0.09 * k, 0.27),
            kn = o + vec3(0.26 - 0.16 * step(3.5, k), 0.11 * (k - 1.4), 0.2);
          d = smin(
            d,
            min(cone(q, o, kn, 0.05, 0.045), cone(q, kn, kn + vec3(0.2, 0.05 * (k - 1.5), -0.2), 0.045, 0.016)),
            0.025
          );
        }
        r = SU(r, vec2(d * z * 0.9, e > 0.6 ? BONE : SINEW), 0.07);
      }
    }
  return r;
}
#include "skin.glsl"
#include "bake.glsl"
