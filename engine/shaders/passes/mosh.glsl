#include "../common/noise.glsl"
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uPrev, uH;
uniform float uT, uCor, uTrail, uTear, uRot, uNoise, uGuard;
uniform vec2 uRes;
void main() {
  vec2 u = uv;
  vec4 c = texture(uC, u);
  float tk = floor(uT * 9.0);
  vec2 b = floor(uv * vec2(56.0, 32.0));
  float big = h21(floor(uv * vec2(9.0, 6.0)) + floor(uT * 1.7) * 3.1);
  float n = h21(b + tk * 7.0);
  vec4 raw = c;
  if (uTear > 0.0) {
    float row = floor(uv.y * 70.0),
      band = floor(uv.y * 7.0 + uT * 0.6),
      on = step(1.0 - uTear * 0.45, h21(vec2(row, tk))),
      sh = step(1.0 - uTear * 0.6, h21(vec2(band, floor(uT * 3.0))));
    u.x += (on * (h11(row + tk) - 0.5) * 0.16 + sh * (h11(band + floor(uT * 3.0)) - 0.5) * 0.22) * uTear;
    c = texture(uC, u);
  }
  if (uCor > 0.0) {
    float on = step(1.0 - uCor * 0.5, big) * step(1.0 - uCor * 0.85, n);
    vec2 j = (h22(b + tk) - 0.5) * vec2(0.09, 0.05) * uCor;
    c = texture(uC, u + on * j);
    vec4 pv = texture(uPrev, uv + on * j * 0.6 + vec2(0, 0.0025) * on);
    c = mix(c, pv, on * 0.86);
  }
  if (uRot > 0.0) {
    // rot: colour turns to something the palette never held
    float r = fbm(uv * vec2(9.0, 5.0) + vec2(vn(uv * 6.0 + uT * 0.2), uT * 0.12));
    float rot_ = smoothstep(0.66 - 0.3 * uRot, 0.7 - 0.28 * uRot, r) * uRot;
    float edge = exp(-abs(r - (0.67 - 0.3 * uRot)) * 70.0) * uRot;
    vec3 q = c.rgb;
    q = mix(q, vec3(q.b * 1.1, q.r * 0.8, q.g * 1.15), rot_ * 0.8);
    q *= 1.0 - rot_ * 0.45 * (0.5 + 0.5 * sin(uv.y * 260.0 + r * 40.0 - uT * 2.0));
    c.rgb = q + edge * vec3(0.25, 1.0, 0.85) * 0.55;
  }
  if (uNoise > 0.0) {
    float s = h21(floor(uv * uRes * 0.5) + floor(uT * 24.0) * 13.7),
      b = vn(vec2(uv.y * 18.0, uT * 5.0));
    c.rgb = mix(
      c.rgb,
      vec3(s * s) * (0.12 + c.rgb * 1.6),
      uNoise * 0.85 * smoothstep(0.75 - 0.6 * uNoise, 1.0, b * 0.6 + s * 0.4)
    );
  }
  if (uTrail > 0.0) {
    vec2 f = vec2(vn(uv * 7.0 + uT * 0.3), vn(uv * 7.0 - uT * 0.25 + 4.0)) - 0.5;
    vec4 pv = texture(uPrev, uv + f * 0.006 + vec2(0, -0.0012));
    c.rgb = mix(c.rgb, max(c.rgb * 0.75, pv.rgb * 0.985), uTrail * 0.94);
  }
  c = mix(c, raw, step(0.5, texture(uH, uv).a) * uGuard);
  o = min(c, vec4(20.0));
}
