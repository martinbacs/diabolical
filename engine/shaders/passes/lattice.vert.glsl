#include "./field.glsl"
#include "./themes.glsl"
#include "../common/sunken.glsl"
// One point of the lattice. Her blow presses them into rings; then each turns dark red and slides to the nearest strand of a web that was not there before.
uniform float uFine; /* 1: the points between the points. They are only there where a theme needs them */
uniform vec4 uGaze;
/* the great eye, which has the place to itself: x, z, how big, how much */
uniform float uTrace;
/* how much of a figure is seen */
uniform vec4 uGhosts[12]; /* who has pulled the points to itself: where, how far, how hard */
out vec2 vS;
out vec3 vC;
void main() {
  float S = STEP * (1.0 - 0.5 * uFine);
  int wide = int(ceil(uSize.x * uAt.z / S));
  vec2 c = floor(uAt.xy * uAt.z / S) + vec2(gl_InstanceID % wide, gl_InstanceID / wide),
    home = (c + 0.5) * S,
    d;
  float crest = swell(home, d),
    h = crest * 18.5 * uBreath;
  d *= uBreath;
  vec2 away;
  float kick = dance(home, away);
  float T0 = since(home),
    on = uWeb.z > 0.0 ? 1.0 : 0.0,
    k = on * smoothstep(0.5, 2.6, T0),
    gone;
  vec2 p = home + d + away * 2.6;
  float deep, mine;
  p += sunken(home, deep, mine);
  vec2 rad = normalize(home - uWeb.xy + 0.01);
  float ring = on * smoothstep(0.0, 0.1, T0) * exp(-max(T0, 0.0) * 1.5),
    beat = T0 * 8.5;
  p += rad * ring * 15.0 * sin(beat);
  float pressed = ring * max(0.0, cos(beat));
  if (uRing.w > 0.0) {
    vec2 z = home - uRing.xy;
    float r = length(z) + 0.01,
      t = uRing.z - r / 300.0,
      a = smoothstep(0.0, 0.1, t) * exp(-max(t, 0.0) * 2.2) * uRing.w;
    p += z / r * a * 13.0 * sin(t * 9.0);
    pressed += a * max(0.0, cos(t * 9.0)) * 0.8;
  }
  vec2 to = vec2(0.0),
    way;
  float ds = 1e3;
  vec4 m = ride(home, gone);
  float e = min(1.0, m.w);
  if (k > 0.0) ds = strand(home - uWeb.xy, 1.0, to, way);
  float stuck = k * (1.0 - 0.7 * e);
  p = mix(p, home + to * smoothstep(40.0, 14.0, ds) + d * 0.12, stuck);
  float held = stuck * smoothstep(26.0, 12.0, ds);
  Form F = none();
  if (max(uOld.x, uNew.x) > 0.5 && k < 1.0) {
    F = become(home);
    F.on *= 1.0 - k;
    F.blade *= 1.0 - k;
    F.lift *= 1.0 - k;
    p = mix(p, home + F.to, min(1.0, F.on * 1.6) * (1.0 - 0.6 * e));
  }
  float drawn = 0.0;
  for (int i = 0; i < 12; i++) {
    vec4 g = uGhosts[i];
    if (g.w <= 0.0) continue;
    vec2 z = p - g.xy;
    float r = length(z) + 0.01,
      a = g.w * smoothstep(g.z, g.z * 0.15, r);
    a *= 0.75 + 0.25 * sin(r * 0.35 + float(i) + uT * 5.0);
    p -= z * a * 0.72;
    p += vec2(-z.y, z.x) * a * 0.22;
    drawn = max(drawn, a);
  }
  vec4 q = ride(p, gone);
  q.y +=
    (h * 0.55 * (1.0 - 0.7 * min(1.0, F.on)) + 2.0) * (1.0 - 0.85 * k) +
    F.lift -
    9.0 * deep +
    kick * 7.0 * (1.0 - 0.6 * k);

  /* It trembles, and then it is among what flies, see cross.vert.glsl. */
  float left = 1.0;
  if (uLeave > 0.0) {
    float t = min(uLeave, 1.0) * 1.9 - length(home - uWeb.xy) / 620.0 - 0.32 * h21(home);
    q.y += 9.0 * smoothstep(-0.12, 0.0, t) * sin(uT * 70.0 + h21(home + 3.0) * 6.0);
    left = uLeave > 1.5 ? smoothstep(0.0, 0.5, T0) * on : 1.0 - smoothstep(0.0, 0.06, t);
  }
  /* Where her web hangs there are no points any more: single ones would only blink in its gaps. */
  left *= 1.0 - k;
  float low;
  vec2 way1 = part(q.xz, low);
  q.xz += way1;
  q.y -= 3.5 * low;
  float foot = min(1.0, length(way1) / 8.0);
  float up = smoothstep(-0.35, 0.95, crest),
    l =
      mix(0.009 + 0.058 * up * up + 0.055 * smoothstep(0.95, 2.1, crest), mix(0.0, 0.012, held), k) +
      0.13 * e * (1.0 - 0.78 * k) +
      0.2 * pressed +
      0.135 * foot * (1.0 - 0.5 * k) +
      0.1 * drawn;
  l =
    mix(l, l * 0.55, min(1.0, F.on * 2.0)) * (1.0 - uFine) +
    F.on * uTrace * (0.085 + 0.16 * min(1.0, pressed) + 0.05 * min(1.0, abs(F.lift) * 0.08));
  /* The face needs the points between the points. They only take their share of the light that was there. */
  if (mine > 0.0) l = mix(l, (0.016 + 0.026 * up) * (1.0 - 0.8 * deep), mine);
  l *=
    1.0 -
    min(1.0, uGaze.w) * smoothstep(1.12, 0.84, length((home - uGaze.xy) / (vec2(285.0, 128.0) * max(uGaze.z, 0.01))));
  // A point has no side: it is turned to the eye, and never smaller than a few of the picture's own.
  float size = (0.8 + 0.4 * min(up, 1.0) * (1.0 - k) + 0.35 * e * (1.0 - k) + 0.35 * pressed + 0.3 * foot) * 2.0;
  vec2 s = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
  vec4 o = uPV * vec4(q.xyz, 1.0),
    x = uPV * vec4(q.x + size, q.y, q.z, 1.0);
  float px = max((x.x - o.x) / o.w, 3.2 / uRes.x);
  if (uFine > 0.5 && F.on < 0.02 && mine < 0.02) px = 0.0;
  // A blade stands on its point and leans; he and the herd bend it.
  if (F.blade > 0.1 && s.y > 0.0) {
    float H = F.blade * (1.0 - 0.75 * foot);
    o = uPV * vec4(q.x + F.lean.x * H * 0.6 + way1.x * 0.5, q.y + H, q.z + F.lean.y * H * 0.6 + way1.y * 0.5, 1.0);
    px *= 0.35;
  }
  gl_Position = o;
  gl_Position.xy += s * px * vec2(1.0, uRes.x / uRes.y) * o.w;
  vS = F.blade > 0.1 ? vec2(s.x, s.y * 0.62 + 0.1) : s;
  vC =
    tone(l, e + pressed * 0.3, on * smoothstep(0.15, 1.3, T0)) *
    mix(vec3(1.0), F.tint * 1.25, min(1.0, F.on * 2.0)) *
    dim(q.xz) *
    (1.0 - gone) *
    uCalm *
    left;
}
