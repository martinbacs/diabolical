// The sky over the giants: a black sun, a storm that turns around it, and a sea of cloud with no ground under it. d: which way we look, in the world.
// Four skies, and each is a shader of its own (STORM, THROAT, RIFT, UNSEEN), made only when its zone needs it: together they took Windows browsers over ten seconds to translate.
uniform mat3 uSkyCam;
uniform vec4 uSkyLens;
uniform vec3 uSun;
/* How far the black sun has opened its eye, and how much it burns. */
uniform vec2 uLook;
vec3 ahead(vec2 p) {
  vec2 s = (p - uView.xy) / uView.zw;
  return normalize(uSkyCam * vec3(s * uSkyLens.xy, -1.0));
}
#if defined(RIFT)
#include "rift.glsl"
vec3 abyss(vec2 p) {
  return rift(p);
}
vec3 gloom(vec2 p) {
  return riftAir(p);
}
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  return riftLight(g0, al, g2, gloss, p);
}
#elif defined(UNSEEN)
#include "unseen.glsl"
vec3 abyss(vec2 p) {
  return unseen(p);
}
vec3 gloom(vec2 p) {
  return unseenAir(p);
}
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  return unseenLight(g0, al, g2, gloss, p);
}
#elif defined(SHAFT)
#include "shaft.glsl"
#elif defined(CHOSEN)
#include "chosen.glsl"
#elif defined(THROAT)
// Inside him there is no sun: only what glows at the bottom, a sick green nothing else in the game has.
const vec3 BILE = vec3(1.05, 0.27, 0.03);
// While he falls (uSkyLens.w under 0) the throat is a tunnel: uSun says where it leads, and what glows there is small, far away and behind everything.
bool falling() {
  return uSkyLens.w < 0.0;
}
float pit(vec2 p) {
  return acos(clamp(falling() ? dot(ahead(p), uSun) : -ahead(p).z, -1.0, 1.0));
}
vec3 below(vec2 p) {
  float a = pit(p),
    t = uT;
  vec3 d = ahead(p);
  float g = atan(d.y, d.x),
    f = fbm(vec2(g * 1.6 + a * 5.0 - t * 0.1, a * 7.0 - t * 0.7)),
    beat = 0.8 + 0.2 * sin(t * 1.9);
  return (BILE * (exp(-a * 15.0) * 5.0 + exp(-a * 5.0) * 0.5 * (0.1 + 1.4 * f)) +
    vec3(1.0, 0.72, 0.34) * exp(-a * 30.0) * 5.0) *
    beat +
  vec3(0.028, 0.003, 0.014) * (0.4 + f);
}
vec3 abyss(vec2 p) {
  if (!falling()) return below(p);
  float a = pit(p);
  return (BILE * (exp(-a * 26.0) * 1.1 + exp(-a * 9.0) * 0.16) + vec3(1.0, 0.6, 0.25) * exp(-a * 60.0) * 0.5) *
  (0.85 + 0.15 * sin(uT * 1.9));
}
// What lies far off sinks into this. In the tunnel that is the dark: ring after ring is a little blacker.
vec3 gloom(vec2 p) {
  return falling()
    ? BILE * (0.006 + 0.05 * exp(-pit(p) * 7.0))
    : below(p) * 0.55;
}
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  // lit from far below, in slow swallows that travel up past him
  vec3 n = vec3(g0.xy, sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy)))),
    l = vec3(0, 0, -1) * uSkyCam;
  if (falling()) l = uSun * uSkyCam;
  vec2 c = uView.xy + l.xy / max(0.1, -l.z) / uSkyLens.xy * uView.zw;
  vec2 to = normalize(c - p + 1e-3);
  float f = max(0.0, dot(n.xy, to)),
    dep = max(0.0, -g0.z),
    wave = pow(0.5 + 0.5 * sin(dep * 0.022 - uT * 2.4), 6.0),
    ed = pow(1.0 - n.z, 1.6),
    near = 0.35 + 0.65 * smoothstep(1.1, 0.15, pit(p));
  vec3 H = normalize(vec3(to, 0.35) + vec3(0, 0, 1));
  float wet = pow(max(0.0, dot(n, H)), mix(14.0, 60.0, gloss));
  vec3 fl = normalize(vec3(-0.3, 0.6, 0.7));
  float pale =
    abs(g2.z * 8.0 - 4.0) < 0.5
      ? 1.0
      : smoothstep(0.55, 0.8, al.g / max(al.r, 0.002)) * smoothstep(0.02, 0.1, al.r);
  vec3 meat = mix(vec3(3.1, 0.14, 0.4), vec3(0.55, 0.46, 0.38), pale),
    skin = al / (al + 0.22) * 0.5;
  return (BILE *
    mix(1.0, 0.3, pale) *
    (skin * f * 0.1 + wet * gloss * gloss * (0.04 + 0.22 * wave) + f * ed * (0.16 + 0.12 * wave)) *
    near +
    meat *
      (skin * (max(0.0, dot(n, fl)) * 1.1 + f * (0.9 + 2.6 * wave)) +
        pow(max(0.0, dot(n, normalize(fl + vec3(0, 0, 1)))), 40.0) * gloss * 0.22) *
      exp(-dep * 0.0035) *
      mix(1.0, 0.1, smoothstep(-6.0, 45.0, g0.z))) *
  g2.y *
  (0.4 + 0.6 * g2.y) *
  (1.0 - step(0.25, g2.x));
}
#else
#include "gaze.glsl"
float sunAngle(vec2 p) {
  return acos(clamp(dot(ahead(p), uSun), -1.0, 1.0));
}
vec3 abyss(vec2 p) {
  vec3 d = ahead(p);
  float up = d.y,
    t = uT;
  vec3 sx = normalize(cross(vec3(0, 1, 0), uSun)),
    sy = cross(uSun, sx);
  vec2 q = vec2(dot(d, sx), dot(d, sy));
  float ang = acos(clamp(dot(d, uSun), -1.0, 1.0)),
    g = atan(q.y, q.x),
    R = uSkyLens.w,
    x = ang - R;
  // Storm: rings of cloud dragged round the sun, slower further out. Only its edges catch light.
  float turn = t * 0.05 / (0.35 + ang) + 2.8 * exp(-ang * 1.5);
  vec2 h = vec2(cos(g + turn), sin(g + turn)) * ang;
  float a = fbm(h * 3.2 + vec2(t * 0.01, 0.0)),
    b = fbm(h * 7.5 + a * 2.6 - vec2(0.0, t * 0.015)),
    m = a * 0.6 + b * 0.5;
  float near = exp(-max(x, 0.0) * 3.4),
    edge = smoothstep(0.42, 0.62, m) * smoothstep(0.86, 0.6, m);
  vec3 deep = mix(uHazeOut, vec3(0.32, 0.012, 0.03), near);
  vec3 c = uHazeOut * 0.05 + deep * (0.05 + edge * edge * (0.42 + 0.9 * near));
  // Lines of force: thin, slow, and gone where the cloud is thick.
  c +=
    mix(vec3(0.5, 0.03, 0.05), uVeinB, smoothstep(0.1, 0.9, ang)) *
    pow(0.5 + 0.5 * sin(m * 26.0 + t * 0.35), 8.0) *
    0.045 *
    smoothstep(R * 1.2, 0.7, ang);
  // Crown of fire: a white-hot thread round the black, and long tongues that lean with the storm.
  float lean = g + x * 1.4,
    ray = fbm(vec2(lean * 2.6, t * 0.06)) + 0.5 * fbm(vec2(lean * 9.0, t * 0.11 - ang * 2.0)),
    tongue = smoothstep(0.62, 1.12, ray);
  float X = max(x, 0.0);
  c +=
    vec3(1.0, 0.09, 0.03) * exp(-X * mix(17.0, 4.6, tongue)) * (0.1 + 0.75 * ray * ray) +
    uHazeIn * exp(-X * mix(48.0, 15.0, tongue)) * (0.25 + 1.2 * ray * ray) +
    vec3(1.0, 0.86, 0.62) * exp(-X * 210.0) * 3.4;
  c *= smoothstep(-0.005, 0.003, x);
  if (uLook.x > 0.0 && ang < R) c += gaze(q / max(sin(min(R, 1.57)), 0.05), uLook, uHazeIn, t);
  // The sea of cloud: black, with the burning road of the sun over it and lightning far below.
  float low = smoothstep(0.05, -0.1, up);
  if (low > 0.0) {
    float D = 1.0 / max(0.06, -up + 0.06);
    vec2 w = vec2(dot(d, sx), dot(d, cross(sx, vec3(0, 1, 0)))) * D;
    w += uSkyLens.z * 0.0004;
    float e = fbm(w * 0.8 + t * 0.012),
      f = fbm(w * 2.3 + e * 2.0 - t * 0.02),
      glint = pow(max(0.0, dot(normalize(vec2(d.x, d.z)), normalize(uSun.xz))), 14.0);
    vec3 k = uHazeOut * 0.05 + uHazeOut * 0.5 * smoothstep(0.42, 0.85, f * 0.7 + e * 0.4);
    k +=
      (vec3(0.5, 0.03, 0.02) + uHazeIn * 0.55 * smoothstep(0.62, 0.8, f)) *
      glint *
      smoothstep(0.42, 0.72, f) *
      exp(up * 3.4);
    float fl = step(0.965, vn(vec2(floor(t * 7.0), 3.0))) * smoothstep(0.5, 0.9, fbm(w * 0.35 + floor(t * 0.7) * 5.0));
    k += uVeinB * fl * 0.6;
    c = mix(c, k, low * smoothstep(R * 0.9, R * 1.2, ang));
  }
  return c;
}
// The colour of the air in front of the giant: the same dark without the sun, or it would shine through him.
vec3 gloom(vec2 p) {
  vec3 d = ahead(p);
  float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
  return mix(uHazeOut * 0.3, vec3(0.06, 0.006, 0.014), exp(-ang * 3.0)) * (0.5 + 0.5 * smoothstep(-0.4, 0.1, d.y));
}
// The one burning light stands behind everything, so it draws edges; a cold breath of violet from above keeps the rest readable. open: how much of the way to the sun is free.
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  vec3 L = uSun * uSkyCam;
  vec2 s = L.xy;
  float back = smoothstep(0.35, -0.5, L.z),
    z = sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy))),
    e = pow(1.0 - z, 2.2),
    f = max(0.0, dot(normalize(g0.xy + 1e-4), normalize(s + 1e-4)));
  vec3 n = vec3(g0.xy, z);
  float side = max(0.0, dot(n, L)) * (1.0 - back),
    far = exp(min(0.0, g0.z) * 0.004);
  vec3 c =
    (uHazeIn * (0.18 + 1.2 * e) * f * e * back * (0.25 + 3.2 * open) + uHazeIn * side * 0.22) *
    g2.y *
    (0.25 + 0.75 * far);
  vec3 up = normalize(vec3(-0.25 * sign(s.x), 0.75, 0.6));
  float w = max(0.0, dot(n, up)),
    h = pow(w, mix(8.0, 38.0, gloss));
  c += vec3(0.34, 0.24, 0.8) * (al * w * 1.5 + h * gloss * 0.11) * g2.y * g2.y * far;
  return c * (1.0 - step(0.25, g2.x));
}
#endif
