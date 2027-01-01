#include "../common/noise.glsl"
// How much of the sun gets where, see Day.ts. o0: on the surface, its glint, on him, -. o1: in the air between us and the surface.
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform sampler2D uW0, uW2, uH0, uZ, uSeen;
uniform mat4 uSunPV, uPV;
uniform mat3 uTurn;
uniform vec3 uEye, uSun, uHim;
uniform vec4 uLens, uBall, uView, uBack;
uniform vec2 uAir, uGrid;
uniform float uT, uDisc;
float free1(vec3 p) {
  vec3 q = (uSunPV * vec4(p, 1)).xyz * 0.5 + 0.5;
  if (min(q.x, q.y) < 0.0 || max(q.x, q.y) > 1.0) return 1.0;
  return step(q.z, textureLod(uSeen, q.xy, 0.0).r);
}
float free4(vec3 p) {
  vec3 q = (uSunPV * vec4(p, 1)).xyz * 0.5 + 0.5;
  if (min(q.x, q.y) < 0.0 || max(q.x, q.y) > 1.0) return 1.0;
  float s = 0.0;
  for (int i = 0; i < 9; i++)
    s += step(q.z, textureLod(uSeen, q.xy + (vec2(i % 3, i / 3) - 1.0) * 1.3 / 2048.0, 0.0).r);
  return s / 9.0;
}
/* He is flat, and the sun stands behind him: the light to this point went through his picture, or past it. */
float past(vec3 p) {
  float k = (uHim.z - p.z) / uSun.z;
  if (k < 0.0) return 1.0;
  vec3 q = p + uSun * k;
  if (abs(q.x - uHim.x) > 40.0 || abs(q.y - uHim.y - 25.0) > 40.0) return 1.0;
  vec4 c = uPV * vec4(q, 1);
  return 1.0 - step(0.5, textureLod(uH0, c.xy / c.w * 0.5 + 0.5, 0.0).a);
}
void main() {
  vec2 c = (floor(uv * uGrid) + 0.5) / uGrid;
  vec4 W = textureLod(uW0, c, 0.0);
  float here = step(0.5, W.a),
    d = textureLod(uZ, c, 0.0).r * 2.0 - 1.0,
    w = here > 0.5 ? uLens.w / (d + uLens.z) : 4000.0;
  vec2 s = c * 2.0 - 1.0;
  vec3 ray = uTurn * vec3(s * uLens.xy, -1.0),
    P = uEye + ray * w,
    N = uTurn * vec3(W.xy, sqrt(max(0.02, 1.0 - dot(W.xy, W.xy)))),
    V = normalize(ray);
  o0 = o1 = vec4(0);
  if (here > 0.5) {
    float l = dot(N, uSun),
      f = free4(P + N * 2.5) * past(P + N);
    /* It stands low, so what lies flat would hardly catch any of it. */
    float lam = smoothstep(-0.02, 0.5, l);
    lam = mix(lam, floor(lam * 5.0 + 0.5) / 5.0, 0.5);
    vec3 H = normalize(uSun - V);
    o0.x = lam * f;
    /* The bright ground lights the rest from below. */
    vec3 b = uBack.xyz - P;
    float far = length(b),
      q = max(0.0, dot(N, b / far)) / (1.0 + far * far / 90000.0);
    o0.w = uBack.w * mix(q, floor(q * 7.0 + 0.5) / 7.0, 0.5);
    o0.y = pow(max(0.0, dot(N, H)), 54.0) * f;
  }
  o0.z = 0.5 * (free4(uHim + vec3(0, 38, 2)) + free4(uHim + vec3(0, 12, 2)));
  /* Through the air. */
  vec3 to = uBall.xyz - uEye;
  float mid = dot(to, V),
    L = length(ray),
    end = min(w * L, mid + uBall.w),
    from = max(0.0, mid - uBall.w),
    j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))),
    sum = 0.0,
    len = max(0.0, end - from) / 40.0;
  for (int i = 0; i < 40; i++) {
    vec3 p = uEye + V * (from + (float(i) + j) * len);
    float h = exp(-max(0.0, p.y) / uAir.y) * smoothstep(-160.0, -20.0, p.y),
      r = smoothstep(uBall.w, uBall.w * 0.45, length(p - uBall.xyz));
    if (h * r < 0.01) continue;
    float f = free1(p);
    if (f < 0.5) continue;
    sum += h * r * past(p) * (0.35 + 1.3 * vn3(p * vec3(0.016, 0.026, 0.016) + vec3(-uT * 0.16, -uT * 0.05, uT * 0.1)));
  }
  /* The sun itself stays black. */
  if (here < 0.5) sum *= mix(0.08, 1.0, smoothstep(uDisc * 0.9, uDisc * 1.05, acos(clamp(dot(V, uSun), -1.0, 1.0))));
  float a = dot(V, uSun),
    g = 0.72;
  o1 = vec4(sum * len * uAir.x * 0.0011 * (0.12 + 0.05 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * a, 1.5)));
}
