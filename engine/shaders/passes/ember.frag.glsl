#include "../common/noise.glsl"
// What is thrown at him in the shaft. Kind 0: a splinter of burning bone, flying straight. 1: a coal, heavy and round, that falls.
// 2: one he has caught: the same thing gone cold, in his own colour. Small and hard-edged: a black line, the danger colour, a white heart.
in vec2 P;
flat in vec4 a, b;
out vec4 o;
uniform vec4 uView;
uniform vec3 uFire;
uniform float uT, uGrid;
void main() {
  float px = uView.w * 2.0 / uGrid;
  vec2 q = (floor((a.xy + P) / px) + 0.5) * px - a.xy;
  float c = cos(a.w),
    s = sin(a.w);
  vec2 d = vec2(q.x * c + q.y * s, q.y * c - q.x * s) / a.z;
  float T = floor(uT * 20.0) / 20.0,
    n = vn(vec2(d.x * 1.4 + T * 9.0 + b.z * 30.0, d.y * 2.0 + b.z * 9.0)),
    h;
  if (b.y > 0.5 && b.y < 1.5) {
    float back = max(0.0, -d.x);
    h =
      1.15 - length(vec2(d.x > 0.0 ? d.x : d.x * 0.42, d.y * (1.0 + 0.25 * back))) - (n - 0.35) * 0.55 * min(back, 1.5);
  } else {
    h =
      1.0 -
      length(vec2(d.x > 0.0 ? d.x * 0.62 : d.x * 0.34, d.y * (1.5 + 0.3 * max(0.0, -d.x)))) -
      (n - 0.4) * 0.35 * max(0.0, -d.x);
  }
  vec3 f = b.y > 1.5 ? vec3(0.06, 0.62, 0.85) : uFire;
  if (h < -0.32) discard;
  vec3 k = h < 0.0 ? vec3(0) : h < 0.3 ? f * 0.75 : h < 0.62 ? f * 1.9 : mix(f, vec3(1), 0.72) * 2.6;
  float al = h < 0.0 ? 0.85 : 1.0;
  o = vec4(k * al, al);
}
