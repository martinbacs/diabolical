// Where the air is being pressed together, or pulled apart.
in vec2 uv;
out vec4 o;
uniform sampler2D uV;
void main() {
  vec2 c = 1.0 / vec2(textureSize(uV, 0));
  o = vec4(
    0.5 *
      (textureLod(uV, uv + vec2(c.x, 0.0), 0.0).x -
        textureLod(uV, uv - vec2(c.x, 0.0), 0.0).x +
        textureLod(uV, uv + vec2(0.0, c.y), 0.0).y -
        textureLod(uV, uv - vec2(0.0, c.y), 0.0).y),
    0.0,
    0.0,
    1.0
  );
}
