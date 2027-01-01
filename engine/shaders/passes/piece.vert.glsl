// One baked sculpture, posed as a flat sprite. uPose: x, y, angle, scale (stage units per sculpt unit).
uniform vec4 uView, uBox, uPose;
uniform float uMirror, uCount;
out vec2 L;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  L = uBox.xy + q * uBox.zw;
  vec2 p = L * vec2(uMirror, 1) * uPose.w;
  float c = cos(uPose.z),
    s = sin(uPose.z);
  p = mat2(c, s, -s, c) * p + uPose.xy;
  gl_Position = vec4((p - uView.xy) / uView.zw, 0, 1);
}
