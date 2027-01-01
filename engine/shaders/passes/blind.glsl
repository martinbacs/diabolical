#include "../common/lit.glsl"
// Its eye has burst. What looked at him goes out, and the whole sky with it. Then its fire breaks out through the hole: one shaft of light, as wide as an eye, that has no lid and can't look away.
// It stands in the smoke, falls on everything in its way, and the hero and its own fingers throw their shadows through it. In the end its hand closes over the hole.
// uAt: the hole. uK: how dark, how strong the shaft, where it points, 1 when nothing may move. uM: how far the hand has closed, how wide the shaft, the ground where he stands, which way he is.
void main() {
  vec2 ax = vec2(cos(uK.z), sin(uK.z)),
    p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    root = uAt - ax * 46.0,
    d = p - uAt;
  float r = length(d);
  vec2 n = d / max(r, 1.0),
    f = p - root;
  float away = dot(d, ax);
  Spot s = spot(uv);
  vec3 c = texture(uC, uv).rgb;
  float P = uK.y,
    a = atan(ax.x * f.y - ax.y * f.x, dot(ax, f)),
    W = uM.y;
  // Its edge is as torn as the hole it comes out of, and there are hotter and thinner threads in it.
  float torn = 0.16 * (vn(vec2(a * 9.0 + 4.0, uT * 1.3)) - 0.5),
    in_ = smoothstep(W + 0.09, W - 0.07, abs(a + torn)) * smoothstep(-4.0, 9.0, away),
    thread = 0.55 + 0.75 * vn(vec2(a * 34.0, uT * 2.1)) * vn(vec2(a * 13.0 + 9.0, uT * 1.1 + r * 0.004));
  // Between its fingers.
  float gap = smoothstep(0.1, 0.5, abs(sin(a * 7.5 + 1.0 + 0.2 * sin(uT * 7.0)))) * smoothstep(1.0, 0.75, uM.x);
  in_ *= mix(1.0, gap, smoothstep(0.0, 0.5, uM.x));
  // What stands in its way: he, and what reaches down to the ground round him.
  float T = 1.0,
    j = h21(floor(p / 0.7));
  if (in_ > 0.01 || r < 120.0)
    for (int k = 0; k < 26; k++) {
      float q = r * (float(k) + j) / 26.0;
      if (q > r - 3.0) break;
      vec2 w = at(uAt + n * q);
      T *= 1.0 - 0.5 * step(0.5, textureLod(uH0, w, 0.0).a);
      if (q > 70.0 && uAt.y + n.y * q > uM.z + 12.0) {
        vec4 A = textureLod(uW0, w, 0.0);
        T *= 1.0 - 0.34 * step(1.002, A.a) * step(A.z, 70.0);
      }
    }
  // On surfaces: only where the shaft meets them, and its own face is lit round the hole.
  float on = lamp(s, p, vec3(uAt, 40.0), 340.0),
    round_ = lamp(s, p, vec3(uAt + ax * 20.0, 44.0), 52.0);
  vec3 lit =
    s.al *
    (mix(PALE, uHot, 0.25) * on * in_ * T * P * 85.0 + uHot * round_ * P * 26.0 * (1.0 - 0.8 * uM.x)) *
    (s.he > 0.5
      ? 0.3
      : 1.0);
  // In the air, thick with smoke that drifts through it.
  float floor_ = smoothstep(uM.z - 9.0, uM.z + 1.0, p.y);
  float smoke = 0.3 + 1.3 * vn(p * 0.02 + vec2(uT * 0.3, -uT * 0.2)) * vn(p * 0.055 - ax * uT * 0.9);
  float body = exp(-r / 250.0) * (0.5 + 0.5 * smoothstep(W, 0.0, abs(a)));
  vec3 air =
    mix(uHot, PALE, 0.55 * exp(-r / 120.0) + 0.25 * smoothstep(W, 0.0, abs(a))) *
    in_ *
    mix(1.0, T, 0.85) *
    thread *
    smoke *
    body *
    P *
    1.35 *
    floor_;
  float maw = length(vec2(away * 1.5, dot(d, vec2(-ax.y, ax.x)))) + 7.0 * (vn(p * 0.16 + uT * 0.6) - 0.5);
  air +=
    mix(uHot, PALE, smoothstep(15.0, 3.0, maw)) *
    P *
    (1.1 * smoothstep(17.0, 7.0, maw) + 0.05 * exp(-r / 60.0)) *
    (1.0 - 0.85 * uM.x);
  float keep = mix(1.0, s.sky > 0.5 ? 0.07 : s.he > 0.5 ? 0.6 : 0.05, uK.x);
  keep = mix(keep, max(keep, 0.55), step(0.3, s.em) * exp(-r / 90.0) * (1.0 - s.he));
  o = vec4(c * keep + lit + air * (s.he > 0.5 ? 0.25 : 1.0), 1.0);
}
