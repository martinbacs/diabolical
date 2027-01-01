#include "./field.glsl"
// What a hole has caught: the lattice itself, wound up into a spiral. Every row of it runs inwards and takes the place of the next one, so it never ends and nothing ever pops. Over the lip the points go out.
out vec2 vS;
out vec3 vC;
const int ROWS = 12,
  ARMS = 22;
vec3 at(vec4 h, float arm, float u) {
  float q = u / float(ROWS),
    R = h.z * 1.08,
    S = log(R / (h.w * 0.5)),
    x = S * (q * 0.8 + q * q * 0.2),
    r = R * exp(-x),
    w = arm * 6.2831853 / float(ARMS) + x * 2.1 + q * q * 1.3 + uT * 0.13;
  return vec3(h.xy + vec2(cos(w), sin(w)) * r, r);
}
float deep(vec2 p) {
  return textureLod(uStill, clamp((p / uAt.z - uAt.xy) / uSize, 0.004, 0.996), 0.0).x;
}
void main() {
  int id = gl_InstanceID % (ROWS * ARMS);
  vec4 h = uHole[gl_InstanceID / (ROWS * ARMS)];
  float arm = float(id % ARMS),
    u = float(id / ARMS) + fract(uT * 0.62),
    q = u / float(ROWS);
  vec3 p = at(h, arm, u),
    n = at(h, arm, u + 0.02);
  vec4 A = uPV * vec4(p.x, deep(p.xy) + 1.0, p.y, 1.0),
    B = uPV * vec4(n.x, deep(n.xy) + 1.0, n.y, 1.0);
  vec2 s = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0,
    d = (B.xy / B.w - A.xy / A.w) * uRes;
  float L = length(d);
  d /= L + 1e-4;
  // The nearer the lip, the smaller and the more drawn out.
  float near = 1.0 - smoothstep(h.w * 0.9, h.z * 0.95, p.z),
    size = mix(1.85, 1.3, near);
  vec4 x = uPV * vec4(p.x + size, 0.0, p.y, 1.0),
    x0 = uPV * vec4(p.x, 0.0, p.y, 1.0);
  float px = max((x.x / x.w - x0.x / x0.w) * uRes.x, 2.6);
  vec2 off = d * s.x * px * (1.0 + 1.5 * near * near) + vec2(-d.y, d.x) * s.y * px;
  gl_Position = A;
  gl_Position.xy += off / uRes * A.w;
  if (h.z <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vec2 k = (p.xy / uAt.z - uAt.xy) / uSize,
    e = min(k, 1.0 - k);
  // Two soft arms of light turn in it, so that the eye sees it wind.
  float glow = 0.5 + 0.5 * cos((arm / float(ARMS) * 2.0 + q * 0.9) * 6.2831853 - uT * 0.8);
  vec2 d1;
  float up = smoothstep(-0.35, 0.95, swell(p.xy, d1)),
    l =
      (mix(0.013 + 0.055 * up * up, 0.03, near) + 0.036 * near + 0.062 * glow * glow * near) *
      smoothstep(0.0, 0.09, q) *
      smoothstep(h.w * 0.62, h.w * 1.02, p.z) *
      smoothstep(0.0, 0.1, min(e.x, e.y));
  vS = s;
  vC = tone(l, near * 0.35, uWeb.z > 0.0 ? smoothstep(0.15, 1.3, since(p.xy)) : 0.0) * dim(p.xy) * uCalm;
}
