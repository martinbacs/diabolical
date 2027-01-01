#include "../common/noise.glsl"
in vec2 uv;
out vec4 o;
uniform sampler2D uC;
uniform vec2 uRes;
uniform float uPx, uPxAmt, uQuant, uBits, uPal, uDither, uExpo, uFxAmt, uT, uSat, uCon;
uniform vec3 uPalC[40];
uniform int uFx;
vec3 tone(vec3 c) {
  c *= uExpo;
  c = mix(vec3(lum(c)), c, uSat);
  c = max(c, 0.0);
  c = 0.16 * pow(c / 0.16, vec3(uCon));
  vec3 h = 0.62 + 0.38 * tanh((c - 0.62) / 0.38);
  c = mix(c, h, step(0.62, c));
  return pow(c, vec3(1.0 / 2.2));
}
void main() {
  vec2 u = uv;
  if (uFx == 5) {
    vec2 q = u;
    q.x = q.x > 0.5 ? 1.0 - q.x : q.x;
    q.x *= 1.0;
    u = mix(u, q + vec2(0.18, 0.0), step(0.5, uFxAmt) * 1.0);
  }
  vec2 g = uRes / uPx;
  vec2 cell = floor(u * g);
  vec2 cu = (cell + 0.5) / g;
  vec3 a = texture(uC, u).rgb,
    b = texture(uC, cu).rgb;
  vec3 c = tone(mix(a, b, uPxAmt));
  float d = (bayer(cell) - 0.5) * uDither;
  if (uFx == 3) {
    float s = lum(c);
    vec2 r = rot(0.5) * (u * uRes / uPx / 3.0);
    float k = length(fract(r) - 0.5);
    vec3 ink = mix(c * 0.18, min(c * 1.5 + 0.06, 1.0), smoothstep(k - 0.08, k + 0.08, sqrt(s) * 0.68));
    c = mix(c, ink, uFxAmt);
  }
  if (uFx == 4) {
    float s = lum(c) * 9.0 + uT * 0.25;
    float w = fwidth(s);
    float l = 1.0 - smoothstep(0.0, 1.6, abs(fract(s) - 0.5) / max(w, 0.001));
    vec3 k = c * 0.3 + l * (0.4 + c) * vec3(0.7, 1.1, 1.05);
    c = mix(c, k, uFxAmt);
  }
  if (uPal > 0.0) {
    vec3 q = c + d * 0.16;
    float m = 9.0;
    vec3 r = c;
    for (int i = 0; i < 40; i++) {
      vec3 k = q - uPalC[i];
      float e = dot(k * k, vec3(0.8, 1.3, 0.7)) + pow(lum(q) - lum(uPalC[i]), 2.0) * 1.2;
      if (e < m) {
        m = e;
        r = uPalC[i];
      }
    }
    c = mix(c, r, uPal);
  }
  if (uQuant > 0.0) {
    float n = exp2(uBits) - 1.0;
    vec3 q = floor(c * n + 0.5 + d) / n;
    c = mix(c, q, uQuant);
  }
  o = vec4(clamp(c, 0.0, 1.0), 1);
}
