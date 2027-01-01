#include "../common/noise.glsl"
// Bricks, pipes, coins and figures, worked out from nothing but where they are. Each kind says how high its surface stands at a point, and the light does the rest.
// uRot: 0 the level as it wants to be seen, 1 what it is made of.
in vec2 Q;
flat in vec4 A, B, C;
uniform vec2 uRes;
uniform float uGrid, uRot, uT;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec3 al;
float gl, em, ao, core; /* set for the point itself; d under 0 is outside */
float line(float x, float w) {
  return 1.0 - smoothstep(0.0, w, abs(x));
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a,
    v = b - a;
  return length(q - v * clamp(dot(q, v) / dot(v, v), 0.0, 1.0));
}
// A wall of bricks: x how near a point is to the joint, yz which brick.
vec3 wall(vec2 p, vec2 s) {
  float r = floor(p.y / s.y);
  p.x += s.x * 0.5 * mod(r, 2.0);
  vec2 i = vec2(floor(p.x / s.x), r),
    f = p - i * s;
  f = min(f, s - f);
  return vec3(min(f.x, f.y), i);
}
float crack(vec2 p, float k) {
  float v = abs(vn(p * 0.21 + vn(p * 0.13) * 3.0) - 0.5);
  return smoothstep(0.055 * k, 0.0, v) * step(0.01, k);
}
// An eye lying in something: open 0..1, look -1..1. Returns its height; sets colour where it is.
float eye(vec2 q, float r, float open, float look, float base, vec3 lid) {
  float w = clamp(1.0 - q.x * q.x / (r * r), 0.0, 1.0),
    up = r * 0.62 * w * open,
    dn = -r * 0.42 * w * open;
  bool in0 = q.y < up && q.y > dn && open > 0.04;
  float bulge = sqrt(max(0.0, 1.0 - dot(q, q) / (r * r * 1.5)));
  if (in0) {
    vec2 e = q - vec2(look * r * 0.28, 0.0);
    float d = length(e) / (r * 0.5),
      slit = abs(e.x) * 2.6 + abs(e.y) * 0.42;
    al = vec3(0.5, 0.42, 0.3) * (0.45 + 0.4 * smoothstep(0.0, 2.0, min(up - q.y, q.y - dn)));
    gl = 1.0;
    if (d < 1.0) {
      al = mix(vec3(1.0, 0.6, 0.1), vec3(0.4, 0.14, 0.02), smoothstep(0.35, 1.0, d));
      em = 0.5 * (1.0 - 0.5 * d);
    }
    if (slit < r * 0.2) {
      al = vec3(0.004);
      em = 0.0;
    }
    return base + bulge * r * 0.5;
  }
  if (length(q * vec2(1.0, 1.25)) < r * 1.25) {
    al = mix(al, lid, 0.85);
    float fold = line(q.y - (open > 0.04 ? q.y > 0.0 ? up + 1.6 : dn - 1.4 : -0.16 * r * w), 1.1);
    ao *= 1.0 - 0.6 * fold * step(abs(q.x), r * 1.1);
    if (open <= 0.04) al *= 1.0 - 0.75 * line(q.y + 0.3 * r * w, 0.8) * step(abs(q.x), r);
    return base + bulge * r * 0.62 - fold * 0.9;
  }
  return base;
}
// Years of it: dark runs from above, and soot gathered in the corners.
float grime(vec2 q, vec2 h, float s) {
  float run = vn(vec2(q.x * 0.55 + s * 60.0, q.y * 0.07)),
    n = fbm(q * 0.13 + s * 80.0);
  return (0.34 + 0.5 * n + 0.38 * run) *
  (0.62 + 0.38 * smoothstep(0.0, 7.0, min(h.x - abs(q.x), q.y + h.y))) *
  mix(0.82, 1.0, smoothstep(-h.y, h.y, q.y));
}
const int DIGITS[10] = int[10](31599, 11415, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695);
float thing(vec2 q) {
  int k = int(B.x + 0.5);
  float s = B.y,
    st = B.z;
  vec2 h = A.zw;
  al = vec3(0.3);
  gl = 0.3;
  em = 0.0;
  ao = 1.0;
  core = -1.0;
  float H = 0.0;
  if (k == 0) {
    // the road: courses of brick under matted hair. st, C.z: where it begins and ends. C.w: where its middle is
    vec2 w = vec2(C.w + q.x, q.y - h.y + 4.0);
    /* y 0 is where he walks */
    float end = min(w.x - st, C.z - w.x),
      rag = 3.0 * vn(vec2(w.y * 0.16, s * 9.0)) * smoothstep(0.0, -14.0, w.y),
      deep = -w.y;
    float tuft = 1.4 * vn(vec2(w.x * 0.9, 2.0)) * step(0.5, vn(vec2(w.x * 0.31, 7.0)));
    core = min(end - rag, tuft - w.y);
    if (core < 0.0) return 0.0;
    vec3 b = wall(w + vec2(0.0, 960.0), vec2(24.0, 12.0));
    float id = h21(b.yz + 3.0),
      joint = b.x;
    float worn = vn(w * 0.35 + id * 20.0);
    float bad = step(1.0 - uRot * 0.42, h21(b.yz + 11.0));
    H = smoothstep(0.0, 2.4, joint) * 2.6 + (id - 0.5) * 1.5 + worn * 0.7;
    al = mix(vec3(0.3, 0.235, 0.2), vec3(0.235, 0.2, 0.19), id) * (0.66 + 0.5 * worn);
    al = mix(al, vec3(0.25, 0.12, 0.1) * (0.6 + 0.7 * worn), uRot * 0.45);
    gl = 0.25;
    float c = crack(w + id * 40.0, 0.5 + uRot);
    H -= c * 1.4;
    al *= 1.0 - 0.6 * c;
    ao = 0.45 + 0.55 * smoothstep(0.0, 2.6, joint);
    if (joint < 1.25) {
      float pulse = 0.5 + 0.5 * sin(uT * 1.4 + w.x * 0.05);
      al = mix(vec3(0.05, 0.045, 0.05), vec3(0.2, 0.018, 0.022) * (0.7 + 0.5 * pulse), uRot);
      gl = mix(0.1, 0.95, uRot);
      H += uRot * 1.2 * vn(w * 0.6);
    }
    // Some of the bricks were somebody. They sleep, and then they don't.
    if (bad > 0.5 && deep > 12.0) {
      vec2 m = (b.yz + 0.5) * vec2(24.0, 12.0) - vec2(12.0 * mod(b.z, 2.0), 0.0);
      vec2 e = w + vec2(0.0, 960.0) - m;
      float wink = smoothstep(0.1, 0.3, sin(uT * 0.5 + id * 40.0)) * smoothstep(0.55, 0.9, uRot);
      H = eye(e, 5.6, wink, sin(uT * 0.3 + id * 9.0), H, vec3(0.32, 0.17, 0.14) * (0.7 + 0.5 * worn));
      em *= 0.5;
    }
    float hang = 5.0 + 4.5 * vn(vec2(w.x * 0.42, 1.0)) + 5.0 * pow(vn(vec2(w.x * 0.9, 4.0)), 3.0);
    if (deep < hang) {
      float str = vn(vec2(w.x * 1.7 + sin(deep * 0.3) * 0.6, deep * 0.08)),
        k2 = smoothstep(hang, 0.0, deep);
      al = mix(vec3(0.05, 0.085, 0.055), vec3(0.075, 0.03, 0.035), uRot) * (0.5 + 1.5 * str) * (0.45 + 1.2 * k2 * k2);
      H = 3.4 + 2.2 * str + 1.5 * k2;
      gl = 0.55;
      ao = 0.55 + 0.45 * str;
      if (deep < 1.3) al *= 1.5;
    }
    H -= 6.0 * smoothstep(7.0, 0.0, end - rag);
    ao *= mix(0.45, 1.0, smoothstep(0.0, 6.0, end - rag)) * mix(1.0, 0.5, smoothstep(16.0, 56.0, deep));
    return H;
  }
  vec2 e2 = h - abs(q);
  core = min(e2.x, e2.y);
  if (k == 1) {
    // a brick that can be broken: three courses, oxblood
    if (core < 0.0) return 0.0;
    vec3 b = wall(q + vec2(12.0, 12.0), vec2(12.0, 8.0));
    float id = h21(b.yz + s * 50.0),
      j = min(b.x, core + 0.3),
      n = vn(q * 0.5 + s * 40.0);
    H = smoothstep(0.0, 1.9, j) * 2.4 + n * 0.9 + (id - 0.5);
    al = mix(vec3(0.36, 0.135, 0.085), vec3(0.27, 0.095, 0.07), id) * (0.62 + 0.6 * n);
    al = mix(al, vec3(0.27, 0.07, 0.065) * (0.55 + 0.7 * n), uRot * 0.6);
    gl = 0.3 + 0.4 * uRot;
    ao = 0.35 + 0.65 * smoothstep(0.0, 1.9, j);
    if (j < 0.95) al = mix(vec3(0.035, 0.025, 0.028), vec3(0.2, 0.015, 0.02), uRot * 0.9);
    float c = crack(q * 1.3 + s * 90.0, st * 2.2 + 0.35 * uRot);
    H -= c * 2.0;
    al *= (1.0 - 0.8 * c) * grime(q, h, s);
    return H;
  }
  if (k == 2) {
    // a block that watches: st how far open, 2 when it has given all it had. C.z: where it looks
    float corner = length(max(abs(q) - h + 3.0, 0.0)) - 3.0;
    core = -corner;
    if (core < 0.0) return 0.0;
    float n = vn(q * 0.6 + s * 30.0),
      rim = smoothstep(3.6, 2.6, core);
    al = mix(vec3(0.17, 0.12, 0.075), vec3(0.235, 0.145, 0.06), rim) * (0.6 + 0.6 * n);
    gl = 0.75;
    H = rim * 2.4 * smoothstep(0.0, 1.3, core) + n * 0.5;
    ao = 0.5 + 0.5 * smoothstep(4.8, 3.4, core) + 0.4 * smoothstep(4.8, 8.0, core);
    ao = min(ao, 1.0);
    al *= grime(q, h, s);
    vec2 r = abs(q) - h + vec2(2.9);
    if (length(r) < 1.35) {
      H += 1.4;
      al *= 1.45;
    }
    if (st > 1.5) {
      if (length(q * vec2(1.0, 1.3)) < 7.4) {
        al = vec3(0.035, 0.012, 0.012);
        H = -3.0 - 2.0 * vn(q);
        gl = 0.9;
        ao = 0.4;
      }
    } else
      H = eye(
        q,
        7.2,
        clamp(st, 0.0, 1.0),
        C.z,
        H,
        mix(vec3(0.25, 0.17, 0.12), vec3(0.3, 0.11, 0.1), uRot) * (0.8 + 0.4 * n)
      );
    return H;
  }
  if (k == 3) {
    // a pipe: a windpipe. st breathes
    float lip = step(h.y - 11.0, q.y),
      r = (lip > 0.5 ? h.x - 0.5 : h.x - 4.2) + st * 0.5 * lip,
      x = q.x / r;
    core = min((1.0 - abs(x)) * r, e2.y);
    if (core < 0.0) return 0.0;
    float y = q.y + h.y,
      round0 = sqrt(max(0.0, 1.0 - x * x)),
      n = vn(vec2(q.x * 0.35, y * 0.12) + s * 20.0),
      run = vn(vec2(q.x * 0.8, y * 0.05 + s * 7.0)),
      ring = 0.5 + 0.5 * cos(y * 6.283 / 8.0 + x * x * 1.1);
    H = round0 * r * 0.72 + (lip > 0.5 ? 3.0 : 0.0) + ring * mix(0.25, 2.6, uRot) * (1.0 - lip) + n * 0.6;
    al = mix(vec3(0.085, 0.19, 0.135), vec3(0.12, 0.24, 0.17), n);
    al = mix(al, vec3(0.25, 0.12, 0.05), smoothstep(0.55, 0.85, run) * 0.8);
    al = mix(
      al,
      mix(vec3(0.19, 0.05, 0.05), vec3(0.42, 0.34, 0.27), smoothstep(0.45, 0.8, ring)) * (0.6 + 0.6 * n),
      uRot * 0.85 * (1.0 - 0.45 * lip)
    );
    gl = 0.62 + 0.3 * uRot;
    al *= 0.45 + 0.75 * grime(q, h * 1.4, s);
    float under = smoothstep(7.0, 0.0, h.y - 11.0 - q.y) * (1.0 - lip);
    ao = (1.0 - 0.6 * under) * (0.55 + 0.45 * round0);
    if (lip > 0.5) {
      float b = min(h.y - q.y, q.y - h.y + 11.0);
      H -= 2.0 * smoothstep(2.0, 0.0, b);
      /* the mouth, seen a little from above */
      if (h.y - q.y < 3.2 && abs(x) < 0.84) {
        al = vec3(0.006, 0.008, 0.009);
        H -= 7.0;
        ao = 0.25;
        gl = 0.1;
      }
    }
    return H;
  }
  if (k == 4) {
    // a coin: an eye struck in gold. st turns it
    float c = cos(st),
      x = q.x / max(0.16, abs(c)),
      r = length(vec2(x, q.y));
    core = h.x - r;
    if (core < 0.0) return 0.0;
    H = smoothstep(0.0, 1.0, core) * 1.2 - smoothstep(1.4, 2.2, core) * 0.8;
    al = vec3(0.78, 0.47, 0.1) * (0.7 + 0.3 * step(1.7, core));
    gl = 1.0;
    em = 0.3 + 0.08 * C.y;
    if (core < 1.6) em = 0.42;
    float a = abs(x) * 1.9 + abs(q.y) * 0.55;
    if (a < 1.7) {
      al = vec3(0.03, 0.012, 0.004);
      em = 0.0;
      H -= 1.5;
    }
    return H;
  }
  if (k == 5) {
    // a figure of the number, cut into a plate of bone. st which, C.y how it burns, C.z how near it is to falling on him
    core = -(length(max(abs(q) - h + 1.6, 0.0)) - 1.6);
    if (core < 0.0) return 0.0;
    float n = vn(q * 0.45 + s * 33.0);
    al = mix(vec3(0.06, 0.05, 0.046), vec3(0.085, 0.038, 0.034), C.w) * (0.45 + 0.9 * n);
    gl = 0.5;
    H = smoothstep(0.0, 1.8, core) * 2.2 + n * 0.8;
    float c = crack(q * 1.1 + s * 60.0, C.w * 1.1);
    H -= c * 1.6;
    al *= 1.0 - 0.7 * c;
    ao = 0.6 + 0.4 * smoothstep(0.0, 2.0, core);
    if (core < 0.9) al *= 1.9;
    vec2 g = q / h * vec2(1.95, 2.95) + vec2(1.5, 2.5);
    ivec2 i = ivec2(floor(g));
    if (h.x > 12.0) g = q.yx * vec2(1.0, -1.0) / h.yx * vec2(1.95, 2.95) + vec2(1.5, 2.5), i = ivec2(floor(g));
    if (
      all(greaterThanEqual(g, vec2(0))) &&
      i.x < 3 &&
      i.y < 5 &&
      ((DIGITS[clamp(int(st + 0.5), 0, 9)] >> i.y * 3 + 2 - i.x) & 1) == 1
    ) {
      vec2 c0 = abs(fract(g) - 0.5);
      float lit = smoothstep(0.49, 0.36, max(c0.x, c0.y));
      al = mix(vec3(0.16, 0.085, 0.03), vec3(1.0, 0.5, 0.09), C.y) * (0.25 + 0.75 * lit);
      em = C.y < 0.2 ? 0.0 : (0.1 + 0.26 * C.y) * lit;
      H -= 1.6;
      gl = 0.9;
      ao = 1.0;
    }
    return H;
  }
  if (k == 6) {
    // hewn stone: stairs
    if (core < 0.0) return 0.0;
    float n = vn(q * 0.4 + s * 70.0),
      in0 = core - 5.0;
    H = smoothstep(0.0, 2.0 + 3.0 * vn(q * 0.3 + s * 20.0), core) * 3.4 + n * 2.6 + 1.5 * vn(q * 0.16 + s * 50.0);
    al = mix(vec3(0.17, 0.165, 0.18), vec3(0.2, 0.125, 0.125), uRot * 0.7) * (0.6 + 0.7 * n);
    if (C.z > 0.5) al = mix(vec3(0.5, 0.43, 0.33), vec3(0.36, 0.24, 0.17), n) * (0.7 + 0.5 * n);
    gl = 0.35;
    ao = 0.5 + 0.5 * smoothstep(0.0, 2.0, core);
    ao *= in0 > 0.0 ? 1.0 : 0.9;
    float c = crack(q * 1.1 + s * 80.0, 0.6 + uRot);
    H -= c * 1.8;
    al *= (1.0 - 0.65 * c) * grime(q, h, s);
    // A mouth that never got to say it.
    if (uRot > 0.3 && s > 0.5) {
      float m = seg(q, vec2(-4.5, -1.0), vec2(4.5, -1.0 + 2.0 * (s - 0.5)));
      float o = (1.5 + 1.7 * s) * smoothstep(0.3, 1.0, uRot);
      if (m < o) {
        al = vec3(0.02, 0.008, 0.01);
        H -= 3.0 * smoothstep(o, o - 1.5, m);
      }
    }
    return H;
  }
  if (k == 7) {
    // the post
    float across = h.x > h.y ? q.y : q.x,
      along = h.x > h.y ? q.x : q.y,
      w = min(h.x, h.y) - 0.5 * vn(vec2(along * 0.15, s * 9.0));
    core = min(w - abs(across), max(h.x, h.y) - abs(along));
    if (core < 0.0) return 0.0;
    float g = vn(vec2(across * 1.3 + s * 20.0, along * 0.07)),
      x = across / w;
    H = sqrt(max(0.0, 1.0 - x * x)) * w + g * 1.3;
    al = mix(vec3(0.15, 0.105, 0.075), vec3(0.1, 0.075, 0.065), g) * (0.6 + 0.8 * g);
    gl = 0.3;
    return H;
  }
  if (k == 8) {
    // the skin that hangs at the end of it: thinner than cloth, with an eye sewn into it
    float y = (h.y - q.y) / (2.0 * h.y),
      wave = sin(y * 5.0 - st) * 1.8 * y + sin(y * 9.0 - st * 1.7) * 0.7 * y,
      x = q.x - wave,
      rag = 4.0 * vn(vec2(q.y * 0.3, s * 7.0 + 2.0)) + 1.0,
      low = 7.0 * vn(vec2(x * 0.34, s * 5.0)) * step(0.5, y);
    core = min(h.x - rag * 0.7 - abs(x), min(h.y - q.y, q.y + h.y - low));
    if (core < 0.0) return 0.0;
    float f = sin(x * 0.55 + y * 4.0 - st * 0.6),
      n = vn(vec2(x, q.y) * 0.28 + s * 20.0);
    H = f * 1.9 + n * 2.0;
    al = mix(vec3(0.46, 0.33, 0.24), vec3(0.34, 0.13, 0.1), uRot * 0.8) * (0.55 + 0.7 * n);
    gl = 0.4;
    ao = 0.7 + 0.3 * f;
    vec2 m = vec2(x, q.y - 3.0);
    if (abs(length(m * vec2(0.7, 1.3)) - 7.0) < 0.75) {
      al = vec3(0.06, 0.02, 0.02);
      H -= 0.8;
    }
    if (abs(m.x) < 1.1 && abs(m.y) < 4.6) {
      al = vec3(0.06, 0.02, 0.02);
      H -= 0.8;
    }
    for (int i = 0; i < 2; i++) {
      float u = float(i) * 2.0 - 1.0;
      if (abs(m.x - u * 9.5 + m.y * 0.15) < 0.5 && fract(m.y * 0.28) < 0.6) al *= 0.3;
    }
    return H;
  }
  if (k == 9) {
    // a hill, as long as nobody looks closely: the crown of a head that is mostly under the ground. st how far it has come through
    vec2 p = vec2(q.x / h.x, (q.y + h.y) / (2.0 * h.y));
    float n = fbm(q * 0.05 + s * 30.0);
    p.y += (n - 0.5) * 0.1;
    float r = 1.0 - pow(abs(p.x) * 1.03, 2.4) - pow(max(0.0, p.y), 2.1);
    core = r * 40.0;
    if (core < 0.0) return 0.0;
    float skin = vn(q * 0.16 + s * 9.0);
    H = sqrt(max(0.0, r)) * h.x * 0.55 + skin * 2.5 + (n - 0.5) * 6.0;
    al = mix(vec3(0.075, 0.13, 0.115), vec3(0.115, 0.15, 0.1), n);
    al = mix(al, vec3(0.26, 0.19, 0.155) * (0.55 + 0.75 * skin), 0.9 * st);
    gl = 0.18;
    ao = 0.5 + 0.5 * smoothstep(0.0, 0.35, p.y);
    // The sockets were always there, only shallow.
    vec2 m = vec2(abs(p.x) - 0.34, p.y - 0.4);
    m.y -= m.x * 0.25;
    float so = length(m / vec2(0.19, 0.17)),
      no = length(vec2(p.x / 0.07, (p.y - 0.19) / 0.11)),
      hole = max(smoothstep(1.15, 0.55, so), smoothstep(1.2, 0.6, no) * st);
    H -= hole * mix(4.0, 26.0, st);
    al *= 1.0 - hole * mix(0.18, 0.93, st);
    ao *= 1.0 - 0.5 * hole * st;
    float brow = smoothstep(0.18, 0.0, abs(so - 1.35)) * step(0.0, m.y);
    H += brow * 5.0 * st;
    if (st > 0.55 && so < 0.16) {
      em = 0.24 * smoothstep(0.55, 1.0, st) * C.z;
      al = vec3(1.0, 0.6, 0.2);
    }
    return H;
  }
  if (k == 10) {
    // a cloud: a lung hung up by its windpipe. st breath
    float top = -9.0,
      best = -9.0,
      b = 0.9 + 0.12 * st,
      tear = (fbm(q * 0.13 + s * 60.0) - 0.5) * 9.0 + (vn(q * 0.6 + s * 10.0) - 0.5) * 2.0;
    for (int i = 0; i < 5; i++) {
      float j = float(i) - 2.0;
      vec2 c = vec2(j * h.x * 0.37, -h.y * 0.25 + h.y * 0.42 * (1.0 - abs(j) * 0.42) * (0.8 + 0.4 * h11(s * 40.0 + j)));
      float r = h.y * (0.78 - 0.15 * abs(j)) * b,
        d = r - length(q - c) + tear;
      if (d > best) {
        best = d;
        top = sqrt(max(0.0, d * (2.0 * r - d)));
      }
    }
    float flat0 = q.y + h.y * 0.62 + 1.2 * vn(vec2(q.x * 0.3, s * 8.0));
    core = min(best, flat0);
    if (core < 0.0) {
      if (abs(q.x) < 1.1 && q.y > 0.0) {
        core = 1.0;
        al = vec3(0.03);
        H = 1.0;
      }
      return H;
    }
    float n = vn(q * 0.22 + s * 14.0),
      v = 1.0 - abs(vn(q * 0.13 + s * 9.0 + 0.5 * n) * 2.0 - 1.0);
    H = top * 0.9 + n * 2.0;
    al = mix(
      vec3(0.27, 0.32, 0.36) * (0.7 + 0.4 * n),
      vec3(0.25, 0.085, 0.095) * (0.5 + 0.8 * n),
      smoothstep(0.1, 0.9, uRot)
    );
    al *= 1.0 - 0.55 * uRot * pow(v, 9.0);
    gl = 0.25 + 0.5 * uRot;
    ao = 0.55 + 0.45 * smoothstep(0.0, h.y * 0.7, flat0);
    return H;
  }
  if (k == 11) {
    // somebody hanging there, far off. st 1: only the cord
    if (st > 0.5) {
      core = h.x * 0.45 - abs(q.x);
      al = vec3(0.03);
      return 1.0;
    }
    vec2 p = q / h.y * 20.0;
    p.x += 0.0;
    float d = seg(p, vec2(0.0, 8.0), vec2(0.5, -2.0)) - 3.2;
    d = min(d, seg(p, vec2(1.6, 13.0), vec2(1.0, 15.0)) - 2.5);
    d = min(d, seg(p, vec2(-2.8, 7.0), vec2(-4.2, -5.0)) - 1.1);
    d = min(d, seg(p, vec2(2.8, 7.0), vec2(4.0, -4.0)) - 1.1);
    d = min(d, seg(p, vec2(-1.0, -2.0), vec2(-1.7, -18.0)) - 1.35);
    d = min(d, seg(p, vec2(1.2, -2.0), vec2(1.6, -17.0)) - 1.35);
    core = -d * h.y / 20.0;
    if (core < 0.0) return 0.0;
    H = min(-d, 2.0) * 1.5;
    al = vec3(0.055, 0.045, 0.05);
    return H;
  }
  // splinters. st 0 stone, 1 bone, 2 what the number was made of
  float n = vn(q * 0.9 + s * 50.0);
  core = min(e2.x - 2.0 * n, e2.y - 1.5 * vn(q.yx * 0.7 + s * 9.0));
  if (core < 0.0) return 0.0;
  H = min(core, 1.5) * 1.6 + n;
  al = (st < 0.5 ? vec3(0.28, 0.13, 0.1) : st < 1.5 ? vec3(0.5, 0.42, 0.32) : vec3(0.5, 0.28, 0.07)) * (0.5 + 0.8 * n);
  gl = 0.5;
  em = st > 1.5 ? 0.34 : 0.0;
  return H;
}
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    d = (floor(gl_FragCoord.xy / uRes * g) + 0.5) / g * uRes - gl_FragCoord.xy,
    p = Q + dFdx(Q) * d.x + dFdy(Q) * d.y;
  float step0 = 216.0 / uGrid;
  float hx = 0.0,
    hy = 0.0,
    h = 0.0;
  vec3 a = vec3(0);
  vec4 m = vec4(0);
  float in0 = 0.0;
  for (int i = 0; i < 3; i++) {
    float v = thing(p + (i == 0 ? vec2(step0, 0.0) : i == 1 ? vec2(0.0, step0) : vec2(0.0)));
    if (i == 0) hx = v;
    else if (i == 1) hy = v;
    else {
      h = v;
      a = al;
      m = vec4(gl, em, ao, 0.0);
      in0 = core;
    }
  }
  if (in0 < 0.0) discard;
  vec2 n = clamp(vec2(h - hx, h - hy) / step0 * 0.62, -3.0, 3.0);
  vec3 N = normalize(vec3(n, 1.0));
  float s = sin(C.x),
    k = cos(C.x);
  N.xy = mat2(k, s, -s, k) * N.xy;
  float z = B.w + clamp(h, -8.0, 12.0) * 0.5;
  int kind = int(B.x + 0.5);
  gl_FragDepth = clamp(0.5 - z / 1200.0, 0.0, 1.0);
  o0 = vec4(N.xy * 0.95, z, 1.0);
  o1 = vec4(sqrt(clamp(a, 0.0, 1.0)), m.x);
  o2 = vec4(m.y, clamp(m.z, 0.0, 1.0), kind == 4 ? 0.125 : kind == 5 && A.z < 12.0 ? 0.5 : 0.625, fract(B.y + 0.3));
}
