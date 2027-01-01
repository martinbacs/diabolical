in vec4 vC;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float k = exp(-dot(q, q) * 3.0) - 0.04;
  if (k < 0.0) discard;
  o = vec4(vC.rgb * k, k * 0.12);
}
