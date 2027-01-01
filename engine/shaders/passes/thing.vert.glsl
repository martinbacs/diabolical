// One thing of the level he was picked for. a: middle and half size on the stage. b: kind, seed, state, depth. c: angle, glow, two more that each kind uses in its own way.
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec4 c;
uniform vec4 uView;
out vec2 Q;
flat out vec4 A, B, C;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  Q = q * (a.zw + 4.0);
  float s = sin(c.x),
    k = cos(c.x);
  vec2 p = a.xy + mat2(k, s, -s, k) * Q;
  A = a;
  B = b;
  C = c;
  gl_Position = vec4((p - uView.xy) / uView.zw, 0, 1);
}
