#include "../../../../engine/shaders/common/noise.glsl"
vec2 local(vec2 p, vec4 m) {
  p = (p - m.xy) / m.z;
  float c = cos(m.w),
    s = sin(m.w);
  return vec2(c * p.x + s * p.y, c * p.y - s * p.x);
}
bool take(sampler2D A, sampler2D B, sampler2D C, vec4 b, vec2 l, out vec4 n, out vec4 m, out vec4 x) {
  vec2 k = (l - b.xy) / b.zw * 0.5 + 0.5;
  n = textureLod(A, k, 0.0);
  m = textureLod(B, k, 0.0);
  x = textureLod(C, k, 0.0);
  bool on = n.a > 0.5 && all(greaterThan(k, vec2(0.002))) && all(lessThan(k, vec2(0.998)));
  m /= max(n.a, 0.01);
  x /= max(n.a, 0.01);
  n /= max(n.a, 0.01);
  return on;
}
vec3 normal(vec4 g, float ang) {
  float c = cos(ang),
    s = sin(ang);
  vec2 a = vec2(c * g.x - s * g.y, s * g.x + c * g.y);
  return normalize(vec3(a, sqrt(max(0.02, 1.0 - dot(a, a)))));
}
// Food, skin and cloth by candlelight. The sculptures carry which material each point is.
vec3 warm(vec4 g, vec4 m, vec4 x, float ang, float back) {
  vec3 n = normal(g, ang),
    al = m.rgb * m.rgb,
    L = normalize(vec3(-0.5, 0.62, 0.6)),
    h = normalize(L + vec3(0, 0, 1));
  float id = floor(x.x * 16.0 + 1.5),
    ao = x.y,
    k = max(0.0, dot(n, L)),
    gl = m.a;
  bool skin = id == 4.0 || id == 5.0 || id == 15.0;
  vec3 c =
    al *
    (vec3(1.0, 0.86, 0.66) * (skin ? smoothstep(-0.3, 1.0, dot(n, L)) : k) * 1.55 + vec3(0.17, 0.12, 0.13)) *
    (0.3 + 0.7 * ao);
  if (skin) c += al * al * vec3(1.0, 0.2, 0.1) * 0.55 * (1.0 - n.z);
  float s = max(0.0, dot(n, h));
  c += vec3(1.0, 0.9, 0.75) * (pow(s, 90.0) * 0.75 + pow(s, 22.0) * 0.16) * gl * gl * ao;
  c += vec3(1.0, 0.45, 0.15) * pow(max(0.0, dot(n, normalize(vec3(0.92, 0.1, -0.12)))), 2.0) * back * (0.25 + al * 2.0);
  if (id == 1.0) c = mix(vec3(0.12, 0.08, 0.06), vec3(1.0, 0.93, 0.82), smoothstep(-0.3, 0.9, n.y + n.x * 0.4)) * 1.1;
  return c;
}
