#include "../common/noise.glsl"
// Moves the air: it carries itself along, whatever burns lifts it, and everything that goes through it takes it along.
// uStir: where, and how fast it goes. uHow: how wide, how firmly it takes the air along, how hard it blows it outwards. uNuke: where, how far all is drawn in, how far its ring has come (under 0 not yet).
in vec2 uv;
out vec4 o;
uniform sampler2D uV, uAir;
uniform vec4 uBox, uStir[24], uHow[24], uNuke;
uniform float uT, uDt, uGround, uAfter;
uniform int uStirs;
vec2 at(vec2 q) {
  return textureLod(uV, q, 0.0).xy;
}
float turn(vec2 q, vec2 c) {
  return at(q + vec2(c.x, 0.0)).y - at(q - vec2(c.x, 0.0)).y - at(q + vec2(0.0, c.y)).x + at(q - vec2(0.0, c.y)).x;
}
void main() {
  vec2 c = 1.0 / vec2(textureSize(uV, 0)),
    p = uBox.xy + (uv * 2.0 - 1.0) * uBox.zw,
    v = at(uv - at(uv) * uDt / (uBox.zw * 2.0)) * exp(-uDt * 0.55);
  vec4 a = textureLod(uAir, uv, 0.0);
  // Small whirls are kept alive, or the grid would smooth them away.
  float w = turn(uv, c);
  vec2 g = vec2(
    abs(turn(uv + vec2(c.x, 0.0), c)) - abs(turn(uv - vec2(c.x, 0.0), c)),
    abs(turn(uv + vec2(0.0, c.y), c)) - abs(turn(uv - vec2(0.0, c.y), c))
  );
  g /= length(g) + 1.0;
  v += vec2(g.y, -g.x) * w * uDt * 4.0;
  v.y += min(a.y, 2.0) * 95.0 * uDt;
  float n = vn(p * 0.02 + uT * 0.07);
  v += vec2(vn(p * 0.02 + vec2(0.0, 0.2) + uT * 0.07) - n, n - vn(p * 0.02 + vec2(0.2, 0.0) + uT * 0.07)) * 330.0 * uDt;
  for (int i = 0; i < 24; i++) {
    if (i >= uStirs) break;
    vec4 s = uStir[i],
      h = uHow[i];
    vec2 d = p - s.xy;
    float e = exp(-dot(d, d) / (h.x * h.x));
    v = mix(v, s.zw, min(1.0, h.y * e));
    v += d / (length(d) + 1.0) * h.z * e * uDt;
  }
  vec2 d = p - uNuke.xy;
  float r = length(d);
  d /= r + 1.0;
  v -= d * uNuke.z * 1500.0 * uDt * smoothstep(0.0, 16.0, r) * step(uNuke.w, 0.0);
  if (uNuke.w > 0.0) {
    float e = (r - uNuke.w) / 16.0;
    v += d * exp(-e * e) * uAfter * 5200.0 * uDt;
  }
  float s = length(v);
  v *= min(1.0, 420.0 / (s + 0.01));
  v *= smoothstep(uGround - 9.0, uGround - 3.0, p.y);
  vec2 rim = min(uv, 1.0 - uv) / c;
  v *= smoothstep(0.0, 3.0, min(rim.x, rim.y));
  o = vec4(v, 0.0, 1.0);
}
