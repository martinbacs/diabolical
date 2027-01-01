// The pressure that comes of it, a step nearer each time.
in vec2 uv;
out vec4 o;
uniform sampler2D uP, uSwell;
void main() {
  vec2 c = 1.0 / vec2(textureSize(uP, 0));
  o = vec4(
    (textureLod(uP, uv + vec2(c.x, 0.0), 0.0).x +
      textureLod(uP, uv - vec2(c.x, 0.0), 0.0).x +
      textureLod(uP, uv + vec2(0.0, c.y), 0.0).x +
      textureLod(uP, uv - vec2(0.0, c.y), 0.0).x -
      textureLod(uSwell, uv, 0.0).x) *
      0.25,
    0.0,
    0.0,
    1.0
  );
}
