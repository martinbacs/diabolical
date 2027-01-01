// Puts the 3D scene on the pixel grid: each cell takes its shape from one point, and keeps some finer detail inside.
uniform sampler2D uA, uB, uC;
uniform vec2 uRes;
uniform float uGrid, uInner;
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    c = (floor(uv * g) + 0.5) / g;
  ivec2 s = ivec2(c * uRes),
    k = ivec2(mix(c, uv, uInner) * uRes);
  vec4 a = texelFetch(uA, s, 0);
  o0 = vec4(0, 0, -900, 0);
  o1 = o2 = vec4(0);
  if (a.a < 0.5) return;
  vec4 b = texelFetch(uA, k, 0);
  if (b.a < 0.5 || abs(b.z - a.z) > 9.0) b = a, k = s;
  o0 = b;
  o1 = texelFetch(uB, k, 0);
  o2 = texelFetch(uC, k, 0);
}
