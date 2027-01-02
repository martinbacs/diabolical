// How the name burns into being, shared by the flames and the picture. Places are in points of the title's picture, from its upper left.
// uBurn: when the fire gets to each point of the letters, 0..1 (tools/cover/cut.py lets it eat outwards from the cracks).
uniform sampler2D uBurn, uTitle;
// Smooth noise without a grid to be seen in it, -1..1.
vec2 turn(vec2 p) {
  p = fract(p * vec2(0.1031, 0.103) + vec2(0.37, 0.71));
  p += dot(p, p.yx + 33.33);
  float a = 6.2832 * fract((p.x + p.y) * p.x * 43.0);
  return vec2(cos(a), sin(a));
}
float silk(vec2 p) {
  vec2 i = floor(p + (p.x + p.y) * 0.3660254),
    a = p - i + (i.x + i.y) * 0.2113249,
    s = a.x > a.y ? vec2(1, 0) : vec2(0, 1),
    b = a - s + 0.2113249,
    c = a - 0.5773503;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  h *= h;
  return dot(h * h, vec3(dot(a, turn(i)), dot(b, turn(i + s)), dot(c, turn(i + 1.0)))) * 99.0;
}
const vec2 NAME = vec2(1380, 391);
// Seconds since the fire got here, under 0 before it.
float burnt(vec2 tp, float w) {
  float a = textureLod(uBurn, tp / NAME, 0.0).r;
  return w - 1.85 - a * 1.75 - 0.05 * silk(tp * 0.03) - 0.028 * silk(tp * 0.085 + 9.0) - 0.012 * silk(tp * 0.21);
}
float letters(vec2 tp) {
  vec2 q = tp / NAME;
  return any(greaterThan(abs(q - 0.5), vec2(0.5)))
    ? 0.0
    : textureLod(uTitle, q, 0.0).a;
}
// Where the flames live: the name, and the air above it.
const vec2 AIR = vec2(-60, -260),
  ROOM = vec2(1500, 711);
