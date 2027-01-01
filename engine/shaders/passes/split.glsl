#include "../common/noise.glsl"
// The Saint is broken open. Nothing is laid over the picture: a light of its own burns inside his chest, and it falls on the real hall. His ribs, his arms and the hero
// stand in its way, so blades of light come out between his bones, and their shadows run over floor and pillars and move as he moves. Then the bones give way,
// and all of it is out at once: the hall stands in the light of his heart, and he stands black against it in the form he has now.
// uK: how far all other light has gone out, how strong his is, how far the blow has come (under 0: not yet), 1 when nothing may move. uM: 1 once it is out, how long ago that was, how far it has climbed into his skull.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW1, uW2, uS0, uS1, uS2, uH0, uH1;
uniform vec4 uView, uK, uM;
uniform vec2 uAt;
uniform vec3 uHot;
uniform float uT;
vec2 at(vec2 p) {
  return (p - uView.xy) / uView.zw * 0.5 + 0.5;
}
// What of him stops the light: bone does, the hollows between do not.
float bone(vec2 p) {
  vec2 u = at(p);
  if (textureLod(uS0, u, 0.0).a < 0.5) return 0.0;
  vec4 e = textureLod(uS2, u, 0.0);
  return smoothstep(0.22, 0.55, e.y) * step(e.x, 0.25);
}
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = p - uAt;
  float r = length(d);
  vec2 n = d / max(r, 1.0);
  vec4 H = texture(uH0, uv);
  float he = H.a,
    be = texture(uS0, uv).a * (1.0 - he);
  // The blow is a swell in the stone itself: it heaves, and settles.
  float e = r - uK.z,
    W = 9.0 + 0.05 * max(uK.z, 0.0),
    swell = uK.z < 0.0 ? 0.0 : exp(-e * e / (W * W)) * exp(-uM.y * 1.6);
  vec2 push = n * swell * 13.0 * (1.0 - uK.w) * (1.0 - he),
    v = uv - push / uView.zw * 0.5;
  vec3 raw = texture(uC, uv).rgb,
    c = texture(uC, v).rgb;
  vec4 A = mix(texture(uW0, v), texture(uS0, uv), be);
  vec3 al = mix(texture(uW1, v).rgb, texture(uS1, uv).rgb, be);
  vec4 E = mix(texture(uW2, v), texture(uS2, uv), be);
  if (he > 0.5) {
    A = H;
    al = texture(uH1, uv).rgb;
    E = vec4(0, 1, 0, 0);
  }
  al *= al;
  // How much of the light gets here. More looks near his heart, where the ribs are.
  float T = 1.0,
    j = h21(floor(p / 0.7)) * 0.9;
  for (int k = 0; k < 30; k++) {
    float q = r * pow((float(k) + j) / 30.0, 1.5);
    vec2 s = uAt + n * q;
    if (q > r - 2.5) break;
    T *= 1.0 - mix(0.62, 0.24, uM.z) * bone(s) * smoothstep(1.0, 18.0, q);
    if (he < 0.5) T *= 1.0 - 0.8 * step(0.5, textureLod(uH0, at(s), 0.0).a);
  }
  // Once it is out nothing holds it back but himself.
  float M = uM.x;
  T = mix(T, mix(1.0, 0.0, be), 0.9 * M);
  float P = uK.y;
  vec3 N = vec3(A.xy + n * swell * 1.4, 0.0);
  N.z = sqrt(max(0.04, 1.0 - dot(A.xy, A.xy)));
  N = normalize(N);
  vec3 to = vec3(uAt, 8.0) - vec3(p, A.z);
  float dd = length(to);
  to /= dd;
  float lam = max(0.0, dot(N, to)),
    near = 1.0 / (1.0 + dd * dd / 42000.0);
  vec3 white = vec3(1.0, 0.8, 0.56),
    hue = mix(uHot, white, clamp(P * near * 1.5, 0.0, 1.0) * T);
  float keep = mix(1.0, 0.05, uK.x);
  if (he > 0.5) keep = mix(1.0, 0.62, uK.x);
  keep = mix(keep, 1.0, step(0.3, E.x) * be * 0.7);
  vec3 lit = al * hue * lam * T * near * P * mix(34.0, 13.0, M) * (0.2 + 0.8 * E.y) * (he > 0.5 ? 0.2 : 1.0);
  // The light in the air, thick with the dust of him.
  float dust = 0.45 + 0.9 * vn(p * 0.035 + vec2(0.0, uT * 0.5)) * vn(p * 0.09 - n * uT * 1.5 + 5.0);
  vec3 air =
    mix(uHot, white, exp(-r / 38.0) * min(1.0, P)) *
    T *
    dust *
    P *
    (0.7 * exp(-r / 55.0) + mix(0.3, 0.13, M) * exp(-r / 210.0)) *
    mix(1.25, 0.62, M);
  if (he > 0.5) air *= 0.25;
  c = c * keep + lit + air;
  // Against it he is black, with the light eating round his edges and through the holes in him.
  float out_ = 0.0;
  if (M * be > 0.01)
    for (int k = 0; k < 8; k++) {
      float a = float(k) * 0.785;
      out_ += 1.0 - step(0.5, textureLod(uS0, at(p + vec2(cos(a), sin(a)) * (1.6 + 1.4 * float(k & 1))), 0.0).a);
    }
  float hole = smoothstep(0.3, 0.08, E.y) * exp(-r / 60.0);
  c = mix(c, c * (1.0 - min(1.0, P * 1.2)), M * be * (1.0 - step(0.3, E.x) * 0.9));
  c +=
    mix(uHot, white, exp(-r / 70.0)) *
    be *
    M *
    min(P, 1.4) *
    (min(1.0, out_ * 0.2) * 0.5 * exp(-r / 45.0) + hole * 0.9);
  // In his skull it shows through eyes and jaws first.
  c += mix(uHot, white, 0.4) * be * uM.z * (1.0 - M) * P * 2.2 * smoothstep(0.5, 0.15, E.y) * exp(-r * r / 900.0);
  if (he > 0.5) c = max(c, raw * keep);
  o = vec4(c, 1.0);
}
