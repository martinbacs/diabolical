#include "../common/lit.glsl"
// Its face burns off it. That fire is the only light there is until it has eaten everything down to the horn. Then it rises in front of the black sun, and the sun flares up behind it:
// its horns stand against the light and their shadows come through the air towards him. Last the one eye it has left opens in the black.
// uAt: the sun. uTo: where the face burns, then the eye. uK: how dark, how strong the sun, how strong the fire or the eye, 1 when nothing may move. uM: 0 it burns, 1 it is the eye; how large the sun is; 0, 0.
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = uAt - p;
  float r = length(d);
  vec2 n = d / max(r, 1.0);
  Spot s = spot(uv);
  vec3 c = texture(uC, uv).rgb;
  float P = uK.y;
  // How much of the sun is free from here: everything near cuts its shape out of the light.
  float free = 0.0,
    sum = 0.0,
    j = h21(floor(p / 0.7) + floor(uT * 20.0) * 0.0);
  if (P > 0.005)
    for (int k = 0; k < 34; k++) {
      float q = (float(k) + j) / 34.0;
      vec2 w = at(mix(p, uAt, q));
      float here = mix(0.55, 1.5, q);
      vec4 A = textureLod(uW0, w, 0.0);
      float block = max(step(0.5, A.a) * step(-330.0, A.z), step(0.5, textureLod(uH0, w, 0.0).a));
      free += here * (1.0 - block);
      sum += here;
    }
  free /= max(sum, 1.0);
  float ray =
      0.6 + 0.6 * vn(vec2(atan(n.y, n.x) * 9.0, uT * 0.35)) * vn(vec2(atan(n.y, n.x) * 23.0, r * 0.004 - uT * 0.5)),
    open = free * free;
  vec3 sun = mix(uHot, PALE, clamp(exp(-r / 85.0) * 1.3, 0.0, 1.0));
  vec3 air =
    sun *
    P *
    ray *
    open *
    (1.2 * exp(-max(0.0, r - uM.y) / 42.0) + 0.16 * exp(-r / 300.0)) *
    smoothstep(uM.y * 0.86, uM.y * 1.04, r);
  // What has the sun behind it has only an edge of light: on its horns, on him, along the ground.
  float graze = pow(1.0 - s.n.z, 2.6) * max(0.0, dot(normalize(s.n.xy + 1e-4), n)),
    floor_ = max(0.0, s.n.y) * 0.5;
  vec3 rim =
    s.al *
    mix(uHot, PALE, 0.5) *
    (graze * 7.0 + floor_ * open * 9.0 * (1.0 - s.boss)) *
    P *
    (1.0 - s.sky) *
    exp(-r / 300.0) *
    (s.he > 0.5
      ? 0.35
      : 1.0);
  // The fire on its face, or its eye.
  vec2 e = p - uTo;
  float q = length(e),
    F = uK.z;
  vec3 glow =
    s.al *
      mix(uHot, PALE, 0.3 * uM.x) *
      lamp(s, p, vec3(uTo, mix(46.0, 70.0, uM.x)), mix(95.0, 60.0, uM.x)) *
      F *
      mix(13.0, 7.0, uM.x) *
      (s.he > 0.5
        ? 0.4
        : 1.0) +
    mix(uHot, PALE, exp(-q / 12.0)) * F * mix(0.1 * exp(-q / 50.0), 0.05 * exp(-q / 26.0), uM.x);
  float keep = mix(1.0, s.sky > 0.5 ? mix(0.06, 0.5, clamp(P, 0.0, 1.0)) : s.he > 0.5 ? 0.6 : 0.05, uK.x);
  keep = mix(keep, 1.0, step(0.25, s.em) * s.boss * min(1.0, F * 1.4));
  o = vec4(c * keep + air * (s.he > 0.5 ? 0.3 : 1.0) + rim + glow, 1.0);
}
