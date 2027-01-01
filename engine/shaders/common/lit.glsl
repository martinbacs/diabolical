#include "noise.glsl"
// What the great moments share (game/omens.ts): they light the real surfaces of the place, of what fights there and of the hero, and lay nothing over the finished picture.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW1, uW2, uS0, uS1, uS2, uH0, uH1;
uniform vec4 uView, uK, uM;
uniform vec2 uAt, uTo;
uniform vec3 uHot;
uniform float uT;
vec2 at(vec2 p) {
  return (p - uView.xy) / uView.zw * 0.5 + 0.5;
}
const vec3 PALE = vec3(1.0, 0.8, 0.56);
// A point of the picture. z: how near. ao: how open it lies. em: how much it burns by itself. he: the hero. boss: what fights him, 1; 2 for the vessels it hangs in. sky: nothing is there.
struct Spot {
  vec3 n, al;
  float z, ao, em, he, boss, sky;
};
float whose(vec4 a, float s) {
  return s > 0.5
    ? 1.0
    : a.a > 1.015 && a.a < 1.03
      ? 2.0
      : a.a > 1.002
        ? 1.0
        : 0.0;
}
Spot spot(vec2 u) {
  vec4 H = texture(uH0, u),
    S = texture(uS0, u),
    A = texture(uW0, u),
    E = texture(uW2, u);
  vec3 al = texture(uW1, u).rgb;
  float he = step(0.5, H.a),
    s = step(0.5, S.a);
  if (s > 0.5) {
    A = vec4(S.xyz, 1.0);
    al = texture(uS1, u).rgb;
    E = texture(uS2, u);
  }
  if (he > 0.5) {
    A = vec4(H.xyz, 1.0);
    al = texture(uH1, u).rgb;
    E = vec4(0.0, 1.0, 0.0, 0.0);
  }
  vec3 n = vec3(A.xy, 0.0);
  n.z = sqrt(max(0.04, 1.0 - dot(A.xy, A.xy)));
  return Spot(normalize(n), al * al, A.z, E.y, E.x, he, he > 0.5 ? 0.0 : whose(A, s), step(A.a, 0.5));
}
// How a light at l, d units in front of the stage, falls on it. wide: how far it reaches.
float lamp(Spot s, vec2 p, vec3 l, float wide) {
  vec3 to = l - vec3(p, s.z);
  float q = dot(to, to);
  return max(0.0, dot(s.n, to) / sqrt(q)) / (1.0 + q / (wide * wide)) * (0.2 + 0.8 * s.ao) * (1.0 - s.sky);
}
