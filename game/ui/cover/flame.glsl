// The flames on the name: heat that rises from the burning edge, curls in the air and cools. One small step at a time.
in vec2 uv;
out vec4 o;
uniform sampler2D uHeat;
uniform float uW, uT, uDt;
#include "burn.glsl"
// A stream that only swirls: it never piles the heat up.
float stream(vec2 p) {
  return silk(p * 0.0085 + vec2(0.0, uT * 1.1)) * 15.0 +
  silk(p * 0.021 + vec2(4.0, uT * 2.3)) * 5.5 +
  silk(p * 0.05 + vec2(8.0, uT * 4.0)) * 2.2;
}
void main() {
  vec2 p = AIR + vec2(uv.x, 1.0 - uv.y) * ROOM;
  float h = textureLod(uHeat, uv, 0.0).r,
    e = 2.0,
    s = stream(p);
  vec2 v = vec2(stream(p + vec2(0, e)) - s, s - stream(p + vec2(e, 0))) / e * 230.0;
  v.y -= 170.0 + 270.0 * h;
  vec2 from = (p - v * uDt - AIR) / ROOM;
  float t = textureLod(uHeat, vec2(from.x, 1.0 - from.y), 0.0).r;
  // thin parts cool first, so that every tongue ends in a point
  t = max(0.0, t - uDt * (0.6 + 0.7 * silk(p * 0.03 + vec2(0, uT * 2.0)) + 0.9 * (1.0 - t)));
  float iron = letters(p),
    age = burnt(p, uW);
  // fed in streaks, not evenly, so that it parts into tongues
  float streak = 0.5 + 0.5 * silk(vec2(p.x * 0.045, p.y * 0.018 + uT * 2.2)),
    front = exp(-pow((age - 0.05) / 0.05, 2.0)) * (0.35 + 0.75 * streak),
    rest = step(0.0, age) * exp(-age * 2.6) * smoothstep(0.45, 0.95, streak);
  t = max(t, iron * max(front, rest * 0.75));
  o = vec4(t, 0, 0, 1);
}
