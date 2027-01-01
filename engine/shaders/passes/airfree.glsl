// Pressure pushes the air aside, so it has to go round things and curl.
in vec2 uv;
out vec4 o;
uniform sampler2D uV, uP;
void main() {
  vec2 c = 1.0 / vec2(textureSize(uV, 0)),
    v = textureLod(uV, uv, 0.0).xy;
  v = mix(
    v,
    (textureLod(uV, uv + c * 0.5, 0.0).xy +
      textureLod(uV, uv - c * 0.5, 0.0).xy +
      textureLod(uV, uv + c * vec2(0.5, -0.5), 0.0).xy +
      textureLod(uV, uv + c * vec2(-0.5, 0.5), 0.0).xy) *
      0.25,
    0.16
  ); // takes away the chequers a grid makes by itself
  o = vec4(
    v -
      0.5 *
        vec2(
          textureLod(uP, uv + vec2(c.x, 0.0), 0.0).x - textureLod(uP, uv - vec2(c.x, 0.0), 0.0).x,
          textureLod(uP, uv + vec2(0.0, c.y), 0.0).x - textureLod(uP, uv - vec2(0.0, c.y), 0.0).x
        ),
    0.0,
    1.0
  );
}
