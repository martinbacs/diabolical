#include "../../../../engine/shaders/common/noise.glsl"
// uSoft: how much the picture looks like it came out of a small, overconfident video model.
in vec2 uv;
out vec4 o;
uniform sampler2D uP, uB;
uniform vec2 uLow;
uniform float uT, uSoft;
void main() {
  vec2 q = uv - 0.5;
  vec3 c = texture(uP, uv).rgb;
  if (uSoft > 0.0) {
    vec3 b = vec3(0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      b += texture(uP, uv + vec2(cos(a), sin(a)) * 2.2 / uLow).rgb;
    }
    b /= 8.0;
    c = max(c + (c - b) * 0.9, 0.0);
    c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))), -0.12);
  }
  c += texture(uB, uv).rgb * 0.55;
  c = 1.0 - exp(-c * 1.6);
  c = pow(c, vec3(1.0 / 2.2));
  c *= 1.0 - dot(q, q) * 0.8;
  c += (h21(gl_FragCoord.xy + fract(uT) * 311.0) - 0.5) * 0.022;
  o = vec4(c, 1);
}
