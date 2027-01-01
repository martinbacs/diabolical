#include "../common/noise.glsl"
// A dark place is lit by the fire of one heart. The fire does not fly: it runs in the seams of the stone, from hollow to hollow,
// and what it has passed keeps its light. uK: how dark it is before, how far the fire has come, how much of it still glows, how strongly the heart beats now.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW2, uS0, uS2, uH0;
uniform vec4 uView, uK;
uniform vec2 uAt;
uniform vec3 uHot;
uniform float uT;
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = p - uAt;
  float r = length(d),
    he = texture(uH0, uv).a,
    be = texture(uS0, uv).a,
    T = floor(uT * 20.0) / 20.0;
  vec3 c = texture(uC, uv).rgb;
  float ao = mix(texture(uW2, uv).y, texture(uS2, uv).y, be),
    stone = max(be, texture(uW0, uv).a);
  vec2 n = mix(texture(uW0, uv).xy, texture(uS0, uv).xy, be);
  float path = r + (fbm(p * 0.03) - 0.5) * 120.0 + (ao - 0.5) * 34.0,
    e = path - uK.y,
    seam = pow(smoothstep(0.62, 0.08, ao), 1.5) + 0.8 * pow(clamp(length(n), 0.0, 1.0), 8.0);
  float lit = smoothstep(8.0, -46.0, e),
    front = exp(-e * e / 70.0),
    trail = e < 0.0 ? exp(e / 120.0) : 0.0;
  float beat = uK.w * exp(-r * r / (2500.0 + 9000.0 * uK.w)),
    dark = uK.x * (1.0 - lit);
  vec3 night = c * (0.035 + 1.1 * beat) + uHot * beat * 1.1 * seam * stone;
  c = mix(c, night, dark);
  float grain = 0.6 + 0.8 * vn(p * 0.13 + vec2(0.0, -T * 4.0));
  c += (uHot * (front * 1.5 + trail * 0.5) + vec3(1.0, 0.85, 0.55) * front * front * 0.8) * seam * stone * grain * uK.z;
  o = vec4(mix(c, texture(uC, uv).rgb, he), 1.0);
}
