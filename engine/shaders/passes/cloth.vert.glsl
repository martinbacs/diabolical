// The field: a clear skin over what is below. Only its height is needed here.
uniform sampler2D uStill;
uniform mat4 uPV;
uniform vec4 uAt;
uniform vec2 uSize;
out vec2 vP;
out vec2 vQ;
void main() {
  int w = int(uSize.x);
  vec2 c = vec2(gl_VertexID % w, gl_VertexID / w) + 0.5;
  vQ = c / uSize;
  vP = (c + uAt.xy) * uAt.z;
  gl_Position = uPV * vec4(vP.x, textureLod(uStill, vQ, 0.0).x, vP.y, 1.0);
}
