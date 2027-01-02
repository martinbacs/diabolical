// The lit picture over the cloth: he covers it, his light and his fire are added to it.
in vec2 uv;
out vec4 o;
uniform sampler2D uLit, uH0;
uniform float uMuch; /* under 1: only he, and what stands before him shows through */
void main() {
  vec3 c = texture(uLit, uv).rgb;
  float him = step(0.5, texture(uH0, uv).a);
  o = uMuch < 1.0 ? vec4(c, 1.0) * him * uMuch : vec4(him > 0.5 ? c : max(vec3(0), c - 0.05) * 1.1, him);
}
