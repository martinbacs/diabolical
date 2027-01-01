#include "../common/lit.glsl"
// He dies, and the place goes dark at once. What light is left is his own, running out of his armour: for a moment it shows where he fell and what stood over him, with its shadow on everything behind it.
// Then it fails. The last that is seen are the eyes of what killed him. uAt: he. uK: how dark, how strong his light, how far it reaches, 1 when nothing may move. uM.x: how much of their eyes is left.
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = p - uAt;
  float r = length(d);
  vec2 n = d / max(r, 1.0);
  Spot s = spot(uv);
  vec3 c = texture(uC, uv).rgb,
    own = vec3(0.13, 0.78, 1.0);
  float P = uK.y,
    he = s.he;
  float T = 1.0,
    j = h21(floor(p / 0.7));
  if (he < 0.5 && P > 0.005)
    for (int k = 0; k < 26; k++) {
      float q = r * (float(k) + j) / 26.0;
      if (q < 5.0) continue;
      if (q > r - 5.0) break;
      vec2 w = at(uAt + n * q);
      float a = max(step(0.5, textureLod(uS0, w, 0.0).a), step(1.002, textureLod(uW0, w, 0.0).a));
      T *= 1.0 - 0.3 * a;
    }
  if (s.boss > 0.5) T = max(T, 0.55);
  vec3 lit =
    s.al *
    mix(own, vec3(0.8, 0.97, 1.0), 0.5 * exp(-r / 40.0)) *
    lamp(s, p, vec3(uAt, 46.0), uK.z) *
    T *
    P *
    19.0 *
    (he > 0.5
      ? 0.5
      : 1.0);
  vec3 air =
    own *
    P *
    T *
    (0.5 * exp(-r / 16.0) + 0.13 * exp(-r / 90.0)) *
    (0.5 + vn(p * 0.04 - vec2(0.0, uT * 0.3))) *
    (he > 0.5
      ? 0.2
      : 1.0);
  float l = dot(c, vec3(0.3, 0.45, 0.25)),
    eye = smoothstep(0.15, 0.5, s.em) * step(0.5, s.boss);
  float keep = mix(1.0, he > 0.5 ? 0.12 + 0.9 * min(1.0, P) : 0.03, uK.x);
  keep = mix(keep, 1.0, eye * uM.x);
  o = vec4(c * keep + lit + air, 1.0);
}
