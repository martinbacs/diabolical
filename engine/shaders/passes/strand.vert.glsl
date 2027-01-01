// One stretch of a wave. A: middle x, y, half its length, how high it swings. B: angle, wavelength, kind (0 a packet, 1 a string between two points), how close it is to being decided.
// C: phase at its start, brightness, how high it swings at the far end of a string, seed.
layout(location = 0) in vec4 A;
layout(location = 1) in vec4 B;
layout(location = 2) in vec4 C;
uniform vec4 uView;
out vec2 P;
flat out vec4 a, b, c;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0,
    l = q * vec2(A.z, max(A.w, C.z) * 1.25 + 3.0);
  float s = sin(B.x),
    k = cos(B.x);
  P = A.xy + vec2(l.x * k - l.y * s, l.x * s + l.y * k);
  a = A;
  b = B;
  c = C;
  gl_Position = vec4((P - uView.xy) / uView.zw, 0, 1);
}
