// What the field does to light: which way it bends it, and where it gathers it into threads, as the sea does on its bed.
in vec2 uv;
out vec4 o;
uniform sampler2D uStill;
uniform vec2 uSize;
uniform float uCell;
float mass(ivec2 c) {
  vec4 m = texelFetch(uStill, clamp(c, ivec2(0), textureSize(uStill, 0) - 1), 0);
  return m.x + 15.0 * m.y;
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  const int e = 2;
  float m = mass(c),
    l = mass(c - ivec2(e, 0)),
    r = mass(c + ivec2(e, 0)),
    d = mass(c - ivec2(0, e)),
    u = mass(c + ivec2(0, e)),
    s = float(e) * uCell * uSize.x / float(textureSize(uStill, 0).x);
  vec2 g = vec2(r - l, u - d) / (2.0 * s);
  vec3 h =
    vec3(
      l + r - 2.0 * m,
      d + u - 2.0 * m,
      0.25 * (mass(c + ivec2(e, e)) + mass(c - ivec2(e, e)) - mass(c + ivec2(e, -e)) - mass(c + ivec2(-e, e)))
    ) /
    (s * s);
  // Light falls through it onto what is below. Where neighbouring rays meet, the ground under them has no width.
  const float k = 6.5;
  float j = (1.0 + k * h.x) * (1.0 + k * h.y) - k * k * h.z * h.z;
  o = vec4(g, j, length(h));
}
