layout(location = 0) in vec4 i0;
layout(location = 1) in vec4 i1;
layout(location = 2) in vec4 i2;
uniform vec4 uView;
out vec2 P;
flat out vec4 A, B, C;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0,
    ba = i1.xy - i0.xy;
  float L = length(ba);
  vec2 d = L > 0.01 ? ba / L : vec2(1, 0);
  float R = max(i0.w, i1.w) * 1.3 + 1.0;
  P = (i0.xy + i1.xy) * 0.5 + d * (L * 0.5 + R) * q.x + vec2(-d.y, d.x) * R * q.y;
  A = i0;
  B = i1;
  C = i2;
  gl_Position = vec4((P - uView.xy) / uView.zw, 0, 1);
}
