#include "../common/noise.glsl"
#include "./hers.glsl"
// The quantum field: an even lattice of faint points in black space. What is in here says where a point of it is now.
uniform sampler2D uStill, uLens, uFlow;
uniform mat4 uPV;
uniform vec4 uAt, uHero, uHole[8], uMood, uRing;
uniform vec3 uMid;
uniform vec4 uKick[4];
uniform float uBreath;
/* the music: where a kick went off, seconds since, how hard; and how far the long waves are drawn in or out by the bass */
uniform vec2 uSize, uRes;
uniform float uT, uCalm, uLull; /* uLull, 0..1: how far the field holds still, because others are to be looked at now */
// uMood, each 0..1: a tide runs through it; something huge moves beneath it; it winds to and fro as a storm; it is drawn in towards him. uMid: where that is, and how far the waves have come. uRing: a ring that runs out when a wave of them begins: x, z, seconds, how strong.
const float STEP = 14.0;
void wave(float way, float k, float v, float s, float a, vec2 p, inout vec2 d, inout float h) {
  vec2 q = vec2(cos(way), sin(way));
  float f = dot(p, q) * k - uMid.z * v + s;
  d += q * cos(f) * a;
  h += sin(f) * a;
}
// Long waves, always. They lift the points and press them together, and only their crests give light. Returns the crest, about -1..1.
float swell(vec2 p, out vec2 d) {
  d = vec2(0.0);
  float h = 0.0,
    own = (1.0 - 0.45 * max(uMood.z, uMood.w)) * (1.0 - 0.62 * uLull);
  wave(0.3, 0.02, 0.42, 7.0, 6.0 * own, p, d, h);
  wave(1.55, 0.027, 0.55, 2.0, 4.5 * own, p, d, h);
  wave(2.75, 0.015, 0.33, 4.0, 8.0 * own, p, d, h);
  if (uMood.x > 0.0) {
    vec2 q = vec2(0.83, 0.55);
    float f = dot(p, q) * 0.03 - uMid.z * 1.5,
      a = 12.0 * uMood.x;
    d += q * cos(f) * a;
    h += (sin(f) + 0.35 * sin(f * 2.0 + 1.0)) * a;
  }
  vec2 z = p - uMid.xy;
  float r = length(z) + 0.01;
  vec2 o = z / r;
  if (uMood.y > 0.0) {
    /* it goes round him, a long back with ribs, and the field lies on it */
    float t = uMid.z * 0.3;
    vec2 c = vec2(cos(t), sin(t) * 0.72) * 112.0,
      w = normalize(vec2(-sin(t), cos(t) * 0.72)),
      b = z - c;
    float u = dot(b, w),
      v = dot(b, vec2(-w.y, w.x)) + 14.0 * sin(u * 0.021 - uMid.z * 1.1),
      body = exp(-u * u / 22000.0),
      spine = exp(-v * v / 260.0),
      side = exp(-v * v / 2600.0),
      rib = 0.5 + 0.5 * cos(u * 0.19 + abs(v) * 0.055);
    d += vec2(-w.y, w.x) * sign(v) * min(abs(v), 26.0) * -0.34 * body * side * uMood.y;
    h = mix(h, -9.0 + (spine * 46.0 + side * rib * 30.0) * body, min(1.0, body * (side + 0.25)) * uMood.y);
  }
  if (uMood.z > 0.0) {
    /* two long arms that wind round him, and the points run along them */
    float way = atan(z.y, z.x),
      f = way * 2.0 + log(r + 30.0) * 3.4 - uMid.z * 1.5,
      a = uMood.z * smoothstep(20.0, 90.0, r),
      c = cos(f);
    d += (vec2(-o.y, o.x) * 15.0 + o * 6.0) * sin(f) * a;
    h = mix(h, h * 0.35, uMood.z) + (22.0 * c * abs(c) + 6.0 * cos(f * 0.5 + r * 0.05)) * a;
  }
  if (uMood.w > 0.0) {
    float f = r * 0.045 + uMid.z * 3.4,
      c = cos(f);
    d -= o * min(14.0, r * 0.3) * (0.5 + 0.5 * sin(f)) * uMood.w;
    h += 26.0 * c * abs(c) * uMood.w;
  }
  return h / 18.5;
}
// It rides on whatever moves the field under it. x, height, z, and how much it is stirred. gone: it is at the edge of what is drawn, or a hole has it.
vec4 ride(vec2 p, out float gone) {
  vec2 u = (p / uAt.z - uAt.xy) / uSize,
    c = min(u, 1.0 - u),
    v = clamp(u, 0.004, 0.996);
  vec2 g = textureLod(uLens, v, 0.0).xy;
  vec4 f = textureLod(uFlow, v, 0.0),
    m = textureLod(uStill, v, 0.0);
  vec2 push = f.xy * 0.14;
  push *= min(1.0, 15.0 / (length(push) + 0.01));
  gone = 1.0 - smoothstep(0.0, 0.12, min(c.x, c.y));
  // Near a hole the points of the lattice give way to those that are falling.
  float held = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 h = uHole[i];
    if (h.z > 0.0) {
      float r = length(h.xy - p),
        k = clamp((h.z - r) / (h.z - h.w), 0.0, 1.0);
      held = max(held, k);
      vec2 w = (h.xy - p) / max(r, 0.1);
      push += (w * 0.5 - vec2(-w.y, w.x) * 0.55) * k * h.z * 0.3;
    }
  }
  gone = max(gone, smoothstep(0.06, 0.24, held));
  float free = 1.0 - smoothstep(0.0, 0.35, held);
  vec2 q = p + push - g * 9.0 / (1.0 + 0.5 * length(g)) * free;
  float y = textureLod(uStill, clamp((q / uAt.z - uAt.xy) / uSize, 0.004, 0.996), 0.0).x;
  return vec4(
    q.x,
    y + 1.0,
    q.y,
    min(1.6, f.z * mix(0.28, 1.25, free) + free * (0.3 * smoothstep(0.15, 1.3, length(g))))
  );
}
uniform float uLeave; /* how far the field has torn loose and made room for hers: 0..1, and 2 for good */
// Where he goes: x, z, seconds since, how hard. The points give way before him and to both sides, lie a little lower, and close again behind him without a tremor.
uniform vec4 uStep[18];
vec2 part(vec2 p, out float low) {
  vec2 a = vec2(0.0);
  low = 0.0;
  for (int i = 0; i < 18; i++) {
    vec4 s = uStep[i];
    if (s.w <= 0.0) continue;
    vec2 d = p - s.xy;
    float r2 = dot(d, d),
      k = s.w * smoothstep(0.0, 0.16, s.z) * exp(-s.z * 1.7);
    a += d / (sqrt(r2) + 5.0) * exp(-r2 / 680.0) * k;
    low += exp(-r2 / 420.0) * k;
  }
  float L = length(a);
  low = 1.0 - exp(-low * 0.8);
  return a * (13.0 * (1.0 - exp(-L * 0.75)) / (L + 0.001));
}
// Each kick goes through the field once, like through the skin of a drum: a low, broad lift that runs outwards and is gone. It moves the points and gives no light, so nothing flickers, and it is never half as high as a ridge, far broader and without colour, so nobody jumps it.
float dance(vec2 p, out vec2 away) {
  float h = 0.0;
  away = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 k = uKick[i];
    if (k.w <= 0.0) continue;
    vec2 z = p - k.xy;
    float r = length(z) + 0.01,
      o = r - k.z * 330.0;
    o /= o > 0.0 ? 30.0 : 78.0;
    float a = k.w * exp(-o * o) * smoothstep(0.0, 0.1, k.z) * exp(-r / 300.0) * smoothstep(1.5, 0.9, k.z);
    h += a;
    away += z / (r + 12.0) * a * -o;
  }
  return h;
}
float dim(vec2 q) {
  float d = length(q - uHero.xy);
  return 0.3 + 0.7 * exp(-d * d / 62000.0);
}
// Grey, and after her blow the dark red of her web.
vec3 tone(float l, float hot, float warm) {
  return mix(
    mix(vec3(0.62, 0.65, 0.72), vec3(0.92, 0.94, 1.0), clamp(l * 2.0, 0.0, 1.0)),
    mix(vec3(0.46, 0.03, 0.04), vec3(0.8, 0.24, 0.24), clamp(hot, 0.0, 1.0)),
    warm
  ) *
  l *
  mix(1.0, 1.5, warm);
}
