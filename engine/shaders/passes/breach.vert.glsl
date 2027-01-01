// The far wall, taken apart stone by stone from a hole outwards (engine/renderer/shards.ts). Until its turn comes a stone lies exactly where it was painted, without a seam; then it comes loose, and the air outside takes it along.
// aP: a corner, from the middle of its stone, z 0 at the front and -1 at the back; how far from its edge. aC: that middle, a seed, its size. aN: which way the face looks, and 0 front, 1 side, 2 back.
layout(location = 0) in vec4 aP;
layout(location = 1) in vec4 aC;
layout(location = 2) in vec4 aN;
// uWhen: how far from the hole stones come loose at which second. uT: now. uIn: how far the viewer has gone in.
uniform vec2 uWhen[10];
uniform float uT, uIn;
uniform vec2 uHole, uHalf;
out vec2 vAt;
out vec3 vN, vP;
out vec4 vI;
float h(float n) {
  return fract(sin(n * 91.7 + 3.1) * 4375.5);
}
vec3 turn(vec3 v, vec3 a, float g) {
  float c = cos(g);
  return v * c + cross(a, v) * sin(g) + a * dot(a, v) * (1.0 - c);
}
void main() {
  float s = aC.z,
    d = length(aC.xy * vec2(0.85, 1.0)) * (0.84 + 0.32 * h(s)),
    at = uWhen[9].y;
  for (int i = 8; i >= 0; i--)
    if (d < uWhen[i + 1].x)
      at = mix(uWhen[i].y, uWhen[i + 1].y, clamp((d - uWhen[i].x) / (uWhen[i + 1].x - uWhen[i].x), 0.0, 1.0));
  vec2 dir = normalize(aC.xy + 1e-3);
  float u = max(0.0, uT - at),
    /* it strains for a moment first */
    give = smoothstep(-0.14, 0.05, uT - at);
  vec3 a = normalize(vec3(-dir.y, dir.x, 1.2 * (h(s + 0.7) - 0.5)) + 1e-4),
    l = vec3(aP.xy * (1.0 - 0.015 * give), aP.z * (10.0 + 12.0 * h(s + 0.5)));
  float g = give * give * 0.07 * (h(s + 0.9) + 0.3) + (1.0 - exp(-u * 1.6)) * u * (0.9 + 1.9 * h(s + 0.2)),
    /* slow to start, then the wind has it */
    far = 26.0 * u + 330.0 * u * u * (0.75 + 0.5 * h(s + 0.8)),
    swirl = 0.34 * u * u / (0.6 + u);
  l = turn(l, a, g);
  vec2 c = aC.xy * (1.0 + 1.5 * u * u / (0.35 + u)) + dir * 26.0 * u * u / (0.3 + u);
  c = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * c;
  vec3 p = vec3(c + uHole, -far - 2.5 * give) + l * smoothstep(1.9, 0.8, u);
  float w = 420.0 - p.z - uIn;
  gl_Position = vec4((p.xy - vec2(0, 108)) * 420.0 / uHalf, w * 1.02 - 24.0, w);
  vAt = aC.xy + uHole + aP.xy;
  vN = turn(aN.xyz, a, g);
  vP = p;
  vI = vec4(aP.w, aN.w, give, u);
}
