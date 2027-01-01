#include "./field.glsl"
// Two worlds pass through each other. Grey: what he has walked on, torn loose and flung up past him. Red: hers, coming up from far below, still without any order; each point has a strand of its own, and when its time has come it snaps onto it.
uniform vec3 uFall;
/* how far it has come, how much of it is seen, how hard it has just locked */
uniform float uHang; /* 0..1: time stands still, and the eye goes in among them */
out vec2 vS;
out vec3 vC;
vec3 grey(vec2 p, vec2 hub, float k, vec4 h) {
  vec2 z = p - hub;
  float a = k * k * (1.1 + 1.4 * h.x),
    c = cos(a),
    s = sin(a);
  z = mat2(c, s, -s, c) * z * (1.0 + 0.55 * k * h.y);
  return vec3(hub.x + z.x, k * k * (230.0 + 240.0 * h.z) + 14.0 * sin(k * 9.0 + h.w * 6.0) * k, hub.y + z.y);
}
vec3 red(vec2 p, vec2 hub, float k, vec4 h) {
  float far = 1.0 - k;
  far *= far;
  vec2 z = p - hub;
  float a = -far * (1.5 + 1.5 * h.x),
    c = cos(a),
    s = sin(a);
  z = mat2(c, s, -s, c) * z * (1.0 + far * (h.y * 1.6 - 0.35));
  return vec3(hub.x + z.x, -far * (300.0 + 420.0 * h.z) + 26.0 * sin(k * 3.14159) * k * k * h.w + 1.5, hub.y + z.y);
}
void main() {
  float id = float(gl_InstanceID);
  vec4 h = vec4(h11(id * 0.731 + 1.0), h11(id * 1.317 + 7.0), h11(id * 2.113 + 3.0), h11(id * 0.377 + 11.0));
  bool old = gl_InstanceID % 4 == 0;
  float R = 540.0 * sqrt(h11(id * 0.913 + 19.0)),
    w = h11(id * 1.731 + 23.0) * 6.2831853;
  vec2 hub = uWeb.xy,
    p = uHero.xy + vec2(cos(w), sin(w) * 0.82) * R,
    to = vec2(0.0),
    way;
  float d = length(p - hub),
    k,
    k0,
    way0 = 0.045 * (1.0 - 0.94 * uHang);
  vec3 a, b;
  float off = 0.0;
  if (old) {
    float t = uFall.x * 1.9 - d / 620.0 - 0.32 * h.w;
    k = clamp(t, 0.0, 1.0);
    k0 = clamp(t - way0, 0.0, 1.0);
    a = grey(p, hub, k, h);
    b = grey(p, hub, k0, h);
  } else {
    off = strand(p - hub, 1.0, to, way);
    p += to;
    float t = uFall.x * 1.55 - 0.1 - 0.4 * h.w - d / 2600.0;
    k = clamp(t, 0.0, 1.0);
    k0 = clamp(t - way0, 0.0, 1.0);
    a = red(p, hub, k, h);
    b = red(p, hub, k0, h);
  }
  vec4 P = uPV * vec4(a, 1.0),
    Q = uPV * vec4(b, 1.0);
  vec2 v = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0,
    g = (P.xy / max(P.w, 1.0) - Q.xy / max(Q.w, 1.0)) * uRes * 0.5;
  float L = min(length(g), 46.0);
  g = L > 0.01 ? normalize(g) : vec2(1.0, 0.0);
  vec4 X = uPV * vec4(a.x + mix(0.95, 1.7, h.z * h.z), a.yz, 1.0);
  float px = clamp(length((X.xy / X.w - P.xy / P.w) * uRes) * 0.5, 1.1, mix(6.0, 15.0, uHang));
  vec2 o = g * (v.x * (px + L * 0.5) - L * 0.5) + vec2(-g.y, g.x) * v.y * px;
  gl_Position = P;
  gl_Position.xy += o / uRes * 2.0 * P.w;
  float near =
      smoothstep(mix(30.0, 6.0, uHang), mix(130.0, 46.0, uHang), P.w) /
      (1.0 + uHang * 0.1 * max(0.0, px - 4.0)) *
      smoothstep(540.0, 400.0, R),
    l = near * uFall.y / (1.0 + L * 0.045);
  if (old) l *= 0.75 * smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.62, 1.0, k));
  else l *= smoothstep(0.02, 0.35, k) * mix(0.55, 1.1, k) * (off > 60.0 ? 0.0 : 1.0) * (1.0 + 1.3 * uFall.z);
  if (P.w < 20.0 || l < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  float turn = smoothstep(0.15, 0.7, k + 0.3 * h.x);
  vC =
    (old
      ? mix(vec3(0.62, 0.66, 0.78), vec3(0.85, 0.16, 0.13), turn * 0.8)
      : mix(vec3(0.5, 0.016, 0.022), vec3(0.95, 0.075, 0.055), k) * (0.55 + 0.6 * h.x) +
      vec3(0.8, 0.42, 0.3) * (step(0.93, h.y) * 0.6 * k + uFall.z * 0.35)) *
    l *
    (1.0 - 0.3 * smoothstep(0.0, 40.0, -a.y)) *
    uCalm;
  vS = v;
}
