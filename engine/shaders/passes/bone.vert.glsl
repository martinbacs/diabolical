// A piece of the hall in the air (game/bosses/Tearing.ts). a: where, turned how far, half its size now. b: where it came from, half its size there, how near it is. c: how far it is turned over, how far on its way, its number.
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec4 c;
uniform vec4 uView;
out vec2 L;
flat out vec4 vB, vC;
flat out float vA, vS;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  // Every second one is a long splinter.
  float slim = mod(c.z, 2.0) < 1.0 ? 0.42 : 1.0;
  L = q;
  vS = slim;
  vA = a.z;
  vB = b;
  vC = c;
  float s = sin(a.z),
    k = cos(a.z);
  vec2 p = mat2(k, s, -s, k) * (q * vec2(1.0, slim * max(0.25, abs(c.x))) * a.w * (slim < 1.0 ? 1.45 : 1.0)) + a.xy;
  gl_Position = vec4((p - uView.xy) / uView.zw, 0, 1);
}
