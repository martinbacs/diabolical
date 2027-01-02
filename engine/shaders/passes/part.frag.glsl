#include "../common/noise.glsl"
// Small characters are assembled from tapered limbs on the sprite grid. C: material, seed, rings, glow
in vec2 P;
flat in vec4 A, B, C;
uniform vec2 uRes;
uniform float uGrid;
uniform vec3 uMat[9];
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    d = (floor(gl_FragCoord.xy / uRes * g) + 0.5) / g * uRes - gl_FragCoord.xy,
    p = P + dFdx(P) * d.x + dFdy(P) * d.y;
  vec2 ba = B.xy - A.xy,
    pa = p - A.xy;
  float L = dot(ba, ba),
    h = L > 1e-4 ? clamp(dot(pa, ba) / L, 0.0, 1.0) : 0.0,
    r = mix(A.w, B.w, h);
  if (C.z > 0.0) r *= 1.0 - 0.22 * abs(sin(h * C.z * PI));
  vec2 c = pa - ba * h;
  float q = length(c) / max(r, 0.01);
  if (q > 1.0) discard;
  vec3 n = vec3(c / max(r, 0.01), sqrt(1.0 - q * q));
  float z = mix(A.z, B.z, h) + n.z * r;
  int m = int(C.x);
  gl_FragDepth = clamp(0.5 - z / 1200.0, 0.0, 1.0);
  float f = vn(vec2(h * sqrt(L) * 1.3 + C.y * 31.0, atan(c.y, c.x) * 2.0));
  o0 = vec4(n.xy * 0.95, z, 1);
  o1 = vec4(sqrt(uMat[m] * (0.65 + 0.7 * f)), m == 1 ? 0.35 : 0.8);
  o2 = vec4(C.w, 0.45 + 0.55 * n.z, float(m) / 8.0, C.y);
}
