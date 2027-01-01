in vec2 uv;
out vec4 o;
uniform sampler2D uP;
uniform vec2 uDir;
uniform float uCut;
void main() {
  vec3 c = vec3(0);
  float w = 0.0;
  for (int i = -6; i <= 6; i++) {
    float k = exp(-float(i * i) * 0.07);
    c += max(texture(uP, uv + uDir * float(i)).rgb - uCut, 0.0) * k;
    w += k;
  }
  o = vec4(c / w, 1);
}
