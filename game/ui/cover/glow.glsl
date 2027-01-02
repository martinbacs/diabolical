// The bright parts of the picture, spread out: one direction at a time.
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform vec2 uStep;
uniform float uFirst;
void main() {
  vec3 s = vec3(0);
  for (int i = -4; i <= 4; i++) {
    vec3 c = texture(uA, uv + uStep * float(i)).rgb;
    if (uFirst > 0.5) c *= smoothstep(0.55, 1.1, max(c.r, max(c.g, c.b)));
    s += c * exp(-float(i * i) * 0.13);
  }
  o = vec4(s / 4.85, 1);
}
