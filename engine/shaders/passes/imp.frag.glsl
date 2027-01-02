// kind 0 gnaw, 1 stilt, 2 ram, 3 bolt, 4 a point of light, 5 shadow, 6 a great eye, 7 knot. Pale bone, black flesh, and rose only where and when it can hurt.
// B.z: how settled it is. 1 is a body; below that it is still points of the field.
in vec2 vP;
vec2 p;
flat in vec4 A, B, C, D;
out vec4 o;
uniform sampler2D uHerd, uDots;
uniform vec3 uRose;
uniform float uT, uCell;
uniform vec2 uGrid, uRes;
/* his grid: cells across and up, for the whole picture. One point for each of them, or they look finer than he is. */
const float CRISP = 0.4; /* how far an edge is whole cells */
float ell(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float bone(vec2 q, vec2 a, vec2 b, float r, float s) {
  vec2 d = b - a;
  float h = clamp(dot(q - a, d) / dot(d, d), 0.0, 1.0);
  return length(q - a - d * h) - mix(r, s, h);
}
vec3 col;
float cov;
float px;
float whole(float d) {
  return mix(clamp(0.5 - d / px, 0.0, 1.0), step(d, 0.08 * px), CRISP);
}
void lay(float d, vec3 c) {
  float k = whole(d);
  col = mix(col, c, k);
  cov = max(cov, k);
}
void body(float d, vec3 c) {
  float k = whole(d - 0.6);
  col = mix(col, vec3(0.004, 0.004, 0.006), k);
  cov = max(cov, k);
  lay(d, c);
}
vec3 pale(float l) {
  l = clamp(l, 0.0, 1.0);
  l = mix(l, floor(l * 6.0 + 0.5) / 6.0, 0.7);
  return mix(vec3(0.03, 0.012, 0.018), vec3(0.92, 0.9, 0.86), l * l * (1.6 - 0.6 * l));
}
void being() {
  int k = int(A.w + 0.5);
  col = vec3(0);
  cov = 0.0;
  px = max(uCell / A.z, 0.05);
  float run = B.x,
    act = B.y,
    rise = B.z,
    hot = C.y;
  vec2 c0 = gl_FragCoord.xy / uRes * uGrid,
    d0 = (floor(c0) + 0.5 - c0) / uGrid * uRes,
    q = p + dFdx(p) * d0.x + dFdy(p) * d0.y;
  if (k == 5) {
    float d = length(q);
    o = vec4(0.0, 0.0, 0.0, smoothstep(1.05, 0.35, d) * B.x);
    return;
  }
  if (k == 6) {
    vec2 w = q;
    float d = length(w),
      e = B.x;
    vec2 q = vec2(w.x, w.y / max(0.08, e));
    float lid = length(q) - 2.2;
    vec3 c = uRose * (exp(-d * d * 0.35) * 1.6 + exp(-d * 1.1) * 0.35) * e;
    c += vec3(1.0, 0.8, 0.85) * smoothstep(0.3, -0.6, lid) * 1.2 * e;
    c *= 1.0 - 0.92 * smoothstep(0.55, 0.35, abs(w.x) * 1.6) * smoothstep(0.2, -0.4, lid);
    o = vec4(c * smoothstep(5.0, 3.5, d), 0.0);
    return;
  }
  if (k == 4) {
    float d = length(q * vec2(0.55, 1.6));
    o = vec4(mix(vec3(0.9, 0.92, 1.0), uRose, hot) * smoothstep(1.5, 0.2, d) * B.x, 0.0);
    return;
  }
  if (k == 3) {
    if (B.x > 0.5) {
      // What a spitter throws: a heavy drop with a tail that grows thin behind it.
      float back = clamp((3.5 - q.x) / 13.5, 0.0, 1.0),
        r = length(vec2(max(0.0, q.x - 3.5), q.y)),
        w = mix(3.0, 0.3, back),
        d = r - w * (1.0 + 0.16 * sin(q.x * 1.6 + uT * 38.0) * back);
      vec3 c = uRose * exp(-max(d, 0.0) * 0.75) * 0.7 * (1.0 - back);
      c = mix(c, uRose * 1.9 * (1.0 - 0.5 * back), clamp(0.5 - d / px, 0.0, 1.0));
      c = mix(c, vec3(1.0, 0.9, 0.93) * 1.6, clamp(0.5 - (d + 1.5) / px, 0.0, 1.0));
      float in1 = smoothstep(7.0, 4.0, length(vec2(max(0.0, q.x - 3.5) * 0.95, q.y)));
      o = vec4(c * in1, clamp(0.5 - d / px, 0.0, 1.0));
      return;
    }
    float d = ell(q, vec2(7.0, 2.9)),
      e = ell(q - vec2(2.0, 0.0), vec2(3.6, 1.5));
    vec3 c = uRose * exp(-max(d, 0.0) * 0.6) * 0.5;
    c = mix(c, uRose * 1.9, clamp(0.5 - d / px, 0.0, 1.0));
    c = mix(c, vec3(1.0, 0.9, 0.93) * 1.6, clamp(0.5 - e / px, 0.0, 1.0));
    float s = clamp(0.5 - d / px, 0.0, 1.0);
    o = vec4(c * smoothstep(7.0, 3.5, abs(q.y)) * smoothstep(11.0, 7.0, abs(q.x)), s);
    return;
  }
  if (k >= 9) {
    // What the field makes of itself. A body nobody can see, and the field's own points hung on it. B: where it is in its drift, how far it strikes, how much of it is there, light of a hit. C: which way it looks, how hot, how far it has fallen apart.
    // C.z below 0: so much of it is under the field.
    if (p.y < -C.z) discard;
    float apart = max(0.0, C.z);
    bool few = k == 9 || k == 13;
    float Z = k >= 14 ? 84.0 : few ? 56.0 : 104.0,
      g = px * (k >= 14 ? 1.0 : k == 9 ? 1.3 : k == 10 ? 1.5 : few ? 2.35 : 2.7),
      high = k >= 14 ? 42.0 : k == 9 ? 30.0 : k == 10 ? 78.0 : few ? 38.0 : 72.0,
      n =
        B.y <= 0.0
          ? floor(fract(run) * 8.0)
          : B.y < 0.999
            ? 8.0 + floor(B.y * 4.0)
            : 12.0 + mod(floor(run * 8.0), 4.0);
    vec2 P = p,
      c = floor(vec2(P.x / g + 0.5 * mod(floor(P.y / g), 2.0), P.y / g));
    vec2 mid = vec2((c.x + 0.5 - 0.5 * mod(c.y, 2.0)) * g, (c.y + 0.5) * g);
    float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453),
      hc = fract(sin(c.x * 91.7) * 43758.5453),
      fall = apart * apart * high * (0.7 + 1.1 * hc),
      front = rise * 1.35 - 0.18 * h;
    #define AT(v)                                                                                                          \
  ((vec2(mod(n, 4.0) + float((k - 9) & 1) * 4.0, floor(n * 0.25) + float(k - 9 >> 1) * 4.0) +                          \
    vec2(((v).x * C.x + Z * 0.5) / Z, 1.0 - ((v).y + Z * 0.13) / Z)) *                                                 \
    vec2(0.125, 1.0 / 16.0))
    #define IN(v) (abs((v).x) < Z * 0.49 && (v).y > -Z * 0.12 && (v).y < Z * 0.86)
    vec2 m = mid + vec2(0.0, fall),
      b = P;
    vec4 t = IN(m) ? textureLod(uDots, AT(m), 0.0) : vec4(0.0),
      s0 = IN(b) ? textureLod(uDots, AT(b), 0.0) : vec4(0.0);
    float up = clamp(mid.y / high, 0.0, 1.0),
      there = step(up, front),
      part = floor(t.g * 4.0 + 0.5),
      l = t.r,
      d = length(P - mid) / px;
    float solid =
      step(0.5, s0.a) *
      smoothstep(0.0, 0.12, front - clamp(P.y / high, 0.0, 1.0)) *
      (1.0 - smoothstep(0.0, 0.25, apart)); // Towards the ground there is less and less of it, until it is the field again.
    float hem = smoothstep(-0.05, 0.5, up + 0.22 * h);
    if (k == 12) hem = max(hem, 0.75);
    if (k == 9) hem = 1.0;
    if (k == 10) hem = smoothstep(-0.28, 0.3, up + 0.25 * (h - 0.5) + 0.05 * sin(uT * 3.0 + mid.x * 0.3));
    vec3 c0 = vec3(0.0035, 0.0035, 0.006),
      pc =
        vec3(0.6, 0.66, 0.88) *
        (0.04 + 1.5 * l * l * l) *
        mix(0.35, 1.0, hem) *
        (k == 12
          ? 0.55 + 0.25 * sin(mid.x * 0.55 + mid.y * 0.3) * sin(mid.y * 0.8)
          : 1.0);
    float R = mix(0.34, 1.02, smoothstep(0.1, 0.8, l)),
      lit = step(0.5, t.a) * there * step(h * 0.8, hem);
    solid *=
      smoothstep(0.0, 0.5, clamp(P.y / high, 0.0, 1.0) + (k == 12 || k == 9 ? 0.5 : 0.0)) * (k == 10 ? 0.55 : 1.0);
    if (part == 2.0 && k == 12) lit = 0.0;
    if (part == 2.0 && k == 10) {
      pc = mix(vec3(0.5, 0.42, 0.95), vec3(1.0, 0.93, 1.0), l * fract(h * 7.0 + uT * 1.7)) * 1.15;
    } else if (part == 2.0 && k < 12) {
      pc = uRose * 1.7;
      lit *= step(0.02, hot) * step(h, hot * 0.9);
      R = 0.8;
    }
    if (part == 3.0) {
      pc = mix(pc * 1.3 + 0.05, uRose * 2.2, hot);
      R = 0.95;
    }
    if (part == 4.0) {
      pc = vec3(0.8, 0.95, 1.0) * (1.5 + 0.9 * sin(run * 37.7)) * (k == 10 ? 0.16 + 1.25 * C.w : 1.0);
      R = 1.05; /* C.w: how open the light in its chest lies */
    }
    if (k == 10 && part == 1.0) {
      float w = fract(sin(dot(c + vec2(0.0, -floor(uT * 5.0 + h * 0.3)), vec2(39.34, 11.13))) * 24634.63); // The field's points go on drifting up inside it.
      pc += vec3(0.55, 0.62, 0.9) * smoothstep(0.955, 0.99, w) * 0.9;
      R = max(R, 0.8 * step(0.96, w));
    }
    if (k == 9 && part != 3.0) pc *= C.w * mix(0.22, 1.15, smoothstep(0.05, 0.75, up));
    if (k >= 14) {
      // The hunter: black as glass. The field's points run along its nerves, and rose is what it opens. Four looks at every cell, or the thin light along its edges breaks into crumbs.
      float sum = 0.0,
        on = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 e = m + (vec2(float(i & 1), float(i >> 1)) - 0.5) * g * 0.55;
        vec4 u = IN(e) ? textureLod(uDots, AT(e), 0.0) : vec4(0.0);
        if (u.a > 0.5) {
          sum += u.r;
          on += 1.0;
          if (t.a < 0.5) t = u;
        }
      }
      l = sum / max(on, 1.0);
      t.a = step(1.5, on);
      part = floor(t.g * 4.0 + 0.5);
      solid = t.a * step(h * 0.25, front) * (1.0 - smoothstep(0.0, 0.25, apart));
      c0 = vec3(0.003, 0.0016, 0.0016);
      R = 1.1;
      lit = step(0.5, t.a) * there;
      // Its light is the mouth's own: dried blood in the dark of it, rust along the edge that looks up. Only the edge is clear, the rest is nearly nothing.
      vec3 blood = vec3(0.052, 0.011, 0.01),
        rust = vec3(0.52, 0.225, 0.135);
      float own = 0.82 + 0.36 * fract(C.w * 7.3);
      vec2 over = m + vec2(-0.3 * C.x, 1.0) * g;
      float edge = 1.0 - step(0.5, textureLod(uDots, AT(over), 0.0).a);
      pc = blood * (0.06 + 0.9 * floor(pow(l, 1.6) * 6.0 + 0.5) / 6.0) + rust * 0.42 * smoothstep(0.74, 1.0, l);
      if (part == 1.0)
        pc =
          max(pc, rust * edge * (0.3 + 0.55 * l)) *
          own *
          (1.0 + 0.9 * smoothstep(0.72, 0.96, fract(t.b * 2.2 - run * 1.5)));
      // Before it goes, the edge turns to the colour of what will hurt; then the blade and the wound have it alone. Afterwards the wound still glimmers, and that is where to shoot.
      float wound = max(hot, 0.34 * step(0.5, B.y));
      if (part == 1.0 && B.y < 0.5) pc = mix(pc, uRose * 1.25 * (edge * 0.8 + l * 0.35), hot * 0.8);
      if (part == 3.0) pc = mix(pc * 0.9 + rust * 0.12, uRose * (1.1 + 1.3 * l), hot);
      if (part == 2.0) {
        // The thin skin of its throat: what it will spit climbs there, from the sack to the mouth.
        float at = t.b - mix(-0.25, 1.05, smoothstep(0.15, 1.0, hot));
        pc = mix(blood * (0.3 + 1.2 * l), uRose * 2.3, exp(-at * at * 42.0) * step(0.02, hot));
      }
      if (part == 4.0)
        pc = mix(uRose * 2.4, vec3(1.0, 0.72, 0.78) * 2.2, step(0.62, fract(h * 5.0 + uT * 3.0)) * hot) * wound;
    }
    // What is still on its way climbs out of the ground towards its place.
    if (there < 0.5 && rise > 0.01 && apart < 0.01) {
      float w = fract(sin(dot(vec2(c.x, c.y - floor(uT * 22.0)), vec2(39.34, 11.13))) * 24634.63);
      lit = step(0.8, w) * step(0.5, t.a) * step(up, front + 0.5);
      pc = vec3(0.55, 0.58, 0.72) * 0.35;
      R = 0.6;
    }
    pc += (k >= 14 ? vec3(1.0, 0.52, 0.34) * (0.1 + 0.9 * l) : vec3(0.8, 0.9, 1.0)) * B.w * 0.8 * step(0.5, t.a);
    float a = lit * clamp(R + 0.5 - d, 0.0, 1.0) * (1.0 - 0.6 * apart);
    o = vec4(c0 * solid * 0.93 * (1.0 - a) + pc * a, max(solid * 0.93, a));
    if (o.a < 0.01) discard;
    return;
  }
  float tall = k == 0 ? 22.0 : k == 1 ? 42.0 : k == 2 ? 30.0 : k == 8 ? 60.0 : 44.0,
    loose = 1.0 - rise;
  // Not settled yet: it is put together out of points of the field. They climb from the ground up, grow, and close into a body; coming apart goes the other way.
  float grain = k == 2 || k >= 7 ? 3.1 : 2.5,
    dots = 1.0;
  if (loose > 0.01) {
    vec2 P = q,
      cell = floor(P / grain);
    float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453),
      up = clamp(P.y / tall, 0.0, 1.0),
      here = smoothstep(0.0, 0.22, rise * 1.3 - up * 0.72 - h * 0.3);
    vec2 mid = (cell + 0.5) * grain;
    mid.y -= (1.0 - here) * 3.0;
    float R = grain * mix(0.2, 0.8, smoothstep(0.35, 1.0, rise)) * here,
      d = length(P - mid);
    dots = whole(d - R) * here;
    dots = mix(dots, 1.0, smoothstep(0.16, 0.0, loose));
    if (loose > 0.34) q = (cell + 0.5) * grain;
  }
  float s = abs(q.x),
    sg = q.x < 0.0 ? -1.0 : 1.0;
  vec3 dark = vec3(0.034, 0.014, 0.02);
  if (k == 0) {
    float up = C.z,
      st = sin(run * 6.283 + (sg > 0.0 ? 0.0 : 3.14159)),
      bob = abs(cos(run * 6.283)) * 1.3;
    q.y /= 1.0 - 0.26 * act * (1.0 - up);
    q.y -= bob * 0.4;
    s = abs(q.x);
    vec2 z = vec2(s, q.y);
    // A long horned skull carried low between arms that are far too long. Its brow is the widest, its eyes are slits, and there is no jaw until it opens.
    vec2 el = mix(vec2(9.2 + st * 0.8, 11.2 + st * 1.6), vec2(10.0, 15.0), up),
      ha = mix(vec2(11.4 - st * 2.4, 0.2 + max(0.0, st) * 3.4), vec2(6.0, -1.5), up);
    body(bone(z, vec2(2.6, 9.6), el, 1.35, 0.8), pale(0.2));
    body(bone(z, el, ha, 0.85, 0.45), pale(0.34));
    lay(bone(z, ha, ha + vec2(1.7, -1.0), 0.5, 0.1), pale(0.75));
    lay(bone(z, ha, ha + vec2(-1.2, -1.3), 0.5, 0.1), pale(0.75));
    body(ell(q - vec2(0.0, 11.0), vec2(4.6, 4.4)), dark);
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      lay(bone(z, vec2(0.6 + f * 1.5, 14.6 - f * 0.7), vec2(1.2 + f * 2.3, 18.2 - f * 1.3), 0.55, 0.1), pale(0.3));
    }
    vec2 m = vec2(s, q.y - 7.6 + act * 0.8);
    body(bone(m, vec2(2.6, 3.6), vec2(6.4, 5.6), 1.25, 0.9), pale(0.42));
    body(bone(m, vec2(6.4, 5.6), vec2(7.6, 11.6), 0.9, 0.12), pale(0.62));
    float hd = max(
      max(m.y - 4.6 - 0.16 * m.x, -m.y - 5.4),
      m.x * 0.86 - 2.05 - 0.34 * (m.y + 1.2) - 1.1 * smoothstep(1.0, 4.0, m.y)
    );
    body(hd, pale(0.7 + 0.055 * m.y - 0.04 * q.x));
    lay(max(abs(m.y - 1.5 - 0.62 * (m.x - 2.2)) - 0.95, abs(m.x - 2.4) - 1.7), vec3(0.003));
    lay(
      max(abs(m.y - 1.5 - 0.62 * (m.x - 2.2)) - 0.38, abs(m.x - 2.1) - 0.85),
      mix(vec3(0.1, 0.1, 0.12), uRose * 2.6, hot)
    );
    lay(bone(m, vec2(0.55, -2.0), vec2(0.35, -3.6), 0.42, 0.2), vec3(0.01));
    lay(max(max(abs(m.x) - 0.22, -m.y + 2.2), hd + 0.4), vec3(0.1));
    // It opens to the sides.
    if (act > 0.02) {
      float w = act * 4.2,
        y = m.y + 3.2;
      float mo = ell(vec2(m.x, y), vec2(w, 1.0 + act * 3.4));
      body(mo, mix(vec3(0.01), uRose * 1.5, hot));
      for (int i = 0; i < 3; i++) {
        float f = float(i) - 1.0;
        lay(
          bone(vec2(m.x, y), vec2(w * (1.0 - 0.22 * abs(f)), f * 2.0 * act), vec2(w * 0.35, f * 1.3 * act), 0.55, 0.08),
          pale(1.0)
        );
      }
    }
  } else if (k == 1) {
    float sw = sin(run * 6.283) * 1.6;
    for (int i = 0; i < 3; i++) {
      float f = float(i) - 1.0;
      vec2 kn = vec2(f * 8.5 + sw * (f == 0.0 ? -1.0 : 1.0), 17.0),
        ft = vec2(f * 7.0 + sw * (0.6 + f), 0.0);
      body(bone(q, vec2(f * 1.5, 25.0), kn, 1.35, 1.0), pale(0.4));
      body(bone(q, kn, ft, 1.0, 0.4), pale(0.5));
    }
    body(ell(q - vec2(0.0, 26.0), vec2(4.2, 4.6)), dark * 1.4);
    vec2 m = q - vec2(0.0, 34.0 - act * 1.0);
    float ms = abs(m.x);
    body(bone(vec2(ms, m.y), vec2(2.4, 5.0), vec2(7.4, 13.5), 1.2, 0.15), pale(0.5));
    body(max(ell(m, vec2(4.7 + act * 1.6, 8.8)), -m.y - 6.5 + ms * 0.8), pale(0.58 + 0.04 * m.y - 0.05 * m.x));
    lay(ell(m + vec2(0.0, 1.2), vec2(0.9 + act * 3.1, 5.2)), mix(vec3(0.006), uRose * 1.5, hot));
    lay(max(abs(m.y - 4.4 - 0.7 * (ms - 2.4 - act)) - 0.55, abs(ms - 2.4 - act) - 1.1), vec3(0.004));
    for (int i = 0; i < 3; i++) {
      float y = 2.4 - 2.6 * float(i);
      lay(bone(vec2(ms, m.y), vec2(1.0 + act * 3.0, y), vec2(0.4 + act * 1.6, y - 0.5), 0.55, 0.15), pale(0.9));
    }
  } else if (k == 2) {
    float low = act * 2.5,
      gal = abs(sin(run * 6.283)) * 2.0;
    vec2 c = q - vec2(0.0, gal * 0.6);
    s = abs(c.x);
    body(ell(c - vec2(0.0, 17.0 - low * 0.4), vec2(17.0, 12.0)), dark * 1.25);
    // Its back is raw, brown and knotted between the spines, and when it has charged it bursts wide open: aim there.
    {
      float w = C.w;
      vec2 e = c - vec2(0.0, 22.0 + w * 1.5 - low * 0.4);
      float f = ell(e, vec2(6.5 + w * 6.5, 4.6 + w * 3.2)),
        kn = abs(sin(e.x * 0.62 + 1.5 * sin(e.y * 0.55 + 0.7))) * 0.6 + 0.4 * abs(sin(e.y * 0.8 - e.x * 0.35));
      kn = floor(kn * 4.0 + 0.5) / 4.0;
      body(f, mix(vec3(0.022, 0.008, 0.006), vec3(0.2, 0.082, 0.042), kn) * (0.8 + 0.35 * w));
    }
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      lay(
        bone(vec2(s, c.y), vec2(2.0 + f * 5.0, 27.0 - f * 2.6), vec2(3.6 + f * 5.6, 33.0 - f * 4.0), 1.0, 0.2),
        pale(0.45)
      );
    }
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      vec2 h = vec2(9.5 + f * 4.0, -0.0 + max(0.0, sin(run * 6.283 + f * 2.6 + sg)) * 3.0);
      body(bone(vec2(s, q.y), vec2(10.0 + f * 3.0, 10.0), h, 2.6, 1.7), dark * 2.0);
    }
    vec2 m = c - vec2(0.0, 11.0 - low);
    float ms = abs(m.x);
    vec2 b = vec2(ms, m.y);
    body(bone(b, vec2(7.0, 6.4), vec2(17.5, 9.6), 3.1, 2.5), pale(0.46));
    body(bone(b, vec2(17.5, 9.6), vec2(22.0, -0.5), 2.5, 1.6), pale(0.54));
    body(bone(b, vec2(22.0, -0.5), vec2(16.5, -9.5), 1.6, 0.2), pale(0.68));
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      lay(bone(b, vec2(9.5 + f * 2.6, 3.8 + f * 0.9), vec2(8.8 + f * 2.7, 9.4 + f * 0.8), 0.35, 0.3), vec3(0.05));
    }
    body(
      max(max(m.y - 8.4 - 0.12 * ms, -m.y - 10.0), ms * 0.9 - 4.6 - 0.42 * (m.y + 4.0)),
      pale(0.6 + 0.035 * m.y - 0.02 * m.x)
    );
    lay(max(abs(m.y - 2.6 - 0.55 * (ms - 4.6)) - 1.5, abs(ms - 4.7) - 2.7), vec3(0.003));
    lay(
      max(abs(m.y - 2.6 - 0.55 * (ms - 4.6)) - 0.6, abs(ms - 4.4) - 1.5),
      mix(vec3(0.3, 0.31, 0.35), uRose * 2.5, hot)
    );
    lay(ell(vec2(ms - 1.7, m.y + 5.6), vec2(1.0, 1.5)), mix(vec3(0.01), uRose, hot));
    float cr = abs(m.x + sin(m.y * 1.3) * 0.8) - 0.35;
    lay(max(max(cr, -(m.y - 2.0)), m.y - 8.0), vec3(0.05));
  } else if (k == 8) {
    // One of the herd, from finished poses (tools/herd). C.x: which way it looks. C.z: the blade, -1 over its head, 1 in the ground. C.w: it leads them.
    float w = C.z,
      n =
        w < -0.02
          ? C.y > 0.999 && w > -0.6
            ? 12.0
            : 8.0 + floor(min(0.999, -w) * 4.0)
          : w > 0.7
            ? 14.0
            : C.y > 0.999
              ? 13.0
              : w > 0.35
                ? 14.0
                : w > 0.05
                  ? 15.0
                  : floor(fract(run) * 8.0);
    vec2 at = vec2((q.x * C.x + 50.0) * 0.01, 1.0 - (q.y + 14.0) * 0.01);
    if (at.x > 0.004 && at.x < 0.996 && at.y > 0.004 && at.y < 0.996) {
      vec2 uv = (vec2(mod(n, 4.0), floor(n * 0.25)) + at) * 0.125;
      uv.x += 0.5 * step(0.5, C.w);
      float lod = clamp(log2(px / 0.39) - 0.7, 0.0, 2.0);
      vec4 t = textureLod(uHerd, uv, lod);
      float m = textureLod(uHerd, uv + vec2(0.0, 0.5), lod).r;
      col = t.rgb / max(t.a, 0.01) * mix(0.85, 1.0, fract(A.w * 7.3));
      col = col * 1.45 + vec3(0.01, 0.009, 0.011);
      {
        /* A few clear steps of light, as on him, not a smooth photograph. */
        float L = sqrt(max(0.0004, dot(col, vec3(0.3, 0.59, 0.11)))),
          S = (floor(L * 7.0) + 0.55) / 7.0;
        S = L < 0.07 ? L : S;
        col *= S * S / (L * L);
      }
      col = mix(col, uRose * 2.1, smoothstep(0.15, 0.6, m) * hot);
      cov = mix(smoothstep(0.25, 0.75, t.a), step(0.5, t.a), CRISP);
    }
  } else {
    // A crown of long ribs bent round a light that never holds still. The more it is hurt the wider they stand apart.
    float open = act * 3.5;
    for (int i = 0; i < 4; i++) {
      float f = float(i),
        w = sin(run * 6.283 + f * 1.7) * 0.7;
      vec2 a = vec2(3.0 + f * 3.4, 0.0),
        b = vec2(9.0 + f * 4.4 + open + w, 13.0 - f * 2.2),
        c = vec2(6.4 + f * 3.6 + open * 1.4 + w, 29.0 - f * 5.0);
      vec2 z = vec2(s, q.y);
      float back = f * 0.05;
      body(bone(z, a, b, 2.3 - f * 0.2, 1.8 - f * 0.2), pale(0.34 + back));
      body(bone(z, b, c, 1.8 - f * 0.2, 1.2 - f * 0.1), pale(0.5 + back));
      body(bone(z, c, c + vec2(-4.4 + f * 0.5, 8.0 - f), 1.2 - f * 0.1, 0.15), pale(0.72));
    }
    vec2 m = q - vec2(0.0, 14.0);
    float d = length(m * vec2(1.0, 0.8)),
      ring = 0.5 + 0.5 * cos(d * 2.1 + run * 37.7);
    lay(d - 6.4 - act * 1.5, vec3(0.004));
    vec3 light = vec3(0.72, 0.86, 1.0) * (ring * 1.25 * exp(-d * 0.16) + 1.5 * exp(-d * d * 0.16));
    lay(d - 5.4 - act * 1.5, light);
    lay(ell(m, vec2(1.05 + 0.35 * sin(run * 12.566), 6.4)), vec3(0.004, 0.0, 0.002));
  }
  float hs = fract(sin(dot(floor(q * 1.4), vec2(12.9898, 78.233))) * 43758.5453);
  if (k != 8 && max(col.r - col.g, 0.0) < 0.12 && (k != 7 || length(q - vec2(0.0, 14.0)) > 7.5))
    col *= (0.8 + 0.28 * hs) * mix(0.5, 1.0, smoothstep(0.0, tall * 0.6, q.y));
  if (k == 8) col *= 1.0 + 1.5 * B.w;
  else col = mix(col, vec3(0.95, 0.97, 1.0), B.w * 0.5 * step(0.02, cov));
  if (cov < 0.01) discard;
  if (loose > 0.01) {
    float l = dot(col, vec3(0.3, 0.6, 0.1)),
      w = smoothstep(0.05, 0.45, loose);
    col = mix(col, vec3(0.62, 0.65, 0.72) * (0.16 + 0.75 * l), w);
    cov *= dots;
    o = vec4(col * cov, cov * mix(1.0, 0.55, w));
  } else o = vec4(col * cov, cov);
}
float tall(int k) {
  return k == 0
    ? 22.0
    : k == 2 || k == 9 || k == 13
      ? 30.0
      : k == 8
        ? 60.0
        : k == 7
          ? 44.0
          : k == 10
            ? 78.0
            : 42.0;
}
void main() {
  p = vP;
  if (D.x < 0.5) {
    being();
    return;
  }
  // Slain: torn across the middle, and this is one half of it. D: which, how far it has turned, where the ground is, how cold.
  float T = tall(int(A.w + 0.5)),
    melt = max(0.0, D.w - 1.0),
    cold = min(1.0, D.w),
    side = D.x < 1.5 ? 1.0 : -1.0,
    w = T / 30.0;
  vec2 mid = vec2(0.0, T * (side > 0.0 ? 0.72 : 0.26)),
    turn = vec2(cos(D.y), sin(D.y)),
    e = p - mid,
    f = vec2(e.x * turn.x - e.y * turn.y, e.x * turn.y + e.y * turn.x);
  // The field takes it back: it settles flat on the ground while it comes apart.
  float flat1 = 1.0 - 0.72 * melt * melt;
  vec2 f0 = vec2(f.x, D.z + (f.y - D.z) / flat1);
  p = mid + vec2(f0.x * turn.x + f0.y * turn.y, -f0.x * turn.y + f0.y * turn.x);
  float u = p.x / w + fract(B.x * 13.0) * 40.0,
    d =
      side *
      (p.y -
        T * 0.5 -
        p.x * (fract(B.x * 7.0) - 0.5) * 0.7 -
        w * (1.0 * sin(u * 0.43) + 0.7 * sin(u * 0.97 + 1.0) + 0.4 * sin(u * 2.3)));
  if (d < 0.0 || f.y < D.z) discard;
  being();
  // Raw brown meat along the tear. Nothing of it shines any more.
  float raw = 1.0 - step(T * (0.045 + 0.03 * sin(u * 0.71 + 2.0)), d);
  o.rgb = min(o.rgb, mix(0.6, 0.24, cold) * o.a) * (1.0 - 0.25 * cold);
  o.rgb = mix(o.rgb, vec3(0.115, 0.032, 0.024) * (0.8 + 0.4 * sin(u * 1.3 + p.y)) * o.a, raw);
  if (melt > 0.0) {
    // First a few, then all of it: cell by cell the body is gone, and where it was hangs one point of the field, which goes out last.
    float g = 2.6 * px;
    vec2 c = floor(f / g);
    float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453),
      was = o.a,
      left = 1.0 - smoothstep(h * 0.55, h * 0.55 + 0.1, melt),
      dot1 =
        clamp(1.25 - length(f - (c + 0.5) * g) / px, 0.0, 1.0) *
        step(0.3, was) *
        (1.0 - smoothstep(0.55 + 0.3 * h, 0.7 + 0.3 * h, melt));
    o *= left;
    o = mix(o, vec4(vec3(0.3, 0.33, 0.42) * (0.5 + 0.8 * h), 1.0), dot1 * (1.0 - left));
    if (o.a < 0.01) discard;
  }
}
