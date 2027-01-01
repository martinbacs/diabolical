#include "../common/noise.glsl"
// The hero's nuke. First all light streams into his chest and the rest of the picture goes out. Then one ring runs through it,
// and what it has passed stands for a moment in cold light, like bones under a lamp. Works on the light itself, before glow and pixels.
// uK: how far the light is drawn in, how far the ring has come (under 0: not yet), how much of the cold is left, 1 when nothing may move.
in vec2 uv;
out vec4 o;
uniform sampler2D uC;
uniform vec4 uView, uK;
uniform vec2 uAt;
uniform float uT;
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = p - uAt;
  float r = length(d),
    in0 = uK.x,
    R = uK.y,
    left = uK.z,
    T = floor(uT * 24.0) / 24.0;
  vec2 n = d / max(r, 1.0);
  float veil = fbm(n * 3.0 + vec2(r * 0.012, T * 0.7)),
    e = r - R + (veil - 0.5) * 22.0,
    W = 10.0 + 0.04 * max(R, 0.0),
    front = R < 0.0 ? 0.0 : (e > 0.0 ? exp(-e * e / (W * W)) : exp(e / (W * 2.6))) * left;
  vec2 push = n * (in0 * (6.0 + 0.05 * r) * (R < 0.0 ? 1.0 : 0.0) - front * 11.0 * cos(e / W * 2.0)) * (1.0 - uK.w);
  vec3 c = texture(uC, uv + push / uView.zw * 0.5).rgb;
  float l = dot(c, vec3(0.35, 0.45, 0.2));
  float behind = R < 0.0 ? 0.0 : smoothstep(4.0, -26.0, e) * left;
  c = mix(c, vec3(0.05, 0.42, 0.58) * l * 1.5 + vec3(0.5, 0.95, 1.0) * l * l * 0.8, behind * 0.92);
  c *= mix(1.0, 0.05 + 1.15 * exp(-r * r / 1500.0), in0 * (1.0 - behind));
  float thread =
    pow(vn(n * 17.0 + vec2(floor(T * 9.0) * 3.1, 0.0)), 6.0) *
    smoothstep(0.35, 0.8, vn(vec2(r * 0.045 + T * 9.0, 3.0) + n * 5.0));
  if (R < 0.0) c += vec3(0.1, 0.75, 1.0) * thread * in0 * smoothstep(6.0, 26.0, r) * exp(-r / 85.0) * 1.6;
  c += vec3(0.12, 0.8, 1.0) * front * (0.18 + 1.1 * exp(-e * e / 7.0)) * (0.55 + 0.9 * veil);
  o = vec4(c, 1.0);
}
