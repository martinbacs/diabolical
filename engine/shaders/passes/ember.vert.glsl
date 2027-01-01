// A: x, y, size, angle. B: heat, kind, seed.
layout(location = 0) in vec4 A;
layout(location = 1) in vec4 B;
uniform vec4 uView;
out vec2 P;
flat out vec4 a, b;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  P = q * A.z * 4.5;
  a = A;
  b = B;
  gl_Position = vec4((A.xy + P - uView.xy) / uView.zw, 0, 1);
}
