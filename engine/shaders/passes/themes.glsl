// What the field becomes in each part of the hunt. A rule for every theme: where the nearest line of it is, and the points slide there. 1 eyes that open and look at him, 2 a choir: its tones sort the points into figures, 3 burnt ground that still smoulders in its cracks, 4 a mouth: ring after ring of teeth.
uniform vec4 uOld, uNew;
/* which theme, where it began x, z, seconds since */
uniform sampler2D uWorn;
/* what has been trodden down */
uniform vec4 uTune;
/* the figure of the music: which, which before, seconds since it changed, how hard it was struck just now */
uniform float uBeat; /* hoofbeats: how hard the ground jumps just now */
struct Form {
  vec2 to;
  /* to the nearest line */
  float on;
  /* how surely a point belongs to it */
  float lift;
  float blade;
  /* how tall it stands up */
  vec2 lean;
  vec3 tint;
};
void nearer(inout float best, inout vec2 to, float d, vec2 t) {
  if (d < best) {
    best = d;
    to = t;
  }
}
void arc(vec2 q, float r, inout float best, inout vec2 to) {
  float L = length(q) + 0.01;
  nearer(best, to, abs(L - r), q / L * (r - L));
}
// Their lids. The great one among them is drawn by itself, in great.vert.glsl.
float shut1(float t, float at, float hold) {
  return smoothstep(at - 0.11, at, t) * (1.0 - smoothstep(at + hold, at + hold + 0.26, t));
}
float lids(float t, float seed) {
  return 1.0 - shut1(mod(t + seed * 9.0, 7.0 + 4.0 * seed), 3.0, 0.05);
}
Form eyes(vec2 p, float t, float T, vec2 hero) {
  /* t: since it came to this point, T: since it began, so that a lid closes as one */
  const vec2 CELL = vec2(560.0, 350.0);
  vec2 g = p / CELL;
  float row = floor(g.y + 0.5);
  g.x += 0.5 * mod(row, 2.0);
  float col = floor(g.x + 0.5);
  if (row == 0.0 && col == 0.0) return Form(vec2(0.0), 0.0, 0.0, 0.0, vec2(0.0), vec3(1.0));
  vec2 id = vec2(col, row),
    mid = vec2(col - 0.5 * mod(row, 2.0), row) * CELL;
  float seed = h21(id + 3.7),
    big = 0.6 + 0.35 * seed;
  mid += (vec2(h21(id + 9.1), h21(id + 5.3)) - 0.5) * 50.0;
  vec2 q = (p - mid) / big,
    look = hero - mid;
  float L = length(look) + 0.01;
  look = look / L * min(80.0, L * 0.5) * vec2(1.0, 0.5);
  float late = 1.3 * seed,
    open = smoothstep(0.5 + late, 1.5 + late, t) * lids(T - late, seed),
    a = 172.0,
    u = q.x / a,
    lid = 1.0 - u * u,
    b = mix(3.0, 86.0, open);
  float best = 1e5;
  vec2 to = vec2(0.0);
  if (abs(u) < 1.0) {
    float e = b * lid * (q.y < 0.0 ? -1.0 : 0.82);
    nearer(best, to, abs(q.y - e), vec2(0.0, e - q.y));
    // Folds of skin round it, each looser than the one before.
    for (int i = 1; i < 4; i++) {
      float f = float(i),
        y =
          (q.y < 0.0
            ? -1.0
            : 0.82) *
          (b * lid + sqrt(lid) * (13.0 * f + 5.0 * vn(vec2(q.x * 0.03, f + seed * 9.0))) * (0.35 + 0.65 * open));
      if (h21(vec2(floor(q.x / 58.0), f + seed)) > 0.22 * f)
        nearer(best, to, abs(q.y - y) + 1.0 + f, vec2(0.0, y - q.y));
    }
  }
  vec2 w = q - look;
  float r = length(w),
    in1 = b * lid - abs(q.y) * (q.y < 0.0 ? 1.0 : 1.22);
  if (abs(u) < 1.0 && in1 > 2.0) {
    arc(w, 64.0, best, to);
    vec2 s = w / vec2(0.3, 1.0);
    float S = length(s);
    if (S < 44.0 && S > 30.0) nearer(best, to, abs(S - 37.0) * 0.5, (s / S * 37.0 - s) * vec2(0.3, 1.0));
    if (r < 62.0 && S > 38.0) {
      float n = 34.0,
        an = atan(w.y, w.x) / 6.2831853 * n,
        c = floor(an + 0.5) / n * 6.2831853;
      vec2 dir = vec2(cos(c), sin(c));
      float own = h11(floor(an + 0.5) + seed * 50.0);
      if (r > 22.0 + 14.0 * own && r < 46.0 + 18.0 * own)
        nearer(best, to, abs(w.x * dir.y - w.y * dir.x) + 1.0, dir * dot(w, dir) - w);
    }
    if (S < 34.0) best = 1e4;
  }
  Form f;
  f.on = smoothstep(8.0, 2.0, best) * (abs(u) < 1.0 && r < 66.0 ? 1.15 : 0.9);
  f.to = to * big;
  f.lift = abs(u) < 1.0 ? 5.0 * open * max(0.0, 1.0 - r / 70.0) : 0.0;
  f.blade = 0.0;
  f.lean = vec2(0.0);
  f.tint = vec3(0.86, 0.78, 0.6);
  return f;
}
float tone2(vec2 q, vec2 n, out vec2 g) {
  vec2 a = q * n.x,
    b = q * n.y;
  g = vec2(
    -n.x * sin(a.x) * cos(b.y) + n.y * sin(b.x) * cos(a.y),
    -n.y * cos(a.x) * sin(b.y) + n.x * cos(b.x) * sin(a.y)
  );
  return cos(a.x) * cos(b.y) - cos(b.x) * cos(a.y);
}
// Eight figures, one for every two bars of the tune. Where the plate stands still, the points come to rest.
vec2 note(float i) {
  return i < 1.0
    ? vec2(1.0, 2.0)
    : i < 2.0
      ? vec2(1.0, 3.0)
      : i < 3.0
        ? vec2(2.0, 3.0)
        : i < 4.0
          ? vec2(1.0, 4.0)
          : i < 5.0
            ? vec2(3.0, 4.0)
            : i < 6.0
              ? vec2(2.0, 5.0)
              : i < 7.0
                ? vec2(1.0, 5.0)
                : vec2(3.0, 5.0);
}
vec2 still(vec2 q, vec2 n) {
  vec2 g,
    s = vec2(0.0);
  for (int k = 0; k < 3; k++) {
    float v = tone2(q + s, n, g);
    s -= clamp(v / (dot(g, g) + 0.06), -0.5, 0.5) * g;
  }
  return s;
}
Form choir(vec2 p) {
  const float L = 0.0165;
  vec2 q = p * L,
    n = note(uTune.x),
    g,
    s = still(q, n);
  float k = smoothstep(0.0, 0.42, uTune.z),
    hit = uTune.w;
  if (k < 1.0) s = mix(still(q, note(uTune.y)), s, k);
  Form f;
  f.to = s / L;
  f.on = smoothstep(40.0, 8.0, length(f.to)) * (0.8 + 0.75 * hit);
  /* a blow shakes the plate, and the lines tremble */
  f.to +=
    hit * 3.2 * vec2(sin(uT * 61.0 + p.y), cos(uT * 57.0 + p.x)) +
    (1.0 - k) * k * 26.0 * vec2(sin(p.y * 0.2), cos(p.x * 0.2));
  float v = tone2(q, n, g);
  f.lift = v * v * hit * 7.0;
  f.blade = 0.0;
  f.lean = vec2(0.0);
  f.tint = vec3(0.62, 0.54, 0.95) * (1.0 + 0.5 * hit);
  return f;
}
// Burnt ground. It has cracked into plates, and deep in the cracks it still smoulders, here more, there less, as if something breathed on it. Where somebody treads, it wakes for a moment. Now and then an ember lets go and drifts off, low.
Form herd(vec2 p, float t) {
  vec2 g = p / 92.0,
    c = floor(g),
    a = vec2(0.0),
    b = vec2(0.0);
  float d1 = 9.0,
    d2 = 9.0;
  for (int i = 0; i < 9; i++) {
    vec2 o = c + vec2(i % 3 - 1, i / 3 - 1),
      q = o + 0.5 + 0.78 * (vec2(h21(o + 3.1), h21(o + 8.7)) - 0.5) - g;
    float d = dot(q, q);
    if (d < d1) {
      d2 = d1;
      b = a;
      d1 = d;
      a = q;
    } else if (d < d2) {
      d2 = d;
      b = q;
    }
  }
  vec2 w = b - a;
  float L = length(w) + 0.001;
  w /= L;
  float e = dot((a + b) * 0.5, w) * 92.0,
    low = texture(uWorn, clamp((p / uAt.z - uAt.xy) / uSize, 0.004, 0.996)).r,
    breath = 0.5 + 0.5 * sin(uNew.w * 0.55 + vn(p * 0.006) * 9.0),
    hot = smoothstep(0.35, 0.8, vn(p * 0.011 + 2.0)) * (0.35 + 0.65 * breath),
    own = h21(floor(p / 3.0) + 0.5);
  Form f;
  f.to = w * e + (vec2(h21(p + 1.0), h21(p + 2.0)) - 0.5) * 3.0;
  f.on = smoothstep(11.0, 2.0, e) * (0.28 + 0.75 * hot + 0.7 * min(1.0, low * 1.4) * own) * smoothstep(0.2, 1.8, t);
  f.blade = 0.0;
  f.lean = vec2(0.0);
  f.lift = uBeat * 6.0 * own;
  f.tint = mix(vec3(0.34, 0.13, 0.09), vec3(1.0, 0.42, 0.16), clamp(hot + low * 0.5, 0.0, 1.0));
  if (own > 0.982 && t > 1.5) {
    float k = fract(uNew.w * (0.16 + 0.12 * h21(p + 9.0)) + h21(p + 6.0));
    f.to = vec2(sin(k * 7.0 + own * 99.0) * 9.0 + k * 16.0, -k * 12.0);
    f.lift = k * 34.0;
    f.on = 1.1 * sin(k * 3.14159) * sin(k * 3.14159);
    f.tint = vec3(1.0, 0.48, 0.18);
  }
  return f;
}
Form maw(vec2 p, float t) {
  float r = length(p) + 0.01,
    an = atan(p.y, p.x),
    shut = smoothstep(0.4, 2.8, t);
  float best = 1e5,
    tip = 0.0,
    edge = 0.0;
  vec2 to = vec2(0.0),
    o = p / r;
  float j0 = floor((r - 60.0) / 118.0 + 0.5);
  for (float j = max(0.0, j0 - 1.0); j <= j0 + 1.0; j++) {
    float R = 70.0 + j * 118.0,
      n = floor(R * 6.2831853 / 58.0),
      turn = (mod(j, 2.0) < 0.5 ? 1.0 : -1.0) * (1.1 * exp(-t * 1.1)) + j * 1.7,
      s = (an + turn) / 6.2831853 * n,
      c = fract(s) - 0.5,
      own = h21(vec2(floor(s), j)),
      len = (62.0 + 46.0 * own) * shut;
    // A tooth stands in its ring and bends towards the middle. Some are broken, some are missing. They are made of points all through, brighter towards the tip.
    float W = R * 6.2831853 / n,
      y = R - r,
      h = clamp(y / max(len, 1.0), 0.0, 1.0),
      x = c * W - (own - 0.5) * 16.0 * h * h,
      half1 = (1.0 - h * 0.95) * W * 0.34;
    if (own < 0.1 || y < -5.0 || y > len + 6.0) continue;
    float d = max(abs(x) - half1, 0.0) + max(-y, 0.0) + max(y - len, 0.0);
    if (d < best) {
      best = d;
      vec2 T = vec2(-o.y, o.x);
      to = T * (clamp(x, -half1, half1) - x);
      tip = h;
      edge = smoothstep(half1 * 0.35, half1, abs(x));
    }
  }
  Form f;
  f.to = to;
  f.on = smoothstep(7.0, 1.0, best) * (0.24 + 0.95 * tip + 1.0 * edge) * 1.25;
  f.lift = min(1.0, f.on) * (3.0 + 13.0 * tip) * shut;
  f.blade = 0.0;
  f.lean = vec2(0.0);
  f.tint = vec3(0.8, 0.5, 0.34);
  return f;
}
Form none() {
  return Form(vec2(0.0), 0.0, 0.0, 0.0, vec2(0.0), vec3(1.0));
}

Form theme(vec4 k, float T, vec2 p, vec2 hero) {
  vec2 q = p - k.yz;
  float t = k.w;
  Form f = none();
  if (k.x < 0.5 || t <= 0.0) return f;
  if (k.x < 1.5) f = eyes(q, t, T, hero - k.yz);
  else if (k.x < 2.5) f = choir(q);
  else if (k.x < 3.5) f = herd(p, t);
  else f = maw(q, t);
  return f;
}
// What begins runs out over the field from where he stood, and what was there before gives way to it.
Form become(vec2 p, vec2 hero) {
  float s = uNew.w - length(p - uNew.yz) / 230.0,
    k = uNew.w < 0.0 ? 0.0 : smoothstep(0.0, 1.3, s);
  vec4 n = uNew;
  n.w = max(0.0, s);
  Form a = none(),
    b = none();
  if (k < 1.0) a = theme(uOld, uOld.w, p, hero);
  if (k > 0.0) b = theme(n, uNew.w, p, hero);
  return Form(
    mix(a.to, b.to, k),
    mix(a.on, b.on, k),
    mix(a.lift, b.lift, k),
    mix(a.blade, b.blade, k),
    mix(a.lean, b.lean, k),
    mix(a.tint, b.tint, k)
  );
}
