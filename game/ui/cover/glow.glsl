// What burns, spread out: taken from the picture the first time (uFirst 1), then along one line at a time.
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform vec2 uStep;
uniform float uFirst;
void main() {
  vec3 c = vec3(0);
  float n = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 14.0);
    vec4 a = texture(uA, uv + uStep * float(i));
    c += w * (uFirst > 0.5 ? a.rgb * clamp(a.a + 0.06 * max(0.0, max(a.r, a.g) - 0.9), 0.0, 1.0) : a.rgb);
    n += w;
  }
  o = vec4(c / n, 1);
}
