// The sun's light from daycast.glsl, laid on the finished picture.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW1, uW2, uH0, uLit, uFar;
uniform vec3 uColor;
uniform float uDim;
uniform vec2 uGrid;
void main() {
  vec4 C = texture(uC, uv),
    w1 = texture(uW1, uv),
    w2 = texture(uW2, uv),
    h = texture(uH0, uv);
  vec2 c = (floor(uv * uGrid) + 0.5) / uGrid,
    e = 1.0 / vec2(textureSize(uFar, 0));
  float he = step(0.5, h.a),
    here = step(0.5, texture(uW0, uv).a) * (1.0 - he);
  vec4 l = texture(uLit, c);
  float air = 0.0;
  for (int i = 0; i < 16; i++) air += texture(uFar, uv + (vec2(i % 4, i / 4) - 1.5) * e).x / 16.0;
  /* The sun stands behind him: he is dark against it, and only his own cold light stays. */
  vec3 r = C.rgb * (1.0 - uDim * here) * mix(vec3(1), vec3(0.14, 0.42, 0.52), he * l.z);
  vec3 al = w1.rgb * w1.rgb;
  r += here * uColor * (al * l.x * 1.7 + l.y * w1.a * w1.a * 0.95) * (0.15 + 0.85 * w2.y);
  r += here * uColor * vec3(1.0, 0.42, 0.3) * (al * 1.6 + 0.01 * w1.a) * l.w * w2.y * w2.y;
  /* On him only an edge: it stands behind him. */
  float edge = pow(clamp(length(h.xy), 0.0, 1.0), 4.0);
  r += he * uColor * l.z * edge * 0.16;
  r += uColor * vec3(1.0, 0.62, 0.46) * air * mix(1.0, 0.25, he);
  o = vec4(r, C.a);
}
