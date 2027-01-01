#include "./field.glsl"
// The eye that sends the hordes. It opens in the pauses, drawn in a closer net of points that stand still and only carry more or less light. It is nobody's eye in particular: a heavy lid that presses down, thorns, ash, a ragged black pupil. What is red in it is deep and dull, never the rose of what can hurt.
uniform vec4 uGaze;
/* x, z, how big, how much of it is seen */
uniform vec4 uLid;
/* how far it is open, what looks out of it: 0 itself, 1 a crawler, 2 a skull, 3 teeth, 4 the split head, 5 all of them, 6 her, for how long, how furious it is 0..1 */
uniform vec4 uGlance; /* where it looks, x and z, how far the pupil is drawn together, how far it is torn open */
uniform float uAway;
/* seconds since it burst */
uniform vec3 uGrip[8]; /* her feet on its rim: x, z, how hard */
out vec2 vS;
out vec3 vC;
const float S = 2.6;
const vec3 ASH = vec3(0.74, 0.72, 0.8),
  DEEP = vec3(0.62, 0.03, 0.022),
  EMBER = vec3(1.0, 0.36, 0.16);
float seg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 q = p - a,
    d = b - a;
  float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0);
  return length(q - d * h) - mix(ra, rb, h);
}
// Light along the edge of a dark body: its rim towards the top left is caught, the far one barely.
float rimmed(float d, float w) {
  return smoothstep(w, 0.0, abs(d + w * 0.5));
}
// 1: folded up small, then the tail rises and the legs reach out.
vec4 crawler(vec2 p, float t) {
  float o = smoothstep(0.0, 0.75, t),
    beat = sin(t * 9.0) * 2.0 * o;
  vec2 m = vec2(abs(p.x), p.y);
  float d = seg(p, vec2(0.0, 16.0), vec2(0.0, 42.0), 15.0, 10.0);
  d = min(d, length((m - vec2(0.0, 50.0)) / vec2(1.25, 1.0)) - 10.0);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 h = vec2(11.0, 18.0 + f * 9.0),
      k = mix(h + vec2(8.0, 6.0), vec2(43.0 + f * 9.0, -2.0 + f * 17.0 + beat * (f - 1.0)), o),
      e = mix(h + vec2(2.0, 16.0), vec2(70.0 + f * 7.0, 30.0 + f * 23.0 + beat), o);
    d = min(d, min(seg(m, h, k, 4.6, 3.4), seg(m, k, e, 3.4, 0.6)));
  }
  vec2 c = mix(vec2(9.0, 52.0), vec2(36.0, 58.0), o);
  d = min(
    d,
    min(seg(m, vec2(10.0, 44.0), c, 4.5, 4.0), seg(m, c, mix(vec2(4.0, 60.0), vec2(17.0, 86.0), o), 5.0, 0.5))
  );
  float tail = 1e3;
  vec2 a = vec2(0.0, 12.0);
  for (int i = 0; i < 7; i++) {
    float f = float(i),
      w = -1.5708 + mix(2.3, 0.38, o) * (f - 0.6) * 0.62 + sin(t * 2.6 + f * 0.5) * 0.05;
    vec2 b = a + vec2(cos(w), sin(w)) * 14.0;
    tail = min(tail, seg(p, a, b, 9.0 - f * 0.75, 8.2 - f * 0.75));
    a = b;
  }
  float w = -1.5708 + mix(2.3, 0.38, o) * 4.9 + 0.9;
  tail = min(tail, seg(p, a, a + vec2(cos(w), sin(w)) * 30.0 * o, 5.0, 0.3));
  d = min(d, tail);
  float eyes = exp(-dot(m - vec2(5.0, 52.0), m - vec2(5.0, 52.0)) * 0.1) * o;
  return vec4(ASH * (rimmed(d, 6.0) * 0.75 + step(d, 0.0) * 0.1) + EMBER * eyes * 1.1, d);
}
// 2: the skull of the herd, with fire deep in its sockets.
vec4 skull(vec2 p, float t) {
  p.y += 6.0;
  vec2 q = vec2(abs(p.x), -p.y) * 0.56;
  q.y -= 1.0;
  float jaw = 3.0 * smoothstep(0.5, 0.75, t) * (0.6 + 0.4 * sin(t * 7.0));
  float d = length((q - vec2(0.0, 6.0)) / vec2(18.0, 15.0)) * 15.0 - 15.0;
  d = min(d, max(abs(q.y + 15.0) - 13.0, q.x - 10.5 - 0.28 * (q.y + 15.0)));
  d = min(d, max(abs(q.y + 34.0 + jaw) - 5.0, q.x - 7.0));
  float h = min(
    seg(q, vec2(14.0, 13.0), vec2(36.0, 20.0), 6.5, 4.6),
    seg(q, vec2(36.0, 20.0), vec2(44.0, 48.0) + vec2(-4.0, 2.0), 4.6, 0.3)
  );
  d = min(d, h);
  vec2 e = q - vec2(8.5, 2.5 + 0.3 * (q.x - 8.0));
  float so = length(e / vec2(6.8, 5.0)) * 5.0 - 5.0,
    no = length((q - vec2(3.6, -23.0)) / vec2(2.2, 4.2)) * 3.0 - 3.0;
  float light =
    clamp(
      0.42 + 0.03 * q.y + 0.35 * smoothstep(0.0, -7.0, d) - 0.5 * smoothstep(0.0, 16.0, q.x) * step(q.y, 8.0),
      0.06,
      1.0
    ) *
    step(d, 0.0) *
    (0.72 + 0.28 * vn(q * 0.55 + 3.0));
  light = max(light, rimmed(d, 3.0) * 0.9);
  light *= smoothstep(-0.5, 1.5, so) * smoothstep(-0.3, 1.2, no);
  light *= 1.0 - 0.7 * step(abs(q.y + 28.5 + jaw * 0.5), 1.3 + jaw * 0.5) * step(q.x, 9.0);
  light *= 1.0 - 0.6 * smoothstep(1.2, 0.0, abs(q.x)) * step(q.y, 2.0) * step(-20.0, q.y);
  return vec4(
    vec3(0.95, 0.8, 0.64) * light * 0.62 +
      mix(DEEP, EMBER, smoothstep(2.0, -4.0, so)) *
        step(so, 0.0) *
        (0.8 + 0.3 * sin(t * 11.0)) *
        smoothstep(0.15, 0.5, t),
    d / 0.56
  );
}
// 3: the throat behind it: rings of teeth that turn against each other and close.
vec4 teeth(vec2 p, float t) {
  float r = length(p * vec2(0.8, 1.0)) + 0.01,
    an = atan(p.y, p.x),
    c0 = smoothstep(0.0, 1.1, t);
  vec3 c = DEEP * 0.55 * smoothstep(70.0, 0.0, r) * (0.6 + 0.4 * vn(vec2(an * 4.0, r * 0.08 + t * 3.0)));
  float l = 0.0;
  for (int i = 0; i < 2; i++) {
    float f = float(i),
      R = 56.0 + f * 52.0,
      n = 8.0 + f * 5.0,
      s = (an + (mod(f, 2.0) < 0.5 ? 1.0 : -1.0) * (1.8 * exp(-t * 1.6) + t * 0.1) + f) / 6.2831853 * n,
      own = h21(vec2(floor(s), f)),
      len = (40.0 + 20.0 * own) * (0.35 + 0.65 * c0),
      y = (R - r) / len,
      k = fract(s) - 0.5 - 0.16 * (own - 0.5) * y * y;
    if (y < 0.0 || y > 1.0 || own < 0.08) continue;
    float x = abs(k) * 2.0 / (0.84 * (1.0 - pow(y, 1.5)));
    if (x > 1.0) continue;
    l =
      ((k < 0.0 ? 0.62 : 0.16) * (0.35 + 0.65 * y) + 0.45 * smoothstep(0.78, 1.0, x)) *
      (1.0 - 0.24 * f) *
      (0.75 + 0.5 * vn(vec2(s * 9.0, y * 3.0)));
  }
  return vec4(c + vec3(0.95, 0.82, 0.66) * l * 0.75, r - 120.0);
}
// 4: no face at all, a long black head. Then it comes apart down the middle.
vec4 split(vec2 p, float t) {
  float o = smoothstep(0.55, 0.85, t) * (1.0 + 0.06 * sin(t * 13.0));
  vec2 m = vec2(abs(p.x), p.y + 2.0);
  float y = m.y / 78.0,
    gap = o * 34.0 * max(0.0, 1.0 - y * y) * (1.0 - 0.35 * y);
  m.x -= gap * 0.55;
  float wide = (34.0 - 15.0 * y - 16.0 * y * y) * step(abs(y), 1.0) * (1.0 + 0.12 * o),
    d = max(m.x - wide, (abs(y) - 1.0) * 40.0);
  d = max(d, gap * 0.45 - m.x - gap * 0.45 + min(0.0, gap));
  float in1 = gap * 0.9 - abs(p.x);
  float l =
    rimmed(m.x - wide, 6.0) * smoothstep(1.02, 0.8, abs(y)) * (p.x < 0.0 ? 1.0 : 0.55) +
    step(m.x, wide) * step(abs(y), 1.0) * 0.1 * smoothstep(0.2, 1.0, (m.x + wide * 0.2) / wide);
  l += exp(-dot(m - vec2(14.0, -44.0), m - vec2(14.0, -44.0)) * 0.008) * 0.22;
  vec3 c = vec3(0.86, 0.6, 0.52) * l * 0.9;
  if (in1 > 0.0 && o > 0.02) {
    c = DEEP * (0.35 + 1.1 * smoothstep(0.0, 26.0, in1)) * (0.6 + 0.5 * vn(vec2(p.x * 0.16, p.y * 0.07 - t * 4.0)));
    float k = fract(p.y / 12.0 + (p.x < 0.0 ? 0.0 : 0.5)),
      tt = in1 / (17.0 * o + 0.1);
    if (tt < 1.0 - abs(k - 0.5) * 2.2) c = vec3(1.0, 0.84, 0.7) * (0.35 + 0.6 * tt);
  } else if (o < 0.3)
    c += DEEP * 1.6 * smoothstep(2.6, 0.0, abs(p.x)) * smoothstep(0.25, 0.6, t) * smoothstep(1.0, 0.7, abs(y));
  return vec4(c, m.x - wide);
}
// 5: every one it has left, out of the dark and outwards.
vec4 all5(vec2 p, float t) {
  float r = length(p) + 0.01,
    an = atan(p.y, p.x),
    n = 8.0,
    row = log(r + 4.0) * 1.4 - t * 1.1,
    id = floor(row),
    turn = 0.5 * mod(id, 2.0) + 0.13 * id,
    s = an / 6.2831853 * n + turn,
    own = h21(vec2(mod(floor(s), n), id)),
    big = (r + 4.0) * 0.0042;
  vec3 c = DEEP * 1.3 * exp(-r * r / 700.0);
  vec2 q = vec2((fract(s) - 0.5) * 6.2831853 / n * r, (fract(row) - 0.5) * (r + 4.0) / 1.4) / big;
  if (own > 0.16) {
    vec4 k = crawler(q + vec2(0.0, 8.0), 0.8 + fract(t * 0.5 + own) * 0.2);
    c += k.rgb * (0.45 + 0.6 * own) * smoothstep(26.0, 70.0, r);
  }
  return vec4(c, -1.0);
}
// 6: what has been behind it from the start. Only the tips of what is folded up in there, feeling along the edge, and one slit that burns.
vec4 her(vec2 p, float t) {
  vec2 m = vec2(abs(p.x), p.y);
  float d = 1e3,
    come = smoothstep(0.2, 0.42, t);
  for (int i = 0; i < 4; i++) {
    float f = float(i),
      w = sin(t * 13.0 + f * 2.0 + (p.x < 0.0 ? 1.7 : 0.0)) * 2.5;
    vec2 a = vec2(36.0, -46.0 + f * 23.0),
      k = vec2(20.0 - 3.0 * come, -50.0 + f * 23.0 + w),
      e = vec2(mix(18.0, 6.5, come), -34.0 + f * 22.0 + w * 1.4);
    d = min(d, min(seg(m, a, k, 4.6, 3.6), seg(m, k, e, 3.6, 0.5)));
  }
  float e1 = max(abs(p.x) - 3.0, abs(p.y - 4.0) - 15.0 * (1.0 - p.x * p.x * 0.06));
  return vec4(
    ASH * (rimmed(d, 4.0) * 0.5 + 0.1 * step(d, 0.0)) +
      mix(EMBER, vec3(1.0, 0.85, 0.75), 0.55) * 1.4 * smoothstep(2.5, -1.5, e1) * smoothstep(0.28, 0.38, t) +
      DEEP * 0.5 * exp(-dot(p - vec2(0.0, 4.0), p - vec2(0.0, 4.0)) * 0.004) * come,
    d
  );
}
// The ball itself.
vec3 ball(vec2 q, float rage, float t) {
  vec2 w = q - uGlance.xy;
  /* what is torn apart is pushed aside */
  float gap = 40.0 * uGlance.w * max(0.0, 1.0 - w.y * w.y / 6084.0);
  if (gap > 0.0 && abs(w.x) > gap) w.x -= sign(w.x) * gap * exp(-(abs(w.x) - gap) * 0.022) * 0.8;
  float r = length(w * vec2(1.0, 0.94)),
    an = atan(w.y, w.x);
  const float R = 94.0;
  float n1 = abs(vn(q * 0.024 + vn(q * 0.05) * 1.6) - 0.5),
    n2 = abs(vn(q * 0.055 + 7.0) - 0.5),
    near = smoothstep(250.0, 80.0, length(q)),
    vein =
      max(smoothstep(0.045 + 0.03 * rage, 0.0, n1), 0.7 * smoothstep(0.05, 0.0, n2) * rage) *
      smoothstep(R * 0.9, R * 1.5, r) *
      (0.25 + 0.75 * rage) *
      (1.0 - 0.3 * near);
  vec3 c = ASH * (0.2 - 0.0005 * length(q)) * (0.7 + 0.5 * vn(q * 0.03 + 2.0)) * (1.0 - 0.45 * rage);
  c = mix(c, DEEP * (0.55 + 0.35 * sin(t * 5.0 - length(q) * 0.03)), vein);
  // It has cracked, like something that has been hit too often.
  float ck = abs(vn(q * 0.018 + 21.0) - 0.5 + 0.1 * (vn(q * 0.09) - 0.5));
  c = mix(c, vec3(0.0), smoothstep(0.03 * rage, 0.016 * rage, ck) * smoothstep(0.15, 0.5, rage) * step(R, r));
  if (r < R + 3.0) {
    float k = r / R,
      f = vn(vec2(an * 15.0, k * 2.2 - t * 0.45)),
      g = vn(vec2(an * 34.0 + 5.0, k * 3.0 - t * 0.8)),
      fi = smoothstep(0.36, 0.8, f * 0.55 + g * 0.5);
    c = mix(DEEP * 1.25, ASH * 0.8, smoothstep(0.42, 0.86, k)) * (0.1 + 1.05 * fi * fi) * smoothstep(1.0, 0.9, k);
    c += ASH * 0.55 * smoothstep(0.05, 0.0, abs(k - 0.985));
    // The pupil: a torn black gap that stands upright and draws together when it is angry. Far down in it something glows.
    float y = w.y / 78.0,
      wide =
        uGlance.z *
        (1.0 - y * y) *
        (1.0 + 0.9 * (1.0 - smoothstep(0.0, 0.1, uGlance.w)) * (vn(vec2(w.y * 0.16, w.x < 0.0 ? 3.0 : 8.0)) - 0.5));
    if (abs(y) < 1.0) {
      float e = abs(w.x) - wide;
      c *= smoothstep(0.0, 14.0, e);
      c +=
        mix(DEEP, EMBER, 0.16) * 0.95 * exp(-max(e, 0.0) * 0.16) * step(0.0, e + 1.0) +
        DEEP * 0.5 * step(e, -3.0) * exp(-dot(w, w) * 0.0016) * (0.7 + 0.3 * sin(t * 3.0));
    }
  }
  return c;
}
void main() {
  int W = int(620.0 / S),
    H = int(390.0 / S);
  vec2 g = vec2(gl_InstanceID % W, gl_InstanceID / W),
    home = (floor((uGaze.xy / uGaze.z - vec2(310.0, 205.0)) / S) + g + 0.5) * S * uGaze.z,
    q = home / uGaze.z - uGaze.xy / uGaze.z;
  float open = uLid.x,
    rage = uLid.w,
    t = uLid.z,
    T = uT;
  const float A = 262.0;
  float u = q.x / A,
    slant = q.y + 30.0 * u - 16.0 * u * u * u - 30.0 * smoothstep(-0.72, -1.0, u),
    l0 = max(0.0, 1.0 - u * u);
  // The upper lid lies flat and is pressed down in the middle, as if it frowned; the lower one hangs deep.
  float up = -84.0 * pow(l0, 0.85) * (1.0 + 0.42 * u) * open - 3.0,
    lo =
      92.0 * pow(l0, 1.35) * (1.0 - 0.22 * u) * mix(0.16, 1.0, open) * min(1.0, open * 1.4 + 0.1) +
      2.0 * sin(u * 9.0) * open +
      12.0 * l0 * (1.0 - open) * 0.5;
  up = mix(lo - 2.0, up, min(1.0, open * 3.0));
  vec3 c = vec3(0.0);
  float lift = 0.0,
    inside = abs(u) < 1.0 ? min(slant - up, lo - slant) : -1e3;
  if (inside > 0.0) {
    int who = int(uLid.y + 0.5);
    vec2 f = q - vec2(uGlance.x * 0.25, 6.0);
    vec4 k = vec4(0.0);
    if (who == 0) c = ball(q, rage, T);
    else if (who == 6) {
      c = ball(q, rage, T);
      vec2 w = q - uGlance.xy;
      float y = w.y / 78.0,
        e = abs(w.x) - uGlance.z * (1.0 - y * y);
      if (e < 0.0 && abs(y) < 1.0) {
        k = her(w * vec2(1.0, 1.0) + vec2(0.0, 4.0), t);
        c = k.xyz * smoothstep(0.0, -5.0, e) * smoothstep(0.06, 0.01, uGlance.w);
      }
    } else {
      k =
        who == 1
          ? crawler(f, t)
          : who == 2
            ? skull(f, t)
            : who == 3
              ? teeth(f, t)
              : who == 4
                ? split(f, t)
                : who == 5
                  ? all5(f, t)
                  : her(f, t);
      c = k.xyz;
      /* behind it there is no ball any more, only depth, and a dull red far down */
      if (who < 3 || who == 4)
        c += DEEP * 0.34 * step(0.0, k.w) * exp(-dot(f, f) / 9000.0) * (0.45 + 0.8 * vn(f * 0.03 + vec2(0.0, t * 0.8)));
    }
    c *= smoothstep(0.0, 30.0, slant - up + 6.0) * smoothstep(-3.0, 9.0, lo - slant);
    lift = 8.0 * exp(-dot(q, q) / 9000.0) * open;
  }
  // The lids: a hard lit edge, folds that hang behind each other, and thorns.
  float eu = abs(slant - up),
    el = abs(slant - lo),
    edge =
      max(smoothstep(4.2, 0.0, eu), 0.72 * smoothstep(3.4, 0.0, el)) *
      step(abs(u), 1.0) *
      smoothstep(0.0, 0.1, 1.0 - abs(u));
  c = max(c, ASH * edge * 0.72);
  if (inside < 0.0 && abs(u) < 1.12) {
    float over = up - slant,
      under = slant - lo;
    if (over > 0.0 && over < 74.0) {
      float s = over + 7.0 * vn(vec2(q.x * 0.02, 4.0)) * over * 0.03,
        f = s / (13.0 + 0.1 * over),
        b = fract(f);
      c = max(
        c,
        ASH *
          (0.5 * smoothstep(0.72, 1.0, b) + 0.1 * b) *
          exp(-over * 0.034) *
          smoothstep(0.0, 0.3, l0 + 0.06) *
          (0.6 + 0.6 * vn(vec2(q.x * 0.035, floor(f) * 7.0)))
      );
      float n = 11.0,
        x = (u - (u + 0.15) * 0.42 * pow(over / 74.0, 1.6)) * n + 0.62,
        id = floor(x),
        own = h11(id + 70.0),
        h = (20.0 + 46.0 * own * own) * smoothstep(0.0, 0.35, l0),
        k = (fract(x) - 0.5) * 2.0 / (0.6 * (1.0 - over / h));
      if (own > 0.25 && over < h && abs(k) < 1.0)
        c = ASH * (k < -0.1 ? 0.5 : 0.05 + 0.5 * smoothstep(0.75, 1.0, k)) * (0.25 + 0.75 * over / h);
    }
    if (under > 0.0 && under < 46.0) {
      float f = under / (14.0 + 0.14 * under),
        b = fract(f);
      c = max(
        c,
        ASH * (0.34 * smoothstep(0.0, 0.0, b) * smoothstep(0.7, 1.0, b)) * exp(-under * 0.05) * smoothstep(0.0, 0.3, l0)
      );
      // It weeps something dark when it has been beaten.
      float x = q.x / 17.0,
        id = floor(x),
        own = h11(id + 31.0),
        run = fract(T * (0.16 + 0.15 * own) + own * 7.0);
      if (own < rage * 0.55 && abs(fract(x + 0.1 * sin(under * 0.11 + own * 9.0)) - 0.5) < 0.09 && l0 > 0.15)
        c = max(c, DEEP * 0.42 * smoothstep(run * 60.0 + 1.0, run * 60.0 - 9.0, under) * smoothstep(1.0, 0.6, run));
    }
  }
  if (abs(u) < 1.0) {
    if (eu < S) home.y += (up - slant) * uGaze.z;
    else if (el < S) home.y += (lo - slant) * uGaze.z;
  }
  float hold = 0.0;
  for (int i = 0; i < 8; i++) {
    vec2 z = home - uGrip[i].xy;
    float a = uGrip[i].z * exp(-dot(z, z) / 420.0);
    hold += a;
  }
  lift += -7.0 * hold;
  c *= 1.0 - 0.55 * min(1.0, hold);
  if (uAway > 0.0) {
    vec2 z = q / (length(q) + 1.0);
    float o1 = h21(g + 3.0),
      o2 = h21(g + 8.0);
    home += z * (1.0 - exp(-uAway * 3.5)) * (70.0 + 190.0 * o1) * exp(-dot(q, q) / 42000.0);
    lift += (60.0 + 90.0 * o2) * uAway * (1.0 - uAway * 1.1) * exp(-dot(q, q) / 26000.0);
    c = mix(c, c * vec3(1.3, 0.5, 0.4), min(1.0, uAway * 4.0));
  }
  float light = max(c.r, max(c.g, c.b));
  vec2 p = home;
  float gone;
  vec4 m = ride(p, gone);
  m.y += lift;
  float low;
  vec2 off = part(m.xz, low);
  m.xz += off;
  float size = (0.72 + 0.72 * sqrt(min(light, 1.0))) * uGaze.z;
  vec2 s = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
  vec4 o = uPV * vec4(m.xyz, 1.0),
    x = uPV * vec4(m.x + size, m.y, m.z, 1.0);
  float px = max((x.x - o.x) / o.w, 2.2 / uRes.x);
  if (light < 0.012 || uGaze.w < 0.01) px = 0.0;
  gl_Position = o;
  gl_Position.xy += s * px * vec2(1.0, uRes.x / uRes.y) * o.w;
  vS = s;
  vC = c * uGaze.w * (1.0 - gone) * uCalm;
}
