#include "../common/noise.glsl"
// A piece of the hall: the same carved bone that hung there, cut out along its own edges, and lit like everything else.
in vec2 L;
flat in vec4 vB, vC;
flat in float vA, vS;
uniform sampler2D uNA, uNB, uNC;
uniform vec4 uNBox;
uniform vec2 uRes;
uniform float uNScale, uGrid;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec2 from(vec2 l) {
  return (vB.xy + l * vec2(1.0, vS) * vB.z * (vS < 1.0 ? 1.45 : 1.0) - vec2(0, 8.0)) / uNScale / uNBox.zw * 0.5 +
  vec2(0.5, 0.0);
}
void main() {
  vec2 cell = (floor(gl_FragCoord.xy / uRes.y * uGrid) + 0.5) * uRes.y / uGrid - gl_FragCoord.xy,
    l = L + dFdx(L) * cell.x + dFdy(L) * cell.y;
  float w = atan(l.y, l.x),
    r = length(l);
  // Splintered, never round.
  if (r > 0.98 || r > 0.58 + 0.44 * vn(vec2(w * 1.6, vC.z * 7.0)) + 0.16 * vn(vec2(w * 5.0, vC.z))) discard;
  vec4 m = textureLod(uNA, from(vec2(0)), 0.0),
    a = textureLod(uNA, from(l), 0.0);
  if (a.a < 0.5) discard;
  a /= a.a;
  if (m.a > 0.5 && a.z < m.z / m.a - 60.0) discard;
  float c = cos(vA),
    s = sin(vA),
    z = vB.w + 6.0 * (1.0 - r);
  vec2 n = mat2(c, s, -s, c) * (a.xy * vec2(1.0, sign(vC.x + 1e-4)) + l * 0.35 * smoothstep(0.5, 0.95, r));
  gl_FragDepth = clamp(0.5 - z / 1200.0, 0.0, 1.0);
  o0 = vec4(n, z, 1);
  o1 = textureLod(uNB, from(l), 0.0);
  o1.rgb = min(o1.rgb * 1.5 + 0.06, 1.0);
  o2 = textureLod(uNC, from(l), 0.0);
  o2.x = 0.0;
  o2.y = max(o2.y, 0.5);
}
