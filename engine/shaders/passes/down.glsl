in vec2 uv;
out vec4 o;
uniform sampler2D uC, uP;
uniform vec2 uPx;
uniform float uFirst, uKnee, uMost; /* uMost: nothing glows more than this, however bright it burns */
vec3 s(vec2 d) {
  vec3 c = texture(uC, uv + d * uPx).rgb;
  if (uFirst > 0.5) {
    vec4 p = texture(uP, uv + d * uPx);
    c = c * (1.0 - p.a) + p.rgb;
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(uKnee, uKnee + 0.8, l);
    c = min(c, uMost);
  }
  return c;
}
void main() {
  o = vec4((s(vec2(-1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1))) * 0.125 + s(vec2(0)) * 0.5, 1);
}
