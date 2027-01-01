#include "../common/noise.glsl"
// What the air carries: x smoke, y heat, z his cold light. The hall slowly breathes out new smoke along its floor; whatever burns heats the air and blackens it.
in vec2 uv;
out vec4 o;
uniform sampler2D uV, uAir, uLit;
uniform vec4 uBox, uStir[24], uHow[24];
uniform float uT, uDt, uGround, uNew;
uniform int uStirs;
vec2 swirl(vec2 p, float t) {
  for (int i = 0; i < 3; i++) {
    float f = float(i) + 1.0;
    p += vec2(sin(p.y * 1.3 / f + t * 0.7 + f * 1.7), cos(p.x * 1.1 / f - t * 0.6 + f * 2.3)) * 0.55 / f;
  }
  return p;
}
void main() {
  vec2 p = uBox.xy + (uv * 2.0 - 1.0) * uBox.zw,
    v = textureLod(uV, uv, 0.0).xy;
  vec4 a = textureLod(uAir, uv - v * uDt / (uBox.zw * 2.0), 0.0);
  float want =
    smoothstep(0.3, 0.8, fbm(swirl(vec2(p.x * 0.016 - uT * 0.045, p.y * 0.034), uT * 0.13) * 1.5)) *
    smoothstep(uGround + 105.0, uGround - 8.0, p.y);
  if (uNew > 0.5) a = vec4(want, 0.0, 0.0, 1.0);
  a.x += (want - a.x) * (1.0 - exp(-uDt * 0.42));
  a.y *= exp(-uDt * 1.5);
  a.z *= exp(-uDt * 2.6);
  vec4 e = textureLod(uLit, uv, 0.0);
  float hot = clamp((e.r - max(e.g * 0.9, e.b * 1.5)) * 2.5, 0.0, 1.0),
    cold = clamp((e.b - e.r * 1.5) * 2.0, 0.0, 1.0);
  a.y += hot * uDt * 5.0;
  a.x += hot * uDt * 1.7;
  a.z += cold * uDt * 5.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uStirs) break;
    vec2 d = p - uStir[i].xy;
    float r = uHow[i].x;
    float e = exp(-dot(d, d) / (r * r));
    if (uHow[i].w < 0.0) a.x -= uHow[i].w * e;
    else a.x *= 1.0 - uHow[i].w * e;
  }
  o = vec4(clamp(a.xyz, vec3(0.0), vec3(1.5, 2.0, 1.0)), 1.0);
}
