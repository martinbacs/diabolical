#include "../../engine/shaders/common/noise.glsl"
// The spider's surface without any light in it: normal and depth, colour and gloss, fire and hollows.
in vec3 vO, vN, vW;
in float vA, vD;
flat in int vM;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
uniform vec3 uRight, uUp, uBack;
void main() {
  vec3 n = normalize(vN);
  float m = float(vM),
    ao = vA,
    g = vn3(vO * 0.35) * 0.6 + vn3(vO * 0.9) * 0.4,
    em = 0.0,
    gl = 0.8;
  vec3 c;
  if (m == 1.0) {
    c = mix(vec3(0.012, 0.01, 0.014), vec3(0.075, 0.06, 0.08), smoothstep(0.3, 0.75, g));
    float w = abs(vn3(vO * 0.085 + 0.6 * vn3(vO * 0.03)) - 0.5);
    em = (1.0 - smoothstep(0.012, 0.045, w)) * smoothstep(0.4, 0.62, vn3(vO * 0.045 + 3.0)) * 0.8;
    c *= 1.0 - 0.7 * em;
  } else if (m == 2.0) {
    c = mix(vec3(0.16, 0.09, 0.08), vec3(0.62, 0.53, 0.47), smoothstep(0.25, 0.9, g * 0.5 + ao * 0.5));
    gl = 0.6;
  } else if (m == 5.0) {
    c = vec3(0.03, 0.026, 0.03) + 0.05 * g;
  } else if (m == 4.0) {
    c = vec3(0.1, 0.01, 0.01);
    em = 0.5 + 0.5 * smoothstep(0.4, 0.75, vn3(vO * 0.09));
  } else {
    c = vec3(0.1, 0.01, 0.01);
    em = 1.0;
  }
  vec3 e = vec3(dot(n, uRight), dot(n, uUp), max(0.03, dot(n, uBack)));
  e = normalize(e + 0.35 * (vec3(vn3(vO * 0.5), vn3(vO * 0.5 + 9.0), 0.5) - 0.5) * step(m, 2.5));
  o0 = vec4(e.xy, -vD, 1);
  o1 = vec4(sqrt(c), gl);
  o2 = vec4(em, ao, m / 8.0, 0);
}
