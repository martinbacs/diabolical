#include "../common/noise.glsl"
// What is behind the wall where it is gone, and the light that falls in past the stones. Before he is out it is painted here, the very sky of act 2; afterwards it turns into the real picture (uC), and who stands there comes out of the haze.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uStones, uH0, uPic;
uniform vec4 uView;
uniform vec2 uHole, uHalf;
uniform vec3 uGlow, uHazeIn, uHazeOut, uVeinB;
uniform float uT, uKept, uRays;
#include "abyss.glsl"
void main() {
  vec4 s = texture(uStones, uv);
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    to = (uHole - vec2(0, 108)) / uHalf * 0.5 + 0.5;
  vec3 c = s.rgb;
  float solid = min(s.a / 0.9, 1.0),
    wall = smoothstep(0.9, 1.0, s.a);
  if (solid < 1.0) c += (1.0 - solid) * (uKept < 1.0 ? mix(abyss(p), texture(uC, uv).rgb, uKept) : texture(uC, uv).rgb);
  /* Shafts: walk towards the hole, and count how much of the way is open. */
  float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))),
    sum = 0.0;
  for (int i = 0; i < 32; i++) {
    float k = (float(i) + j) / 32.0;
    sum += (1.0 - min(textureLod(uStones, mix(uv, to, k), 0.0).a / 0.9, 1.0)) * (1.0 - 0.55 * k);
  }
  float r = length((uv - to) * uHalf) * 2.0;
  sum /= 32.0;
  c += uGlow * uRays * sum * (0.35 + 1.3 * sum) * exp(-r * 0.009) * wall;
  /* He flies in front of all of it. */
  vec4 h = texture(uH0, uv);
  if (h.a > 0.5) c = (uKept > 0.0 ? texture(uC, uv) : texture(uPic, uv)).rgb;
  o = vec4(c, 1);
}
