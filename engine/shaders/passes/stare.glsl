#include "../common/lit.glsl"
// The great eye looks at him, and what it looks at burns. Its pupil is the light of the place: it stands behind everything, falls out between the spires, and each of them throws its shadow away from it.
// Where a shadow lies nothing can happen to him. The same lines are in game/colossus/stare/rules.ts, so what is drawn is what hurts.
// uAt, uTo: its pupils, the same place while it has one. uK: how much of the other light is gone, how warm it looks, how much it burns now, 1 when nothing may move. uM: how high the ground is, how far its light reaches.
float way(vec2 p, vec2 from, float j) {
  vec2 d = p - from;
  float r = length(d),
    T = 1.0;
  for (int k = 0; k < 72; k++) {
    float q = r * (float(k) + j) / 72.0;
    vec2 w = at(from + d * (float(k) + j) / 72.0);
    vec4 A = textureLod(uW0, w, 0.0);
    /* a spire, and nothing else, stands in its way */
    float s = step(1.015, A.a) * step(A.a, 1.03) * step(2.0, r - q);
    T *= 1.0 - 0.42 * s;
  }
  return T;
}
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  Spot s = spot(uv);
  vec3 c = texture(uC, uv).rgb;
  float j = h21(floor(p / 0.7)),
    both = step(1.0, distance(uAt, uTo));
  float T = way(p, uAt, j),
    T2 = both > 0.5 ? way(p, uTo, j) : T;
  vec2 d = p - uAt,
    d2 = p - uTo;
  float r = length(d),
    r2 = length(d2),
    one = mix(1.0, 0.62, both);
  float far = exp(-r / uM.y) * T * one + both * exp(-r2 / uM.y) * T2 * one;
  float eye = step(1.5, s.boss) * 0.0 + step(0.5, s.boss) * step(s.boss, 1.5),
    spire = step(1.5, s.boss);
  // On what stands in it: from behind, so it runs along the edges, and lies on the ground between the shadows.
  float W = uK.y,
    B = uK.z;
  vec2 n1 = -d / max(r, 1.0),
    n2 = -d2 / max(r2, 1.0);
  float ground = smoothstep(0.35, 0.8, s.n.y) * smoothstep(uM.x + 22.0, uM.x + 6.0, p.y),
    side = pow(1.0 - s.n.z, 1.5);
  float edge1 = side * max(0.0, dot(s.n.xy, n1)),
    edge2 = side * max(0.0, dot(s.n.xy, n2));
  float fall1 = exp(-r / uM.y),
    fall2 = exp(-r2 / uM.y) * both;
  float self = spire > 0.5 ? 1.0 : T,
    self2 = spire > 0.5 ? 1.0 : T2;
  vec3 hot = mix(uHot, PALE, 0.35 + 0.45 * B);
  vec3 lit =
    s.al *
    hot *
    (1.0 - s.sky) *
    (1.0 - eye) *
    ((ground * 5.5 * (0.25 + 0.75 * s.ao) + 1.4 * (0.3 + 0.7 * s.ao) * (1.0 - s.n.z * 0.7)) * far +
      13.0 * (edge1 * fall1 * self + edge2 * fall2 * self2) * one) *
    (0.55 * W + 3.2 * B) *
    (s.he > 0.5
      ? 0.55
      : 1.0);
  // In the air between: dust that drifts through the light.
  float a = atan(d.y, d.x),
    dust = 0.35 + 1.1 * vn(p * 0.022 + vec2(uT * 0.25, -uT * 0.16)) * vn(p * 0.06 - vec2(0.0, uT * 0.5)),
    thread = 0.75 + 0.5 * vn(vec2(a * 26.0, uT * 0.7));
  float low = smoothstep(uM.x + 150.0, uM.x + 60.0, p.y);
  vec3 air = hot * far * dust * thread * (0.1 * W + 0.55 * B) * mix(0.25, 1.0, low);
  air *= s.he > 0.5 ? 0.25 : spire > 0.5 ? 0.18 : eye > 0.5 ? 0.35 : 1.0;
  float keep = 1.0 - uK.x * (s.he > 0.5 ? 0.25 : eye > 0.5 && s.em > 0.02 ? 0.0 : 0.8);
  o = vec4(c * keep + lit + air, 1.0);
}
