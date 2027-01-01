#include "../../../../engine/shaders/common/noise.glsl"
// Low-resolution picture to full screen: crisp pixels, glow, and a lens that suffers from the impact.
in vec2 uv;
out vec4 o;
uniform sampler2D uP, uB;
uniform vec2 uRes, uLow, uShake;
uniform float uT, uCA;
vec3 px(vec2 u) {
  vec2 t = u * uLow,
    f = fract(t),
    w = max(fwidth(t), 1e-4);
  return texture(
    uP,
    (floor(t) +
      0.5 +
      clamp((f - 0.5) / w + 0.0, -0.5, 0.5) * 0.0 +
      clamp((f - 1.0) / w + 0.5, 0.0, 0.5) +
      clamp(f / w - 0.5, -0.5, 0.0)) /
      uLow
  ).rgb;
}
void main() {
  vec2 u = uv + uShake,
    q = uv - 0.5,
    a = q * (0.3 + dot(q, q) * 2.0) * uCA;
  vec3 c = vec3(px(u - a).r, px(u).g, px(u + a).b);
  c += texture(uB, u).rgb * 0.9;
  c = 1.0 - exp(-c * 1.5);
  c = pow(c, vec3(1.0 / 2.2));
  c *= 1.0 - dot(q, q) * 1.1;
  c *= 0.94 + 0.06 * cos(uv.y * uLow.y * 6.2832);
  c += (h21(gl_FragCoord.xy + fract(uT) * 311.0) - 0.5) * 0.03 * smoothstep(0.0, 0.08, lum(c) + 0.02);
  o = vec4(c, 1);
}
