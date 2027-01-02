// The Unhallowed: the player, sculpted once per animation frame by tools/hero. Never loaded by the game itself.
// Units: soles at y=0, top of the helm near y=39. The hero faces +x and the viewer looks along +z.
#include "kit.glsl"
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
uniform vec4 J[32], M[12], uBox;
uniform float uLegs, uTorso;
// Which way the viewer looks at him: columns are right, up and away. Depth is pressed flat by uDeep where he stretches far into the picture.
uniform vec3 uRight, uUp, uAway;
uniform float uDeep;
const float STEEL = 1.0,
  IVORY = 2.0,
  FLESH = 3.0,
  GLOW = 4.0,
  GUN = 5.0;
vec3 loc(vec3 p, int o, int m) {
  p -= J[o].xyz;
  return vec3(dot(p, M[m].xyz), dot(p, M[m + 1].xyz), dot(p, M[m + 2].xyz));
}
float rbox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
// Along-the-bone space: x points to the front of the limb, y runs from a to b, z is depth.
vec3 along(vec3 p, vec3 a, vec3 b) {
  vec2 w = normalize(b.xy - a.xy);
  p -= a;
  p.z -= (b.z - a.z) * clamp(dot(p.xy, w) / max(length(b.xy - a.xy), 0.1), 0.0, 1.0);
  return vec3(dot(p.xy, vec2(-w.y, w.x)), dot(p.xy, w), p.z);
}
const float PLATE = 7.0;
// Living armour: PT remembers where on its plate a point is, so light can run along it. w: 1 gills, 2 veins, 3 both, 0 plain.
vec4 PT;
float PD;
vec2 V(vec2 r, float d, vec3 l, float style) {
  if (d < PD) {
    PD = d;
    PT = vec4(l, style);
  }
  return d < r.x
    ? vec2(d, PLATE)
    : r;
}
// A muscle-shaped plate over the front of a limb: swells to rm, ends in a point below.
float husk(vec3 q, float y0, float y1, float r0, float rm, float r1, float point) {
  float h = clamp((q.y - y0) / (y1 - y0), 0.0, 1.0);
  float r = mix(mix(r0, rm, smoothstep(0.0, 0.38, h)), r1, smoothstep(0.38, 1.0, h));
  float d = length(q.xz * vec2(0.92, 1.0)) - r;
  d = smax(d, y0 - q.y - 0.55 * q.x, 0.25);
  return smax(smax(d, q.y - y1 - point * q.x, 0.25), -q.x - 1.0, 0.25) * 0.8;
}
vec2 leg(vec3 p, int i, float sd) {
  vec3 H = J[i].xyz,
    K = J[i + 1].xyz,
    A = J[i + 2].xyz;
  vec2 fd = J[i + 3].xy;
  float bd = min(
    min(length(p - (H + K) * 0.5) - 8.0, length(p - (K + A) * 0.5) - 8.5),
    length(p - A - vec3(fd * 2.0, 0)) - 7.0
  );
  if (bd > 2.0) return vec2(bd, 3);
  vec3 t = along(p, H, K),
    s = along(p, K, A);
  float LT = length(K - H),
    LS = length(A - K);
  vec2 r = vec2(min(muscle(p, H, K, 2.1, 2.4, 1.3, 5.0), muscle(p, K, A, 1.3, 1.7, 0.8, 5.0)), FLESH);
  r = V(r, husk(t, 0.4, LT - 1.2, 2.35, 2.75, 1.75, 0.6), vec3(t.y, t.z, t.x), 1.0);
  // greave: rises to a blade over the knee, flares at the calf, and runs down into the foot
  float g = husk(s, 0.7, LS - 0.2, 2.0, 2.55, 1.05, 0.3);
  g = smin(g, cone(s, vec3(1.5, 2.6, 0), vec3(3.1, -2.6, 0), 1.15, 0.1), 0.8);
  g = smin(g, cone(s, vec3(-0.8, 2.6, 0), vec3(-2.9, 0.2, 0), 0.95, 0.1), 0.6);
  r = V(r, g, vec3(s.y, s.z, s.x), 1.0);
  // foot: one long talon
  vec3 f = p - A;
  f = vec3(dot(f.xy, fd), dot(f.xy, vec2(-fd.y, fd.x)), f.z);
  float b = smin(
    cone(f, vec3(-1.0, -1.3, 0), vec3(2.0, -1.7, 0), 1.3, 1.0),
    cone(f, vec3(1.6, -1.6, 0), vec3(5.8, -2.4, 0), 1.1, 0.18),
    0.5
  );
  b = smin(b, cone(f, vec3(0.2, 0.9, 0), vec3(-0.4, -1.4, 0), 1.0, 1.2), 0.5);
  b = min(b, cone(f, vec3(-1.6, -1.4, 0), vec3(-3.4, -0.3, 0), 0.7, 0.08));
  b = smax(b, -(f.y + 2.75), 0.15);
  return V(r, b * 0.95, f, 0.0);
}
vec2 pelvis(vec3 p) {
  vec3 q = loc(p, 0, 0);
  if (length(q) > 8.0) return vec2(length(q) - 6.0, 1);
  vec2 r = vec2(smin(ell(q, vec3(2.4, 2.3, 3.4)), cone(q, vec3(0, 0.6, 0), vec3(0, 3.0, 0), 2.1, 2.0), 0.8), FLESH);
  float c = smax(ell(q - vec3(0.3, 0.9, 0), vec3(2.9, 1.7, 3.7)), -(q.y + 0.55 + 0.3 * abs(q.z)), 0.3);
  c = smin(c, cone(q, vec3(2.1, 0.7, 0), vec3(1.9, -3.6, 0), 1.35, 0.15), 0.7);
  return V(r, c * 0.9, vec3(q.y, q.z, q.x), 0.0);
}
vec2 torso(vec3 p) {
  vec3 q = loc(p, 1, 3);
  float bd = length(q - vec3(-1, 1, 0)) - 11.0;
  if (bd > 3.0) return vec2(bd, 1);
  vec2 r = vec2(hose(p, J[0].xyz + vec3(0, 1.4, 0), J[1].xyz + vec3(0, -1.0, 0), 2.1, 2.7, 4.0, 0.13), FLESH);
  r = U(r, vec2(ell(q - vec3(-0.3, 0.8, 0), vec3(3.2, 4.9, 5.0)), FLESH));
  // ribcage: a deep V of grown plate with two swept breast shells
  float w = smoothstep(-4.4, 3.6, q.y);
  float c = smax(length(vec2(q.x * 1.12 - 0.2, q.z * 0.72)) - mix(1.7, 3.75, w), abs(q.y - 0.6 + 0.2 * q.x) - 4.1, 0.5);
  vec3 z = vec3(q.x - 1.5, q.y - 2.0 - 0.2 * abs(q.z), abs(q.z) - 2.5);
  c = smin(c, ell(z, vec3(2.75, 2.1, 2.7)), 0.35);
  c = max(c, -(abs(q.z) - 0.16) * step(-3.4, q.y) - step(q.x, 0.0) * 9.0);
  r = V(r, c * 0.75, vec3(q.y, q.z, q.x), 4.0);
  // a burning slit under each breast shell
  vec3 g = vec3(q.x - 2.75, q.y - 0.05 - 0.42 * (abs(q.z) - 2.1), abs(q.z) - 2.1);
  r = U(r, vec2(ell(g, vec3(1.15, 0.62, 1.75)), GLOW));
  // the heart: a cell of light in his spine
  r = U(r, vec2(ell(q - vec3(-3.9, 0.8, 0), vec3(1.2, 2.5, 1.4)), GLOW));
  for (int k = 0; k < 3; k++) {
    float y = 2.7 - float(k) * 1.9;
    r = U(r, vec2(cone(q, vec3(-2.6, y + 0.5, 0), vec3(-5.7, y - 0.5, 0), 0.8, 0.12), STEEL));
  }
  // raised collar, open at the throat
  float k = max(
    abs(length(q.xz * vec2(0.95, 0.8) - vec2(-0.4, 0)) - 2.9 - 0.18 * (q.y - 4.0)) - 0.3,
    abs(q.y - 4.9 + 0.32 * q.x) - 1.5
  );
  k = max(k, q.x - 1.9);
  return V(r, k * 0.8, q, 0.0);
}
vec2 arm(vec3 p, int i, float sd, float big) {
  vec3 S = J[i].xyz,
    E = J[i + 1].xyz,
    W = J[i + 2].xyz;
  float bd = min(length(p - S) - 6.5, min(length(p - (S + E) * 0.5) - 6.5, length(p - (E + W) * 0.5) - 6.5));
  if (bd > 2.0) return vec2(bd, 1);
  // The arm that holds the rifle is the stronger one, with a plate over the upper arm.
  float m = sd < 0.0 ? 1.22 : 1.0;
  vec2 r = vec2(min(muscle(p, S, E, 1.6 * m, 1.75 * m, 1.15 * m, 5.0), cone(p, E, W, 1.2 * m, 0.95 * m)), FLESH);
  if (sd < 0.0) {
    vec3 u = along(p, S, E);
    r = V(r, husk(vec3(-u.x, u.yz), 2.6, length(E - S) - 0.3, 2.0, 2.45, 1.6, 0.3), vec3(u.y, u.z, u.x), 0.0);
  }
  // gauntlet: slim at the elbow, flared at the wrist, with one fin
  vec3 f = along(p, E, W);
  float L = length(W - E);
  float g =
    smax(length(f.xz) - mix(1.3, 2.05, smoothstep(0.05, 0.7, f.y / L)) * m, abs(f.y - L * 0.47) - L * 0.36, 0.25) *
    0.85;
  vec3 u = normalize(E - W);
  g = smin(g, cone(p, E - u * 2.6 - vec3(0, 0.9, 0), E + u * 2.2 - vec3(0, 1.3, 0), 0.85, 0.08), 0.5);
  r = V(r, g, vec3(f.y, f.z, f.x), 1.0);
  // hand with claws
  r = U(r, vec2(rbox(p - W, vec3(1.25, 1.15, 1.25), 0.6), GUN));
  for (int k = 0; k < 3; k++) {
    float z = (float(k) - 1.0) * 0.95;
    r = U(r, vec2(cone(p, W - u * 0.8 + vec3(0, 0.7, z), W - u * 2.3 + vec3(0, -0.7, z), 0.42, 0.08), GUN));
  }
  // shoulder: a broad carapace, drawn back to a blunt point, cracked with light
  vec3 q = p - S;
  vec3 a = vec3(dot(q, M[3].xyz), dot(q, M[4].xyz), dot(q, M[5].xyz));
  a.z *= sd;
  a /= big;
  float o = ell(a - vec3(-0.1, 0.8, 0.9), vec3(4.25, 3.8, 3.6));
  o = smin(o, cone(a, vec3(-1.4, 1.7, 1.0), vec3(-3.9, 1.9, 1.4), 1.9, 0.9), 1.1);
  o = smax(o, -(a.y + 1.2 - 0.18 * a.z), 0.35);
  o = max(o, -(abs(a.y + 0.05 - 0.12 * a.z) - 0.15));
  return V(r, o * big * 0.9, a, 3.0);
}
vec2 head(vec3 p) {
  vec3 q = loc(p, 2, 6);
  if (length(q) > 9.0) return vec2(length(q) - 7.0, 1);
  vec2 r = vec2(cone(p, J[2].xyz + vec3(-0.6, -1.0, 0), J[1].xyz + vec3(-0.2, 4.0, 0), 1.4, 1.8), FLESH);
  float az = abs(q.z);
  // helm: one smooth shell, a low crest, a narrow jaw
  float h = ell(q - vec3(-0.5, 0.7, 0), vec3(3.2, 3.05, 2.5));
  h = smin(h, cone(vec3(q.x, q.y, az * 0.9), vec3(1.0, -0.2, 0.2), vec3(2.5, -2.9, 0.0), 1.95, 0.55), 0.7);
  h = smin(h, cone(q, vec3(1.2, 2.2, 0), vec3(-2.9, 1.5, 0), 0.95, 0.9), 0.6);
  h = max(h, -(abs(length(q.xy - vec2(-1.2, 0.2)) - 1.55) - 0.13));
  // hooked eye-slits that run down into the cheeks
  float e = max(abs(q.y - 0.55 - 0.42 * az + 0.1 * (q.x - 2.0)) - 0.42, -(q.x - 0.2)),
    k = max(max(abs(az - 1.15 + 0.28 * (q.y + 0.6)) - 0.27, abs(q.y + 0.7) - 1.15), -(q.x - 0.8));
  e = min(e, k);
  h = max(h, -max(e, -(h + 0.85)));
  r = V(r, h * 0.85, q, 0.0);
  return U(
    r,
    vec2(
      min(ell(q - vec3(0.75, 0.5, 0), vec3(2.3, 1.25, 2.05)), ell(q - vec3(1.45, -0.9, 0), vec3(1.7, 1.5, 1.35))),
      GLOW
    )
  );
}
vec2 gun(vec3 p, int o) {
  vec3 q = loc(p, o, 9);
  float bd = rbox(q - vec3(3.5, 1, 0), vec3(13.5, 4.5, 3), 1.0);
  if (bd > 2.5) return vec2(bd, 5);
  float open = J[25].y;
  // grown, not built, and short, so that he can turn it on what stands right before him: a husk that narrows to a throat of light
  float b = smin(
    ell(q - vec3(0.8, 1.4, 0), vec3(5.8, 1.95, 1.35)),
    cone(q, vec3(2.0, 1.8, 0), vec3(8.8, 1.9, 0), 1.4, 0.95),
    0.8
  );
  b = min(b, rbox(q - vec3(-0.4, -0.9, 0), vec3(0.65, 1.5, 0.6), 0.3));
  b = smin(b, cone(q, vec3(-3.0, 1.2, 0), vec3(-7.2, 0.6, 0), 1.15, 0.75), 0.6);
  b = smin(b, cone(q, vec3(3.4, 0.4, 0), vec3(7.4, 0.2, 0), 0.8, 0.55), 0.5);
  b = min(b, cone(q, vec3(-1.5, 3.1, 0), vec3(3.4, 3.3, 0), 0.35, 0.2));
  vec2 r = vec2(b * 0.9, GUN);
  // three slats of light down the barrel
  for (int k = 0; k < 3; k++) {
    float x = 3.2 + float(k) * 2.1;
    r = U(r, vec2(rbox(q - vec3(x, 1.85, -1.05 + float(k) * 0.12), vec3(0.75, 0.32, 0.35), 0.12), GLOW));
  }
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? 1.0 : -1.0;
    vec3 m = vec3(8.4, 1.9, 0);
    r = U(
      r,
      vec2(
        min(
          cone(q, m + vec3(-0.6, s * 0.6, 0), m + vec3(2.6, s * (1.45 + open * 0.8), 0), 0.8, 0.6),
          cone(q, m + vec3(2.6, s * (1.45 + open * 0.8), 0), m + vec3(5.6, s * (0.5 + open * 1.5), 0), 0.6, 0.08)
        ),
        GUN
      )
    );
  }
  return U(r, vec2(length(q - vec3(10.8, 1.9, 0)) - 0.95 - open * 0.7, GLOW));
}
vec2 body(vec3 p) {
  vec2 r = vec2(1e3, 0);
  PD = 1e3;
  if (uLegs > 0.0) {
    r = U(r, leg(p, 4, -1.0));
    r = U(r, leg(p, 8, 1.0));
    r = U(r, pelvis(p));
  }
  // uTorso: 1 everything above the hips, 2 without the near arm, 3 only the near arm and the rifle
  if (uTorso > 0.0 && uTorso < 2.5) {
    r = U(r, torso(p));
    r = U(r, arm(p, 15, 1.0, 0.86));
    r = U(r, head(p));
  }
  if (uTorso == 1.0 || uTorso > 2.5) {
    r = U(r, arm(p, 12, -1.0, 1.0));
    if (J[25].z > 0.0) r = U(r, gun(p, 3));
    if (J[25].z > 1.0) r = U(r, gun(p, 18));
  }
  return r;
}
vec2 map(vec3 p) {
  p.y -= 24.0;
  return body(p.x * uRight + p.y * uUp + p.z * uAway + vec3(0, 24, 0));
}
vec3 nrm(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(
    k.xyy * map(p + k.xyy * e).x +
      k.yyx * map(p + k.yyx * e).x +
      k.yxy * map(p + k.yxy * e).x +
      k.xxx * map(p + k.xxx * e).x
  );
}
// What he is made of, without any light in it; the light falls on him in the game. Black lacquered shell, rubbed to bare steel along its edges; a dull hide of fibres under it; warm dark gunmetal; pale steel where he cuts.
void main() {
  vec3 ro = vec3(uBox.xy + (uv * 2.0 - 1.0) * uBox.zw, -24.0 / uDeep);
  float t = 0.0;
  vec2 h = vec2(1);
  bool hit = false;
  for (int i = 0; i < 150; i++) {
    h = map(ro + vec3(0, 0, t));
    if (h.x < 0.04) {
      hit = true;
      break;
    }
    t += h.x * 0.85;
    if (t > 48.0 / uDeep) break;
  }
  if (!hit) {
    o0 = vec4(0);
    o1 = vec4(0);
    o2 = vec4(0);
    return;
  }
  vec3 p = ro + vec3(0, 0, t),
    n = nrm(p, 0.12);
  float m = h.y;
  float ao = 0.0,
    s = 1.0;
  for (int i = 1; i <= 5; i++) {
    float d = 0.16 * float(i * i);
    ao += s * max(0.0, d - map(p + n * d).x) / d;
    s *= 0.74;
  }
  ao = clamp(1.0 - ao / 2.9, 0.0, 1.0);
  float cav = clamp((map(p + n * 0.5).x + map(p - n * 0.5).x) / 0.5, -1.0, 1.0); // above 0 in creases, below 0 on edges
  float edge = smoothstep(0.12, 0.6, -cav),
    f = fbm3(p * 0.45),
    f2 = fbm3(p * vec3(1.6, 0.6, 1.6));
  vec3 a;
  float g,
    e = 0.0;
  if (m < 1.5) {
    a = hex(0x8e969d) * (0.8 + 0.3 * f2);
    g = 0.8;
  } else if (m < 2.5) {
    a = mix(hex(0x9c8f78), hex(0xe8dfc8), smoothstep(-0.4, 0.6, n.y));
    g = 0.5;
  } else if (m < 3.5) {
    a = mix(hex(0x1a161a), hex(0x3a3136), smoothstep(0.35, 0.7, f2));
    g = 0.22;
  } else if (m > 6.5) {
    map(p);
    vec3 l = PT.xyz;
    a = mix(hex(0x0f1117), hex(0x1b1f29), smoothstep(0.3, 0.75, f));
    a = mix(a, hex(0x8a929b), edge * (0.35 + 0.45 * smoothstep(0.35, 0.6, f2)));
    g = 0.95;
    // gills: short ticks in a band beside the seam; veins: thin cracks that wander over the shell
    float w = PT.w;
    if (w == 1.0)
      e =
        step(abs(fract((l.x + l.z * 0.5) / 2.1) - 0.5), 0.2) *
        step(abs(l.z - 0.15), 1.05 - 0.035 * (l.x - 3.4) * (l.x - 3.4)) *
        step(1.5, l.x) *
        step(l.x, 7.2);
    if (w == 4.0) e = step(abs(fract(l.x / 1.5) - 0.5), 0.2) * step(abs(l.y), 0.75) * step(l.x, -0.7);
    if (w == 3.0) {
      if (length(l.xy - vec2(1.6, 0.9)) < 0.75) e = 1.0;
      float v = abs(vn3(l * 0.62 + 7.0) * 2.0 - 1.0) + 0.12 * vn3(l * 1.7);
      e = max(e, step(v, 0.07) * step(0.9, l.y));
      e = max(e, step(abs(fract(atan(l.x, l.z) * 2.1) - 0.5), 0.2) * step(l.y, -0.3) * step(-1.05, l.y));
    }
    if (e > 0.5) {
      a = hex(0x36c4dc);
      e = 0.36 * (1.0 - J[25].w);
    }
  } else if (m < 4.5) {
    a = hex(0x5ff2ff);
    g = 0.4;
    e = (0.72 + 0.28 * f2 - 0.1 * n.z) * (1.0 - J[25].w);
  } else {
    a = mix(hex(0x1d1a18), hex(0x332c25), smoothstep(0.35, 0.7, f2));
    a = mix(a, hex(0xa89c86), edge * 0.55);
    g = 0.7;
  }
  a *= mix(0.55, 1.0, smoothstep(0.1, 0.75, ao)) * (1.0 - 0.45 * max(0.0, cav));
  if (m > 3.5 && m < 4.5 || e > 0.3) a = mix(m < 4.5 ? hex(0x5ff2ff) : a, hex(0x141a22), J[25].w);
  o0 = vec4(n.x, n.y, -p.z * uDeep, 1);
  o1 = vec4(sqrt(clamp(a, 0.0, 1.0)), g);
  o2 = vec4(clamp(e, 0.0, 1.0), ao * ao, m / 8.0, 1);
}
