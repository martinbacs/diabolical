in vec2 uv;
out vec4 o;
uniform sampler2D uC, uP;
uniform vec2 uPx;
uniform float uR;
vec3 s(vec2 d) {
  return texture(uC, uv + d * uPx * uR).rgb;
}
void main() {
  vec3 c =
    s(vec2(0)) * 4.0 +
    (s(vec2(1, 0)) + s(vec2(-1, 0)) + s(vec2(0, 1)) + s(vec2(0, -1))) * 2.0 +
    s(vec2(1)) +
    s(vec2(-1)) +
    s(vec2(1, -1)) +
    s(vec2(-1, 1));
  o = vec4(c / 16.0 + texture(uP, uv).rgb, 1);
}
