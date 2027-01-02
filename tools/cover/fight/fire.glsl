// Muzzle fire, shots and sparks over the lit picture, and its glow.
#include "../../../engine/shaders/common/noise.glsl"
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform vec2 uRes;
// where a flash sits, which way it goes (angle), how big
uniform vec4 uMuzzle[3];
uniform vec3 uMuzzleC[3];
// shots: from, to
uniform vec4 uBolt[6];
uniform vec3 uBoltC[6];
uniform float uBoltW[6];
uniform vec3 uSpark;
float h1(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}
void main() {
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1);
  vec3 c = texture(uA, uv).rgb;
  for (int i = 0; i < 6; i++) {
    if (uBoltW[i] <= 0.0) continue;
    vec2 a = uBolt[i].xy,
      b = uBolt[i].zw,
      ab = b - a;
    float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0),
      d = length(p - a - ab * t),
      w = uBoltW[i] * mix(0.35, 1.0, t);
    d += 0.25 * w * (vn3(vec3(p * 60.0, 1.0)) - 0.5);
    c += uBoltC[i] * (exp(-d * d / (w * w * 5.0)) * 0.55);
    c = mix(c, mix(uBoltC[i] * 1.3, vec3(1.25, 1.2, 1.05), 0.75), smoothstep(w, w * 0.35, d));
  }
  for (int i = 0; i < 3; i++) {
    vec4 m = uMuzzle[i];
    if (m.w <= 0.0) continue;
    vec2 q = (p - m.xy) / m.w;
    float cs = cos(m.z),
      sn = sin(m.z);
    q = vec2(cs * q.x + sn * q.y, cs * q.y - sn * q.x);
    float l = length(q),
      a = atan(q.y, q.x);
    // a star of fire: one long tongue, thinner ones beside it
    float k = 0.17;
    for (int j = 0; j < 7; j++) {
      float w = j == 0 ? 0.0 : (float(j) - 3.5) * 0.62 + 0.25 * (h1(float(j + i * 9) + 3.0) - 0.5),
        da = a - w;
      da = abs(atan(sin(da), cos(da)));
      float len = j == 0 ? 1.15 : 0.35 + 0.35 * h1(float(j) + 20.0) * (1.4 - abs(w) * 0.4);
      k = max(k, len * pow(max(0.0, 1.0 - da / (j == 0 ? 0.34 : 0.22)), 1.3));
    }
    float r = l / k + 0.3 * (fbm3(vec3(q * 9.0 - vec2(l * 2.0, 0), 2.0 + float(i))) - 0.5);
    vec3 f = mix(vec3(1.25, 1.2, 1.0), uMuzzleC[i] * vec3(1.35, 1.1, 0.8), smoothstep(0.25, 0.62, r));
    f = mix(f, uMuzzleC[i] * vec3(0.95, 0.35, 0.15), smoothstep(0.6, 0.95, r));
    c = mix(c, f, smoothstep(1.02, 0.88, r));
    c += uMuzzleC[i] * (0.4 * exp(-l * l * 3.0) + 0.25 * exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 1.2));
  }
  // sparks
  for (int i = 0; i < 90; i++) {
    float k = float(i);
    vec2 a = vec2(h1(k + 1.0) * 1.9 - 0.95, h1(k + 41.0) * 1.1 - 0.55),
      d =
        normalize(vec2(0.6 - h1(k + 9.0) * 0.5, 0.5 + 0.5 * h1(k + 5.0))) * (0.004 + 0.02 * h1(k + 77.0) * h1(k + 3.0));
    float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0),
      w = 0.0007 + 0.0016 * h1(k + 13.0);
    c = mix(c, uSpark * 1.4, smoothstep(w, w * 0.4, length(p - a - d * t)));
  }
  o = vec4(c, 1);
}
