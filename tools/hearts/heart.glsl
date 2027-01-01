#version 300 es
// The hero's life: a machine heart. Two plates of black steel bolted around a cell of cold light, with the pipes still on.
// uBeat 0..1 swells it, uBreak 0..1 tears it open and puts it out.
precision highp float;
out vec4 o;
uniform vec2 uCell, uAt;
uniform float uBeat, uBreak;
mat2 rot(float a) {
  float c = cos(a),
    s = sin(a);
  return mat2(c, -s, s, c);
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float ball(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba),
    rr = r1 - r2,
    a2 = l2 - rr * rr,
    il2 = 1.0 / l2;
  vec3 pa = p - a;
  float y = dot(pa, ba),
    z = y - l2;
  vec3 xx = pa * l2 - ba * y;
  float x2 = dot(xx, xx),
    y2 = y * y * l2,
    z2 = z * z * l2,
    k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float ring(vec3 p, float R, float r) {
  return length(vec2(length(p.xy) - R, p.z)) - r;
}
float pipe(vec3 p, vec3 a, vec3 b, float r) {
  vec3 d = b - a;
  float l = length(d);
  d /= l;
  vec3 q = p - a;
  float y = clamp(dot(q, d), 0.0, l);
  return length(q - d * y) - r - 0.022 * smoothstep(0.2, 0.6, sin(y * 46.0));
}
// Into the frame of the left or right half.
vec3 side(vec3 p, float e) {
  p.x -= e * (0.035 + 0.03 * uBeat + 0.2 * uBreak);
  p.y += uBreak * (e < 0.0 ? 0.05 : 0.2);
  p.xy = rot(e * -0.3 * uBreak) * p.xy;
  return p;
}
// The seams between plates, 0..1: three gills across the lobe and one down its flank. Light leaks out of them.
float seam(vec3 q, float e) {
  vec2 c = q.xy - vec2(e * 0.4, 0.3);
  float r = length(c * vec2(1.0, 1.15) + vec2(e * 0.34, 0.42)),
    g = 0.0;
  for (int i = 0; i < 3; i++) g = max(g, 1.0 - smoothstep(0.018, 0.05, abs(r - 0.62 - float(i) * 0.135)));
  g *= smoothstep(-0.12, 0.0, c.y + 0.02) * smoothstep(0.33, 0.2, abs(c.x));
  return max(
    g,
    (1.0 - smoothstep(0.014, 0.045, abs(q.x * e - 0.17 + 0.3 * q.y + 0.02 * sin(q.y * 30.0)))) *
      smoothstep(-0.22, -0.32, q.y)
  );
}
// Distance and material: 1 plate, 2 pipe, 3 light, 4 dark inside, 5 bright metal.
vec2 join(vec2 a, vec2 b) {
  return a.x < b.x
    ? a
    : b;
}
vec2 map(vec3 p) {
  float s = 1.0 + 0.055 * uBeat;
  p /= s;
  vec2 d = vec2(9.0, 0.0);
  for (int i = 0; i < 2; i++) {
    float e = i == 0 ? -1.0 : 1.0;
    vec3 q = side(p, e);
    float body = ball(q, vec3(e * 0.37, 0.27, 0.0), vec3(e * 0.03, -0.86, 0.0), 0.47, 0.09),
      zig = 0.06 * (abs(fract(q.y * 2.6) - 0.5) * 4.0 - 1.0);
    body = max(body, -(q.x * e - 0.045 - zig * e * 0.7));
    // Hammered flat into facets, like armour, and cut by its seams.
    body = max(body, dot(q - vec3(e * 0.4, 0.3, 0.0), normalize(vec3(e * 0.35, 0.45, 0.9))) - 0.335);
    body = max(body, dot(q - vec3(e * 0.4, 0.3, 0.0), normalize(vec3(e * 0.95, -0.25, 0.55))) - 0.37);
    body = max(body, dot(q, normalize(vec3(e * 0.25, -0.3, 0.9))) - 0.315);
    body += 0.05 * seam(q, e);
    body = max(body, -(length(q.xy - vec2(0.0, 0.06)) - 0.27));
    d = join(d, vec2(body, 1.0));
    for (int k = 0; k < 3; k++) {
      vec3 b = k == 0 ? vec3(e * 0.66, 0.5, 0.22) : k == 1 ? vec3(e * 0.6, 0.0, 0.25) : vec3(e * 0.22, -0.52, 0.2);
      d = join(d, vec2(length(q - b) - 0.055, 5.0));
    }
    // Thorns along the outer edge, and a blade under the point.
    d = join(d, vec2(ball(q, vec3(e * 0.72, 0.4, 0.0), vec3(e * 1.0, 0.66, -0.02), 0.11, 0.012), 5.0));
    d = join(d, vec2(ball(q, vec3(e * 0.7, 0.08, 0.0), vec3(e * 0.99, 0.13, -0.02), 0.1, 0.012), 5.0));
    d = join(d, vec2(ball(q, vec3(e * 0.52, -0.24, 0.0), vec3(e * 0.76, -0.32, -0.02), 0.09, 0.012), 5.0));
    d = join(d, vec2(ball(q, vec3(e * 0.06, -0.72, 0.0), vec3(e * 0.03, -1.08, 0.0), 0.09, 0.01), 5.0));
    // A claw at the bottom of each half holds the cell in.
    d = join(d, vec2(ball(q, vec3(e * 0.42, -0.22, 0.36), vec3(e * 0.13, -0.28, 0.42), 0.075, 0.03), 5.0));
  }
  float fall = uBreak * 0.3;
  vec3 c = p - vec3(0.0, 0.06 - fall * 0.1, 0.3);
  d = join(d, vec2(ring(c, 0.25, 0.055), uBreak > 0.5 ? 1.0 : 5.0));
  d = join(d, vec2(length(vec3(c.xy, c.z * 1.6 + 0.02)) - 0.2 * (1.0 - 0.35 * uBreak), 3.0));
  float bars = max(abs(abs(c.x) - 0.085) - 0.018, max(length(c.xy) - 0.24, abs(c.z - 0.1) - 0.05));
  if (uBreak < 0.6) d = join(d, vec2(bars, 5.0));
  d = join(d, vec2(ball(p, vec3(0.0, 0.2, -0.06), vec3(0.0, -0.7, -0.06), 0.3, 0.05), 4.0));
  vec3 u = p;
  u.y -= uBreak * 0.03;
  d = join(d, vec2(pipe(u, vec3(-0.16, 0.55, -0.05), vec3(-0.2, 1.02, -0.05), 0.115), 2.0));
  d = join(d, vec2(pipe(u, vec3(-0.2, 0.98, -0.05), vec3(0.3, 1.06 - 0.1 * uBreak, -0.05), 0.1), 2.0));
  d = join(d, vec2(pipe(u, vec3(0.42, 0.6, -0.02), vec3(0.62, 1.0, -0.02), 0.09), 2.0));
  d = join(d, vec2(pipe(u, vec3(-0.52, 0.55, 0.0), vec3(-0.74, 0.86, 0.0), 0.075), 2.0));
  d.x *= s * 0.8;
  return d;
}
vec3 nor(vec3 p) {
  vec2 e = vec2(0.004, 0.0);
  return normalize(
    vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)
  );
}
void main() {
  vec4 sum = vec4(0.0);
  const int A = 4;
  for (int i = 0; i < A * A; i++) {
    vec2 f = (floor(gl_FragCoord.xy - uAt) + (vec2(i % A, i / A) + 0.5) / float(A)) / uCell;
    vec2 v = (f - 0.5) * 2.0;
    v.x *= uCell.x / uCell.y;
    v *= 1.22;
    v.y += 0.04;
    vec3 p = vec3(v, 2.0),
      r = vec3(0.0, 0.0, -1.0);
    p.xz = rot(-0.22) * p.xz;
    r.xz = rot(-0.22) * r.xz;
    p.yz = rot(0.1) * p.yz;
    r.yz = rot(0.1) * r.yz;
    float t = 0.0,
      m = 0.0,
      near = 9.0;
    for (int k = 0; k < 110; k++) {
      vec2 d = map(p + r * t);
      near = min(near, d.x);
      if (d.x < 0.002) {
        m = d.y;
        break;
      }
      t += d.x;
      if (t > 4.0) break;
    }
    float live = 1.0 - uBreak;
    live *= live;
    vec3 cy = vec3(0.16, 0.78, 1.0),
      c = vec3(0.0);
    float a = 0.0;
    if (m > 0.0) {
      a = 1.0;
      vec3 q = p + r * t,
        n = nor(q),
        V = -r;
      float ao = 1.0;
      for (int k = 1; k < 5; k++) {
        float h = float(k) * 0.06;
        ao -= (h - map(q + n * h).x) * 1.5 / float(k);
      }
      ao = clamp(ao, 0.1, 1.0);
      vec3 base =
        m < 1.5
          ? vec3(0.032, 0.042, 0.058)
          : m < 2.5
            ? vec3(0.03, 0.032, 0.042)
            : m < 4.5
              ? vec3(0.012)
              : vec3(0.13, 0.155, 0.19);
      vec3 L = normalize(vec3(-0.55, 0.8, 0.62)),
        R = normalize(vec3(0.9, -0.1, 0.25));
      vec3 H = normalize(L + V);
      c =
        base * (0.35 + 1.9 * max(dot(n, L), 0.0)) * ao +
        vec3(0.75, 0.9, 1.0) * pow(max(dot(n, H), 0.0), 40.0) * (m < 4.5 ? 0.5 : 1.0) * ao * (1.0 - 0.55 * uBreak) +
        vec3(0.85, 0.1, 0.22) * pow(max(dot(n, R), 0.0), 2.0) * 0.34 * ao +
        vec3(0.2, 0.36, 0.46) * pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.4;
      if (m < 1.5) {
        float e = side(q, -1.0).x < 0.0 && q.x < 0.0 ? -1.0 : 1.0;
        c += cy * seam(side(q / (1.0 + 0.055 * uBeat), e), e) * live * (0.55 + 0.8 * uBeat);
      }
      vec3 g = q - vec3(0.0, 0.06, 0.42);
      c += cy * live * (0.1 + 0.16 * uBeat) / (0.06 + dot(g, g) * 2.6) * ao * (m < 4.5 && m > 3.5 ? 2.2 : 0.42);
      if (m > 2.5 && m < 3.5) {
        float e = max(dot(n, V), 0.0);
        c =
          mix(cy * (1.1 + 0.9 * uBeat), vec3(0.95, 1.0, 1.0), pow(e, 5.0) * (0.65 + 0.35 * uBeat)) * live +
          vec3(0.045, 0.05, 0.06) * (1.0 - live) * (1.0 + 2.0 * e);
      }
      c = pow(clamp(c, 0.0, 1.0), vec3(0.4545 * 1.12));
    }
    sum += vec4(c * a, a);
  }
  o = sum / float(A * A);
  if (o.a > 0.42) o = vec4(o.rgb / o.a, 1.0);
  else o = vec4(0.0);
}
