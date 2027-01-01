// The light of what burns (blazecast.glsl), laid on the surfaces. What can hurt is never lit or darkened by it. uDim: how much of the other light steps back.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW1, uW2, uS0, uS1, uS2, uH0, uLit, uAir;
uniform float uDim, uHim, uBig;
void main() {
  vec4 C = texture(uC, uv);
  float s = texture(uS0, uv).a,
    he = step(0.5, texture(uH0, uv).a),
    be = step(0.5, s) * (1.0 - he),
    keen = be * clamp(s - 1.0, 0.0, 1.0);
  float w = texture(uW0, uv).a,
    big = uBig * (1.0 - he) * (1.0 - be) * step(1.004, w);
  keen = max(keen, big * step(1.5, w));
  vec3 al;
  vec2 E;
  float here = 1.0;
  if (he > 0.5) {
    al = vec3(0.5);
    E = vec2(0.0, 1.0);
  } else if (be > 0.5) {
    al = texture(uS1, uv).rgb;
    E = texture(uS2, uv).xy;
  } else {
    al = texture(uW1, uv).rgb;
    E = texture(uW2, uv).xy;
    here = step(0.5, texture(uW0, uv).a);
  }
  float hot = smoothstep(0.2, 0.5, E.x),
    keep = 1.0 - uDim * (he > 0.5 ? 0.0 : be > 0.5 ? 0.6 : 1.0 - 0.8 * big) * (1.0 - keen) * (1.0 - hot);
  vec3 c =
    C.rgb * keep +
    al *
      al *
      texture(uLit, uv).rgb *
      (0.15 + 0.85 * E.y) *
      here *
      (1.0 - keen) *
      (1.0 - 0.6 * hot) *
      (he > 0.5
        ? uHim
        : be > 0.5
          ? 1.9
          : big > 0.5
            ? 1.5
            : 5.0 + 7.0 * uBig) +
    texture(uAir, uv).rgb *
      (0.036 + 0.06 * uBig) *
      (1.0 - 0.8 * max(he, keen)) *
      (be + big > 0.5
        ? mix(0.45, 0.12, big)
        : 1.0);
  o = vec4(c, C.a);
}
