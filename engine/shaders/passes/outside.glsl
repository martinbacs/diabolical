#include "../common/noise.glsl"
// Outside. Someone has been sitting here the whole time with the level in their hands.
// Two views of one place: first what it sees, the glass shrinking between its thumbs, then what the glass sees: its face, and him, standing on the edge.
in vec2 uv;
out vec4 o;
uniform sampler2D uC;
uniform float uAsp, uT;
uniform vec2 uRes;
const float CUT = 4.9;
int mat0;
float cap(vec3 p, vec3 a, vec3 b, float r, float s) {
  vec3 q = p - a,
    v = b - a;
  float h = clamp(dot(q, v) / dot(v, v), 0.0, 1.0);
  return length(q - v * h) - mix(r, s, h);
}
float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
// How dark it has become: the glass goes out at the end.
float life() {
  return uT < 8.9
    ? 1.0
    : uT < 10.1
      ? 0.45 + 0.55 * step(0.45, vn(vec2(uT * 17.0, 2.0)))
      : 0.0;
}
// One hand on one side of the glass: four long fingers over its back, a thumb over its front. Each joint moves a little, never together.
float hand(vec3 p) {
  float d = cap(p, vec3(2.15, -0.55, -0.15), vec3(3.3, -2.6, -1.3), 0.34, 0.46);
  d = smin(d, length((p - vec3(2.1, -0.15, -0.1)) * vec3(1.0, 0.72, 1.0)) - 0.42, 0.4);
  for (int i = 0; i < 4; i++) {
    float j = float(i),
      y = 0.62 - 0.42 * j,
      tap = 0.1 * sin(uT * 1.7 + j * 1.9) * step(CUT, uT) + 0.03 * sin(uT * 0.9 + j);
    vec3 a = vec3(2.05, y * 0.75 - 0.05, 0.12),
      b = vec3(1.72, y + 0.13, 0.5 + tap),
      c = vec3(1.05, y + 0.05 - 0.03 * j, 0.52 + tap * 1.4),
      e = vec3(0.52 + 0.07 * j, y - 0.14, 0.31 + tap * 0.5);
    float f = min(cap(p, a, b, 0.165, 0.135), cap(p, b, c, 0.14, 0.105));
    f = min(f, cap(p, c, e, 0.105, 0.045));
    f = min(f, length(p - b) - 0.165);
    f = min(f, length(p - c) - 0.128);
    d = smin(d, f, 0.09);
  }
  float tip = 0.05 * sin(uT * 3.1) * step(uT, CUT);
  float t = min(
    cap(p, vec3(2.05, -0.25, -0.25), vec3(1.78, -0.05, -0.48), 0.19, 0.15),
    cap(p, vec3(1.78, -0.05, -0.48), vec3(1.38, 0.1 + tip, -0.34), 0.145, 0.07)
  );
  return smin(d, t, 0.1);
}
// The head: long and narrow, pits where the eyes should be, too little of everything else. When it finds him it does not smile. It tilts its head.
vec3 head(vec3 p) {
  p -= vec3(0.0, 2.35, -1.75);
  float nod = 0.05 * sin(uT * 0.6) + 0.16 + 0.2 * smoothstep(8.2, 9.0, uT),
    tip = 0.03 * sin(uT * 0.37) + 0.36 * smoothstep(8.5, 9.7, uT);
  p.xy = mat2(cos(tip), sin(tip), -sin(tip), cos(tip)) * p.xy;
  p.yz = mat2(cos(nod), -sin(nod), sin(nod), cos(nod)) * p.yz;
  return p;
}
float face(vec3 p) {
  if (length(p - vec3(0.0, 2.4, -1.7)) > 2.3) return length(p - vec3(0.0, 2.4, -1.7)) - 2.0;
  p = head(p);
  vec3 q = vec3(abs(p.x), p.yz);
  float d = length((p - vec3(0.0, 0.3, -0.05)) * vec3(1.1, 0.8, 0.95)) - 1.06;
  d = smin(d, length((p - vec3(0.0, -0.92, 0.3)) * vec3(1.55, 0.72, 1.15)) - 0.66, 0.55);
  d = smin(d, cap(q, vec3(0.06, 0.3, 1.02), vec3(0.74, 0.46, 0.66), 0.12, 0.13), 0.2);
  d = smin(d, cap(q, vec3(0.6, -0.28, 0.7), vec3(0.74, -0.1, 0.3), 0.15, 0.15), 0.25);
  d = smin(d, cap(p, vec3(0.0, 0.25, 1.05), vec3(0.0, -0.34, 1.16), 0.05, 0.085), 0.16);
  float pit = length((q - vec3(0.36 + 0.1 * q.y, 0.0, 1.16)) * vec3(1.0, 0.86, 0.72)) - 0.315;
  float k = 0.16,
    h = clamp(0.5 - 0.5 * (d + pit) / k, 0.0, 1.0);
  d = mix(d, -pit, h) + k * h * (1.0 - h);
  float hollow = length((q - vec3(0.56, -0.78, 0.86)) * vec3(1.3, 0.62, 1.0)) - 0.27;
  h = clamp(0.5 - 0.5 * (d + hollow) / 0.3, 0.0, 1.0);
  d = mix(d, -hollow, h) + 0.3 * h * (1.0 - h);
  d = min(d, 9.0);
  float nose = length((q - vec3(0.055, -0.37, 1.24)) * vec3(1.6, 0.8, 1.0)) - 0.05;
  d = max(d, -nose);
  float gape = 0.012 + 0.075 * smoothstep(8.6, 10.0, uT) * (1.0 - q.x * 1.6),
    m = max(max(abs(p.y + 0.93 + 0.1 * q.x * q.x + 0.012 * sin(p.x * 21.0)) - gape, q.x - 0.47), 0.55 - p.z);
  d = max(d, -m);
  // Skin that has dried on it: folds round the pits and across the brow.
  float fold = 0.5 + 0.5 * sin(length(q.xy - vec2(0.36, 0.0)) * 34.0 + 3.0 * vn(p.xy * 4.0));
  d -= 0.011 * fold * smoothstep(0.95, 0.35, length(q.xy - vec2(0.36, 0.0))) + 0.022 * vn(p.xy * 8.0);
  return d * 0.72;
}
float eyes(vec3 p) {
  p = head(p);
  return length(vec3(abs(p.x) - 0.37, p.y - 0.0, p.z - 0.8)) - 0.17;
}
// Hair, parted and wet, that has never been cut.
float hair(vec3 p) {
  vec3 q = head(p);
  float a = atan(q.x, q.z + 0.2),
    r = length(q.xz + vec2(0.0, 0.2)),
    strand = 0.045 * sin(a * 26.0 + 1.6 * sin(q.y * 1.7 + a * 5.0)) + 0.03 * vn(vec2(a * 16.0, q.y * 1.3));
  float d = length((q - vec3(0.0, 0.3, -0.16)) * vec3(1.0, 0.84, 0.92)) - 1.27 + strand;
  float fall = max(abs(r - 1.16 - 0.1 * sin(a * 7.0) + 0.1 * q.y * q.y * 0.2) - 0.07 + strand, q.y - 0.3);
  d = min(d, fall);
  float part = 0.8 * smoothstep(1.5, 0.55, q.y) + 0.05 * sin(q.y * 6.0);
  d = max(d, min(part - abs(q.x), q.z - 0.05));
  return d * 0.55;
}
// Cords from its scalp into the back of the glass.
float cords(vec3 p) {
  float d = 9.0;
  for (int i = 0; i < 6; i++) {
    float j = float(i) - 2.5;
    vec3 a = vec3(j * 0.5, 3.4, -1.35),
      b = vec3(j * 0.46, 0.93, 0.0);
    d = min(d, cap(p, a, b, 0.02, 0.014));
  }
  return d;
}
float map(vec3 p, bool whole) {
  vec3 h = vec3(abs(p.x), p.yz);
  float d = box(p, vec3(1.78, 1.02, 0.16), 0.1),
    n;
  mat0 = 0;
  d = max(d, -box(p - vec3(0.0, 0.0, -0.17), vec3(1.6, 0.9, 0.06), 0.01));
  n = hand(h);
  if (n < d) {
    d = n;
    mat0 = 1;
  }
  if (whole) {
    n = face(p);
    if (n < d) {
      d = n;
      mat0 = 1;
    }
    n = eyes(p);
    if (n < d) {
      d = n;
      mat0 = 3;
    }
    n = hair(p);
    if (n < d) {
      d = n;
      mat0 = 2;
    }
    n = cap(h, vec3(0.0, 0.2, -2.4), vec3(2.7, -0.9, -2.5), 0.9, 0.55);
    if (n < d) {
      d = n;
      mat0 = 2;
    }
  }
  n = cords(p);
  if (n < d && whole) {
    d = n;
    mat0 = 2;
  }
  return d;
}
void main() {
  vec2 s = (uv * 2.0 - 1.0) * vec2(uAsp, 1.0);
  bool whole = uT >= CUT;
  vec3 ro, at;
  float lens = 2.1;
  if (!whole) {
    float k = smoothstep(0.15, 4.4, uT);
    k = k * k * (3.0 - 2.0 * k);
    ro = mix(vec3(0.0, 0.0, -2.02), vec3(0.0, 0.85, -5.2), k);
    at = mix(vec3(0.0, 0.0, 0.0), vec3(0.0, -0.15, 0.0), k);
  } else {
    float k = smoothstep(CUT, 11.5, uT);
    ro = mix(vec3(0.9, 0.35, 6.6), vec3(0.35, 0.62, 5.5), k);
    at = mix(vec3(0.0, 1.35, -0.6), vec3(0.0, 1.55, -0.6), k);
  }
  vec3 w = normalize(at - ro),
    u = normalize(cross(w, vec3(0, 1, 0))),
    v = cross(u, w),
    rd = normalize(s.x * u + s.y * v + lens * w);
  float t = 0.0,
    d = 0.0;
  int m = 0;
  bool hit = false;
  for (int i = 0; i < 84; i++) {
    d = map(ro + rd * t, whole);
    if (d < 0.0025 * t) {
      hit = true;
      m = mat0;
      break;
    }
    t += d;
    if (t > 14.0) break;
  }
  float on = life(),
    beat = 0.92 + 0.08 * sin(uT * 7.0) * sin(uT * 3.1);
  vec3 c = vec3(0.004, 0.004, 0.007) * (1.0 - 0.5 * length(s)),
    gold = vec3(1.0, 0.5, 0.2),
    p = ro + rd * t;
  if (hit) {
    vec3 n = vec3(0);
    for (int i = 0; i < 4; i++) {
      vec3 e = 0.5773 * (2.0 * vec3(float((i + 3 >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
      n += e * map(p + e * 0.006, whole);
    }
    n = normalize(n);
    // All light comes out of the glass, towards the one who holds it.
    vec3 L = vec3(clamp(p.x, -1.4, 1.4), clamp(p.y, -0.7, 0.7), -0.35) - p;
    float q = dot(L, L);
    L /= sqrt(q);
    float face0 = max(0.0, dot(n, L)),
      in0 = smoothstep(0.12, -0.35, p.z),
      fall = 1.0 / (1.0 + 0.42 * q);
    float rough = vn(p.xy * 7.0 + p.z * 5.0),
      fine = vn(p.xy * 23.0 + p.zx * 19.0);
    vec3 al =
      m == 0
        ? vec3(0.055, 0.05, 0.055)
        : m == 2
          ? vec3(0.05, 0.04, 0.045)
          : vec3(0.36, 0.29, 0.25) * (0.72 + 0.4 * rough) * (0.85 + 0.3 * fine);
    if (m == 3) al = vec3(0.02);
    c = al * gold * face0 * fall * in0 * 3.6 * on * beat;
    c +=
      al *
      vec3(0.1, 0.16, 0.24) *
      (0.16 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.5, 0.75, 0.35))))) *
      0.75 *
      (whole
        ? 1.0
        : 0.55);
    float rim = pow(1.0 - max(0.0, -dot(n, rd)), 3.0);
    c += vec3(0.05, 0.1, 0.16) * rim * 0.55 + gold * rim * in0 * fall * 0.5 * on;
    if (m == 0 && p.z < -0.1 && abs(p.x) < 1.6 && abs(p.y) < 0.9 && n.z < -0.5) {
      vec2 g = vec2(-p.x / 1.6, p.y / 0.9);
      c = texture(uC, g * vec2(min(1.0, 1.7778 / uAsp), min(1.0, uAsp / 1.7778)) * 0.5 + 0.5).rgb * on * 1.1;
    }
    if (m == 3) {
      // it finds him
      float find = smoothstep(7.9, 8.3, uT);
      vec3 to = normalize(
        mix(vec3(0.25 * sin(uT * 0.7), -0.2, 0.25), vec3(-0.95, 1.15, 0.1), find) - vec3(sign(p.x) * 0.43, 2.5, -0.9)
      );
      to.xy *= 0.75;
      to = normalize(to + vec3(0.0, 0.0, 0.9));
      float a = dot(n, to);
      vec3 sd = normalize(cross(vec3(0.0, 1.0, 0.0), to));
      float slit = smoothstep(0.05, 0.1, abs(dot(n, sd)));
      c += vec3(1.0, 0.6, 0.18) * smoothstep(0.84, 0.95, a) * slit * (0.1 + 1.3 * find) * mix(0.55, 1.0, on);
      float sp = pow(max(0.0, dot(reflect(rd, n), normalize(vec3(0.1, -0.8, 0.6)))), 40.0);
      c += gold * sp * 0.5 * on;
    }
    c *= exp(-max(0.0, t - 6.0) * 0.1);
  }
  // What spills round the glass into the dust of the room.
  if (whole) {
    float g = exp(-length((s - vec2(0.0, -0.42)) * vec2(0.55, 1.1)) * 2.1);
    c += gold * g * 0.045 * on * beat;
  }
  // Him: as small as he has always been to it. He pulls himself over the edge, stands, and looks up.
  if (whole) {
    float up = smoothstep(5.9, 7.4, uT);
    vec3 foot = vec3(-0.95, 1.02 - 0.2 * (1.0 - up), 0.08),
      r = foot - ro;
    float z = dot(r, w);
    vec2 a = vec2(dot(r, u), dot(r, v)) / z * lens;
    float px = 2.0 / uRes.y;
    vec2 e = (s - a) / px;
    float cut = dot(vec3(-0.95, 1.02, 0.17) - ro, v) / z * lens;
    if (s.y > cut - px * 0.5) {
      vec2 i = floor(e + 0.5);
      float body = 0.0;
      if (i.y >= 0.0 && i.y < 5.0 && abs(i.x) < 2.0 && !(i.x == 0.0 && i.y < 4.0)) body = 1.0;
      if (i.y >= 5.0 && i.y < 11.0 && abs(i.x) < 2.0) body = 1.0;
      if (i.y >= 11.0 && i.y < 14.0 && abs(i.x - 0.5) < 1.5) body = 1.0;
      if (abs(i.y - 8.0) < 1.0 && i.x > 1.0 && i.x < 7.0) body = 1.0;
      if (body > 0.5) c = vec3(0.01, 0.014, 0.02) + vec3(0.02, 0.05, 0.07) * step(1.0, i.x);
      if (i.y == 12.0 && i.x >= 0.0 && i.x < 3.0) c = vec3(0.35, 2.1, 2.6);
      if (i.y == 8.0 && i.x == 0.0) c = vec3(0.2, 1.2, 1.5);
    }
    c += vec3(0.05, 0.45, 0.6) * 0.5 * up * exp(-length(e - vec2(0.0, 8.0)) * 0.085);
  }
  // Its own lids: between the two views, and the last thing there is.
  float shut = max(smoothstep(4.55, 4.85, uT) * (1.0 - smoothstep(4.95, 5.5, uT)), 0.0),
    y = abs(s.y + 0.1 * s.x * s.x);
  c *= 1.0 - smoothstep(1.0 - shut * 1.15 - 0.05, 1.0 - shut * 1.15 + 0.04, y * 0.9) * step(0.001, shut);
  c *= smoothstep(0.0, 0.25, uT) * (1.0 - smoothstep(11.6, 12.3, uT));
  o = vec4(max(c, 0.0), 1.0);
}
