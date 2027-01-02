// The lit picture over the cloth: he covers it, his light and his fire are added to it.
in vec2 uv;
out vec4 o;
uniform sampler2D uLit, uH0;
uniform float uMuch; /* under 1: only he, lifted off a floor full of light, and he shows through what stands before him */
void main() {
  vec3 c = texture(uLit, uv).rgb;
  float him = step(0.5, texture(uH0, uv).a);
  if (uMuch < 1.0) {
    // A cold seam of light round him, as his lamps would throw it.
    vec2 q = 1.0 / vec2(textureSize(uH0, 0));
    float near = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982;
      near +=
        step(0.5, texture(uH0, uv + vec2(cos(a), sin(a)) * q * 1.6).a) +
        0.4 * step(0.5, texture(uH0, uv + vec2(cos(a), sin(a)) * q * 4.0).a);
    }
    near = (1.0 - him) * min(1.0, near * 0.22);
    o = vec4(c * 2.0 + vec3(0.02, 0.05, 0.065), 1.0) * him * uMuch + vec4(0.05, 0.62, 0.8, 0.8) * near * 0.75;
  } else o = vec4(him > 0.5 ? c : max(vec3(0), c - 0.05) * 1.1, him);
}
