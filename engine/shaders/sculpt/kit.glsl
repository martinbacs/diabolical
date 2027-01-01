// Sculpting kit: distance shapes for bone, sinew and machine. The viewer looks along +z.
#include "../common/noise.glsl"
const float BONE = 1.0,
  SINEW = 2.0,
  CABLE = 3.0,
  TOOTH = 4.0,
  FIRE = 5.0,
  STONE = 6.0,
  MEMB = 7.0;
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}
vec2 U(vec2 a, vec2 b) {
  return a.x < b.x
    ? a
    : b;
}
vec2 SU(vec2 a, vec2 b, float k) {
  return vec2(smin(a.x, b.x, k), a.x < b.x ? a.y : b.y);
}
float ell(vec3 p, vec3 r) {
  float k0 = length(p / r),
    k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a,
    ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return (length(pa - ba * h) - mix(ra, rb, h)) * 0.94;
}
// A tube with stacked rings, like a trachea or a hose.
float hose(vec3 p, vec3 a, vec3 b, float ra, float rb, float n, float amp) {
  vec3 pa = p - a,
    ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float r = mix(ra, rb, h);
  return (length(pa - ba * h) - r * (1.0 - amp + amp * sqrt(abs(sin(h * n * PI))))) * 0.8;
}
// Muscle: a tapered bundle of twisted fibres.
float muscle(vec3 p, vec3 a, vec3 b, float ra, float rm, float rb, float fibres) {
  vec3 ba = b - a;
  float L = length(ba);
  vec3 w = ba / L,
    u = normalize(cross(w, abs(w.z) > 0.8 ? vec3(0, 1, 0) : vec3(0, 0, 1))),
    v = cross(w, u);
  vec3 q = p - a;
  float h = clamp(dot(q, w) / L, 0.0, 1.0);
  vec3 c = q - w * h * L;
  float an = atan(dot(c, v), dot(c, u));
  float r = mix(mix(ra, rb, h), rm, 4.0 * h * (1.0 - h));
  return (length(c) - r * (1.0 - 0.13 * abs(sin(an * fibres * 0.5 + h * 5.0 + 2.0 * sin(h * 3.0))))) * 0.8;
}
