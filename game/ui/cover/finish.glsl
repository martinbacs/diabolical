// The picture on the glass: its glow, and the faintest lines of an old arcade tube.
in vec2 uv;
out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uOut;
void main() {
  vec3 c = texture(uA, uv).rgb + texture(uB, uv).rgb * 0.5;
  float n = max(2.0, floor(uOut.y / 270.0 + 0.5));
  c *= 1.0 - 0.09 * step(n * 0.5, mod(gl_FragCoord.y, n));
  // never harder than paint
  c = mix(c, 1.0 - exp(-c * 1.35), smoothstep(0.7, 1.4, c));
  o = vec4(c, 1);
}
