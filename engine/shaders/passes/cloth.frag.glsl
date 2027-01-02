#include "../common/noise.glsl"
// The field is not drawn. What is drawn is the light that comes through it: bent where it moves, gathered into soft threads where it is folded, and nothing at all where it is at rest.
in vec2 vP, vQ;
out vec4 o;
uniform sampler2D uStill, uLens, uFlow;
uniform float uT;
uniform vec4 uHero, uAt, uBurst, uFeet[4], uStrand[4], uTaut[4];
uniform float uLeak, uEmber, uHush;
uniform vec2 uSize;
uniform vec3 uRose, uBack;
uniform vec2 uRest;
#include "../common/noise.glsl"
#include "./hers.glsl"
uniform float uBass; /* -1..1: her web swells and sinks with the bass */
#include "./pool.glsl"
uniform vec3 uEye;
uniform vec4 uLane;
/* where her harp has its middle, how its first strands run, how much of it is there */
uniform vec2 uKey[6]; /* three notes one way and three across: how tight, how hard it strikes */
uniform vec4 uRift[8];
// Torn open from below: a ragged black hole with an edge of pale silk, and cracks that run on into the web.
vec3 rift(vec3 c, vec2 P) {
  for (int i = 0; i < 8; i++) {
    vec4 R = uRift[i];
    if (R.z <= 0.0) continue;
    vec2 q = P - R.xy;
    float d = length(q);
    if (d > 46.0) continue;
    float a = atan(q.y, q.x),
      r = R.z * (9.0 + 9.0 * vn(vec2(cos(a), sin(a)) * 2.6 + R.w * 9.0)),
      arm = abs(sin(a * 3.5 + R.w + 0.05 * d * sin(R.w * 5.0))) * d * 0.29,
      on = smoothstep(r * (1.5 + 1.3 * vn(vec2(floor(a * 1.1141 + R.w), R.w))), r, d);
    c *= smoothstep(r - 2.0, r, d);
    c +=
      vec3(0.62, 0.55, 0.57) *
      R.z *
      (exp(-(d - r) * (d - r) / 0.8) * 0.5 + step(r, d) * on * exp(-arm * arm * 3.0) * 0.34);
  }
  return c;
}
// Her harp, strands that burn like lasers. Each begins as a hair of light, swells while it is drawn tight and flares when it snaps. Its glow ends about where it stops hurting (DANCE.half), so he is safe where no light falls. When it snaps it also whips up, higher than he could jump.
vec3 harp(vec2 P) {
  vec3 c = vec3(0.0);
  float far = exp(-dot(P - uHero.xy, P - uHero.xy) / 90000.0);
  for (int d = 0; d < 2; d++)
    for (int j = 0; j < 3; j++) {
      float h = float(j) * 9.0,
        a = uLane.z + float(d) * 1.5707963;
      vec2 q = mix(P, uEye.xz, h / uEye.y) - uLane.xy;
      float s = (q.x * cos(a) - q.y * sin(a)) / 48.0,
        f = floor(s),
        u = q.x * sin(a) + q.y * cos(a),
        px = max(fwidth(q.x), fwidth(q.y));
      for (int k = 0; k < 2; k++) {
        float i = f + float(k),
          off = (s - i) * 48.0;
        vec2 K = uKey[d * 3 + int(mod(i, 3.0) + 0.5)];
        if (K.x + K.y <= 0.0) continue;
        float x = K.x * K.x,
          l = abs(off - (1.0 - 0.6 * K.x) * 3.5 * sin(u * 0.05 + i * 1.7) * sin(uT * 47.0 + i * 2.1) * step(K.y, 0.01));
        if (j == 0) {
          float w = max(0.45 + 0.9 * x + 1.3 * K.y, px * 0.75),
            r = mix(3.0 + 9.5 * K.x, 14.5, K.y),
            flow = 0.9 + 0.1 * sin(u * 0.09 - uT * 19.0 + i * 2.0);
          c +=
            (uRose *
              (exp(-l * l / (r * r)) * (0.07 * smoothstep(0.0, 0.06, K.x) + 0.4 * x + 0.85 * K.y) +
                exp(-l / (r * 0.28)) * (0.1 * K.x + 0.35 * x + 0.6 * K.y)) +
              mix(uRose, vec3(1.0, 0.9, 0.92), 0.35 + 0.65 * max(x, K.y)) *
                exp(-l * l / (w * w)) *
                (0.16 * smoothstep(0.0, 0.06, K.x) + 1.1 * x + 2.1 * K.y)) *
            flow;
        } else
          c += mix(uRose, vec3(1.0, 0.9, 0.92), 0.4) * K.y * exp(-l * l / max(1.2, px * px)) * (0.55 - 0.18 * float(j));
      }
    }
  return c * far * uLane.w;
}
// Her web in black space: one huge web near enough to be read, two more far below, all of silk that is nearly out. It is brighter where it runs square to the light, and a slow pulse goes out along it from the middle.
vec3 blood(vec2 P, float e, vec2 bend) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float D = float[3](6.0, 170.0, 520.0)[i],
      z = (uEye.y + D) / uEye.y,
      S = float[3](1.0, 2.3, 4.6)[i],
      fi = float(i);
    vec2 p = uEye.xz + (P + bend - uEye.xz) * z;
    float T0 = since(p) - D / 300.0,
      k = uWeb.z > 0.0 ? smoothstep(0.7, 3.0, T0) : 0.0;
    if (k <= 0.0) continue;
    float px = max(fwidth(p.x), fwidth(p.y)),
      far = float[3](1.0, 0.3, 0.12)[i];
    vec2 hub = uWeb.xy + float[3](0.0, 150.0, -330.0)[i] * vec2(1.0, -0.7),
      to,
      way;
    float d = strand((p - hub) / S, fi + 1.0, to, way) * S,
      r = length(p - hub);
    vec2 L = uHero.xy + vec2(sin(uT * 0.17 + fi), cos(uT * 0.13 + fi * 2.0)) * 150.0 * z;
    float sq = abs(dot(way, normalize(p - L + 0.01))),
      gl = pow(1.0 - sq, 3.0),
      sure = 0.1 + 0.9 * smoothstep(0.22, 0.74, vn(p * 0.009 / S + vec2(uT * 0.05, -uT * 0.04)));
    float w = max(0.62 * S, px * 0.9),
      core = w * w / (d * d + w * w);
    core *= core * min(1.0, 0.62 * S / px + 0.3);
    float glow = exp(-d / (5.5 * S)),
      pu = pow(0.5 + 0.5 * sin(r * 0.02 / S - uT * 1.15 + fi), 5.0),
      heat = clamp(0.25 + 0.55 * gl + 0.75 * pu + 0.3 * uBass, 0.0, 1.5);
    vec3 dark = vec3(0.07, 0.0022, 0.006),
      lit = vec3(0.36, 0.02, 0.032);
    c +=
      (mix(dark, lit, heat * 0.8) * core * (0.35 + 0.9 * heat) * 1.15 +
        vec3(0.03, 0.0006, 0.002) * glow * (0.12 + 0.95 * pu + 0.55 * max(0.0, uBass)) +
        vec3(0.7, 0.22, 0.18) * core * e * 0.35) *
      sure *
      k *
      far;
  }
  return c;
}
void main() {
  vec4 m = texture(uStill, vQ),
    l = texture(uLens, vQ);
  vec2 g = l.xy;
  float bend = length(g),
    far = length(vP - uHero.xy),
    near = exp(-far * far / 3400.0);
  float hole = smoothstep(-3.0, -15.0, m.x);
  vec2 e = min(vQ, 1.0 - vQ);
  float edge = smoothstep(0.0, 0.13, min(e.x, e.y));
  vec4 fl = texture(uFlow, vQ);
  vec3 c = vec3(0.0004, 0.0004, 0.0006);
  vec3 n = normalize(vec3(-g.x, 1.6, -g.y));
  float key = max(0.0, dot(n, normalize(vec3(-0.55, 0.5, -0.55))));
  float back = exp(-far * far / 90000.0);
  // The glow a blow leaves behind, soft and blue, until the current has carried it off.
  c += vec3(0.0035, 0.0036, 0.0046) * fl.z * fl.z / (1.0 + fl.z * fl.z) * 0.7 * back;
  c += vec3(0.0006, 0.0042, 0.0055) * near;
  if (uWeb.z > 0.0)
    c +=
      blood(wound(vP), fl.z, fl.xy * 0.1 - g * 9.0 / (1.0 + 0.5 * bend)) * uWeb.w * (0.25 + 0.75 * back) * (1.0 - hole);
  // The softer pictures: what nothing stands on steps back, and bright threads give up some of their light.
  c *= 1.0 - uRest.x * 0.35 * (1.0 - near) - uRest.y * 0.15;
  // The ridge: a wall of clear glass. Its flanks throw the light aside, and the one colour that hurts burns in its edge.
  float up = smoothstep(7.0, 20.0, m.x),
    r = clamp(m.z, 0.0, 1.0),
    face = max(0.0, dot(n, normalize(vec3(-uBack.x, 0.55, -uBack.z)))),
    turn = 1.0 - n.y;
  float flank = up * smoothstep(0.02, 0.22, turn);
  c *= 1.0 + 1.6 * flank;
  c +=
    (vec3(0.04, 0.042, 0.052) * (0.25 + face * face) + vec3(0.2, 0.24, 0.38) * pow(key, 5.0)) * flank +
    uRose * 0.16 * up * up * up;
  c = mix(c, c * 0.5 + uRose * (0.1 + 0.45 * r), smoothstep(0.04, 0.5, r) * 0.9);
  c += uRose * 0.95 * smoothstep(0.34, 0.8, r) + vec3(1.0, 0.8, 0.84) * smoothstep(0.52, 1.0, r) * 0.7;
  // One great light where it stands, when a form breaks out of another. Its legs stand in the way of it and throw long shadows; before that it only gets out between them.
  if (uBurst.w + uLeak > 0.0) {
    vec2 q = vP - uBurst.xy;
    float d = length(q),
      S = 1.0;
    for (int i = 0; i < 4; i++)
      for (int j = 0; j < 2; j++) {
        vec2 F = (j == 0 ? uFeet[i].xy : uFeet[i].zw) - uBurst.xy;
        float L = max(length(F), 1.0),
          along = dot(q, F) / L,
          off = abs(q.x * F.y - q.y * F.x) / L,
          w = 1.2 + 3.4 * max(along, 0.0) / L;
        S *= 1.0 - 0.86 * smoothstep(w * 1.35, w * 0.6, off) * smoothstep(L * 0.35, L * 0.7, along);
      }
    float in1 = smoothstep(uBurst.z, uBurst.z * 0.72, d),
      lip = exp(-pow((d - uBurst.z * 0.9) / 16.0, 2.0)),
      web = smoothstep(0.0, 0.05, dot(c, vec3(0.33)));
    vec3 cold = mix(vec3(0.62, 0.52, 0.86), vec3(1.0, 0.93, 0.9), exp(-d * d / 16000.0)),
      hot = mix(vec3(1.0, 0.13, 0.07), vec3(1.0, 0.84, 0.7), exp(-d * d / 14000.0) * smoothstep(0.16, 0.5, uBurst.w)),
      tint = mix(cold, hot, uEmber);
    c +=
      tint *
        uBurst.w *
        (in1 *
          (mix(0.16, 0.5, uEmber) + 0.35 * web + mix(1.1, 0.5, uEmber) * exp(-d * d / mix(16000.0, 9000.0, uEmber))) *
          S +
          0.8 * lip) +
      uRose * 0.25 * uBurst.w * exp(-max(0.0, d - uBurst.z) / 40.0) * (1.0 - in1);
    if (uLeak > 0.0) {
      vec2 e1 = q / max(d, 1.0);
      float gap = vn(e1 * 2.3 + vec2(uT * 0.35, 7.0)) * 0.65 + vn(e1 * 6.1 - vec2(3.0, uT * 0.8)) * 0.35,
        ray = smoothstep(0.74 - 0.34 * uLeak, 0.86 - 0.24 * uLeak, gap);
      c +=
        mix(vec3(0.95, 0.05, 0.03), vec3(1.0, 0.8, 0.62), exp(-d / 34.0)) *
        uLeak *
        S *
        (ray * exp(-d / 105.0) * 1.5 + 0.5 * exp(-d * d / 500.0));
    }
  }
  c *= 1.0 - 0.97 * hole * (1.0 - 0.75 * min(1.0, uBurst.w));
  c *= 1.0 - 0.72 * uHush * (1.0 - 0.6 * near);
  // The strands of its web. They tremble before they tear.
  for (int i = 0; i < 4; i++) {
    vec4 A = uStrand[i],
      Q = uTaut[i];
    if (Q.x <= 0.0) continue;
    vec2 D = A.zw - A.xy;
    float L = max(length(D), 1.0);
    D /= L;
    vec2 q = vP - A.xy;
    float u = dot(q, D),
      s = q.x * D.y - q.y * D.x,
      in1 = smoothstep(0.0, 12.0, u) * smoothstep(L, L - 12.0, u),
      b = Q.z * sin(u * 0.11 - uT * 46.0) * sin(3.14159 * clamp(u / L, 0.0, 1.0)),
      d = abs(s - b * (1.0 - Q.y)),
      w = max(0.7, fwidth(s) * 0.8);
    c +=
      in1 *
      Q.x *
      (mix(vec3(0.88, 0.8, 0.76) * 0.75, vec3(1.0, 0.86, 0.88), Q.y) * w / (d * d / w + w) +
        uRose * (0.05 * exp(-d / 7.0) * (1.0 - Q.y) + Q.y * (1.1 * smoothstep(10.0, 4.0, d) + 0.5 * exp(-d / 10.0))) +
        vec3(1.0, 0.8, 0.84) * Q.y * smoothstep(5.0, 1.0, d));
  }
  if (uLane.w > 0.0) c = c * (1.0 - 0.9 * uLane.w) + harp(vP);
  c = rift(c, vP);
  if (uWring.x + uWring.y + uWring.z > 0.0) c = strain(c, vP);
  if (uFig[0].y > 0.0) {
    float px = max(fwidth(vP.x), fwidth(vP.y));
    vec3 s = pool(vP - g * 5.0 / (1.0 + bend), px, 1.0);
    // It hangs twice more in the deep.
    for (int i = 1; i < 3; i++) {
      float z = (uEye.y + 110.0 * float(i * i)) / uEye.y;
      s += pool(uEye.xz + (vP - uEye.xz) * z, px * z, 0.0) * (i == 1 ? 0.26 : 0.1);
    }
    c = c * (1.0 - 0.6 * uFig[0].y) + s * uFig[0].y;
  }
  o = vec4(c * edge, 1.0);
}
