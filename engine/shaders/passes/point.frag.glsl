in vec2 vS;
in vec3 vC;
out vec4 o;
void main() {
  float d = dot(vS, vS),
    k = max(0.0, 1.0 - d);
  o = vec4(vC * (k * k * 0.55 + exp(-d * 9.0) * 0.75 * k), 0.0);
}
