#include "../common/noise.glsl"
// The field's own current. Every step begins from the last one: where it moved it goes on moving, turns, and comes to rest slowly. xy: which way, units a second. z: what is left of the light it woke. w: how high the field stood, to know next time how it rose.
in vec2 uv;
out vec4 o;
uniform sampler2D uWas, uStill;
uniform vec2 uShift, uSize;
uniform vec4 uAt;
uniform float uT, uDt;
/**
 * Blows, shots and bodies going through it. uStir: where, and which way it pushes. uPush: how wide, and how hard outwards. uHole: where, how far it pulls, how wide it is.
 */
uniform vec4 uStir[32], uHole[8];
uniform vec2 uPush[32];
float mass(vec2 q) {
  vec4 m = texture(uStill, q);
  return clamp(m.x, -6.0, 30.0) + 4.0 * m.y;
}
void main() {
  vec2 P = (uAt.xy + uv * uSize) * uAt.z,
    cell = 1.0 / uSize,
    at = uv + uShift;
  float out0 = step(0.0, min(min(at.x, at.y), min(1.0 - at.x, 1.0 - at.y)));
  vec4 here = texture(uWas, at);
  vec2 back = at - here.xy * uDt / (uSize * uAt.z);
  vec4 was = texture(uWas, back) * out0;
  vec2 v = was.xy;
  float h = mass(uv),
    e = was.z * exp(-uDt * (1.1 + 1.9 * was.z));
  // A wave that goes by takes along what it lifts.
  float dh = out0 * clamp((h - here.w) / max(uDt, 0.004), -150.0, 150.0);
  vec2 g =
    vec2(
      mass(uv + vec2(cell.x, 0.0)) - mass(uv - vec2(cell.x, 0.0)),
      mass(uv + vec2(0.0, cell.y)) - mass(uv - vec2(0.0, cell.y))
    ) /
    (2.0 * uAt.z);
  vec2 f = -g * dh * 46.0;
  f *= min(1.0, 1500.0 / (length(f) + 0.01));
  v += f * uDt;
  for (int i = 0; i < 32; i++) {
    vec2 q = uPush[i];
    if (q.x <= 0.0) break;
    vec2 d = P - uStir[i].xy;
    float r = length(d);
    if (r < q.x * 2.5) v += (uStir[i].zw + d / (r + 2.0) * q.y) * exp(-r * r / (q.x * q.x)) * uDt * 7.0;
  }
  // Round a hole it runs in, and winds as water does.
  float w = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 q = uHole[i];
    if (q.z <= 0.0) break;
    vec2 d = P - q.xy;
    float r = length(d),
      k = clamp(1.0 - r / (q.z * 1.35), 0.0, 1.0);
    if (k > 0.0) {
      d /= r + 0.01;
      v += ((-d * 0.75 + vec2(-d.y, d.x)) * (22.0 + 95.0 * k * k) - v) * min(1.0, uDt * 6.0 * k);
      w = max(w, k);
    }
  }
  // It curls by itself, the more the faster it is, and breathes where nothing happens.
  float a = 0.7,
    n0 = vn(P * 0.026 + uT * 0.1),
    s = length(v);
  vec2 curl =
    vec2(vn(P * 0.026 + vec2(0.0, a * 0.1) + uT * 0.1) - n0, n0 - vn(P * 0.026 + vec2(a * 0.1, 0.0) + uT * 0.1)) * 14.0;
  v += curl * (7.0 + s * 0.9) * uDt * 2.0;
  v *= exp(-uDt * (w > 0.0 ? 0.9 : 1.5));
  s = length(v);
  v *= min(1.0, 190.0 / (s + 0.01));
  e = max(max(e, smoothstep(14.0, 130.0, s) * 1.15), 0.95 * smoothstep(0.0, 0.6, w));
  o = vec4(v, e, h);
}
