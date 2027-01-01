// The place smaller than an atom. Black, drawn in single dots like the plates that first caught such things, and everywhere eyes that are shut. The one across the sky is the largest.
// uMind: where the look rests on the stage, how far open the great eye is, and how much light its sky has.
uniform vec4 uMind;
uniform float uReach;
/**
 * A shut eye, one unit wide to each side. x: line work, y: the soft body of the ball under the lid, z: the opening, w: distance from the middle of the ball.
 */
vec4 lids(vec2 u, float open, float sd) {
  float x = u.x,
    arch = max(0.0, 1.0 - x * x),
    low = -0.3 * arch + 0.05 * x,
    up = low + open * 0.95 * pow(arch, 0.8),
    y = u.y,
    in1 = smoothstep(1.02, 0.94, abs(x));
  float ball = length(u * vec2(0.8, 1.05) - vec2(0.0, 0.1)),
    body = smoothstep(1.0, 0.2, ball);
  // folds of the lid, closer together towards the brow, and the lashes: long threads that sway
  float v = (y - up) / (0.16 + 0.75 * arch),
    folds =
      step(0.0, v) *
      smoothstep(1.5, 0.2, v) *
      pow(0.5 + 0.5 * cos(6.2832 * (v * 5.0 + 0.35 * vn(u * 4.0 + sd))), 7.0) *
      in1;
  float w = low - y,
    fan = x * 17.0 + w * (x * 7.0 + 1.2 * sin(uT * 0.6 + x * 3.0 + sd)),
    id = floor(fan),
    len = (0.22 + 0.3 * h11(id + sd * 7.0)) * (0.3 + arch),
    lash = step(0.0, w) * smoothstep(len, len * 0.2, w) * smoothstep(0.34, 0.08, abs(fract(fan) - 0.5)) * in1;
  float line = (exp(-abs(y - up) * 70.0) + exp(-abs(y - low) * 90.0)) * in1;
  return vec4(
    line * 0.8 + folds * 0.5 + lash * 0.75,
    body,
    step(low, y) * step(y, up) * step(abs(x), 1.0) * step(0.02, open),
    length(u - vec2(0.0, 0.02))
  );
}
/**
 * The colour law of the zone: x runs from deep violet through ash to a sick rose.
 */
vec3 pale(float x) {
  return mix(
    vec3(0.13, 0.05, 0.5),
    mix(vec3(0.6, 0.56, 0.7), vec3(0.62, 0.16, 0.42), smoothstep(0.6, 1.0, x)),
    smoothstep(0.0, 0.6, x)
  );
}
vec3 unseen(vec2 p) {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    cell = floor(uv * g);
  p = uView.xy + ((cell + 0.5) / g * 2.0 - 1.0) * uView.zw;
  vec3 d = ahead(p);
  vec2 q = d.xy / max(0.25, -d.z);
  if (d.z > -0.25) q *= 1.5;
  float t = uT,
    look = smoothstep(uReach * 1.6, uReach * 0.3, length(p - uMind.xy));
  float like = 0.0,
    tone = 0.2;
  vec3 c = vec3(0.0018, 0.0008, 0.006);
  // Waves from the corners of the great eye cross each other over the whole sky.
  vec2 e = (q - vec2(0.0, 0.17)) / vec2(0.62, 0.5);
  e.y += 0.015 * sin(t * 0.5);
  float a = length(e - vec2(-1.0, 0.0)),
    b = length(e - vec2(1.0, 0.0)),
    wave = 0.5 + 0.5 * cos((a - b) * 21.0),
    run = 0.5 + 0.5 * cos((a + b) * 17.0 - t * 1.1);
  like += 0.085 * wave * wave * run * smoothstep(3.6, 0.6, a + b - 1.4);
  tone = 0.12 + 0.25 * run;
  // The great eye.
  float o = uMind.z;
  vec4 E = lids(e, o, 3.0);
  like = max(like, max(E.x * (0.3 + 0.3 * run), E.y * 0.1 * (0.4 + wave)));
  tone = mix(tone, 0.55, min(1.0, E.x));
  if (E.z > 0.0) {
    /* a tall slit, like the black sun's, until it is wide awake */
    float r = length((e - vec2(0.0, 0.12)) * vec2(mix(3.4, 1.0, smoothstep(0.25, 1.0, o)), 1.0)),
      an = atan(e.y - 0.12, e.x),
      fib = 0.5 + 0.5 * cos(an * 36.0 + 6.0 * vn(vec2(an * 5.0, r * 6.0 - t * 0.4)));
    float ring = pow(0.5 + 0.5 * cos(r * 60.0 - t * 2.4), 3.0);
    like =
      smoothstep(0.2, 0.24, r) * (0.12 + 0.8 * fib * ring * smoothstep(0.62, 0.3, r) + 0.3 * smoothstep(0.55, 0.95, r));
    tone = 0.4 + 0.6 * smoothstep(0.6, 0.22, r);
    c += vec3(0.5, 0.42, 0.6) * exp(-abs(r - 0.22) * 60.0) * o;
  }
  // The small ones. They are shut where you look; behind your back a few lift their lids a little.
  for (int i = 0; i < 2; i++) {
    float S = i == 0 ? 5.2 : 11.0;
    vec2 w = (q + vec2(uSkyLens.z * (i == 0 ? 0.00012 : 0.00006), 0.0)) * S + float(i) * 7.3,
      id = floor(w),
      r = h22(id + 3.0);
    if (r.x < 0.42) continue;
    vec2 f = fract(w) - 0.5 - (r.yx - 0.5) * 0.3;
    float an = (r.y - 0.5) * 1.1,
      keep = smoothstep(1.35, 1.75, length((id + 0.5 - float(i) * 7.3) / S / vec2(0.62, 0.42)));
    f = rot(an) * f / (0.3 + 0.1 * r.x);
    if (abs(f.x) > 1.15 || abs(f.y) > 1.1) continue;
    float lift = smoothstep(0.55, 0.9, sin(t * (0.13 + 0.2 * r.y) + r.x * 40.0)) * (1.0 - look) * 0.55;
    vec4 s = lids(f, lift, r.x * 9.0);
    float k = i == 0 ? 1.1 : 0.7;
    like = max(like, keep * k * (s.x + s.y * 0.1));
    tone = mix(tone, 0.45, min(1.0, s.x) * keep);
    if (s.z > 0.0 && keep > 0.5) {
      float z = length(f - vec2(0.12 * sin(t * 0.4 + r.x * 9.0), 0.1));
      like = smoothstep(0.13, 0.17, z) * smoothstep(0.5, 0.3, z) * k * 1.4;
      tone = 0.5;
    }
  }
  // Dots: each one appears where it is likely to, then somewhere else.
  float h = h21(cell + 11.0),
    beat = h21(cell * 1.3 + floor(t * (1.2 + 2.0 * h) + h * 7.0));
  c += pale(tone) * step(beat, like) * (0.16 + 0.3 * min(1.0, like * 1.4));
  // The look itself clears the dark a little: what it falls on is plain and still.
  return c * uMind.w + vec3(0.012, 0.01, 0.022) * look * max(0.3, uMind.w);
}
vec3 unseenAir(vec2 p) {
  return vec3(0.008, 0.004, 0.024);
}
/**
 * Only the look gives light: whatever is real is lit from where you are looking, and keeps a cold violet edge from above so it is never lost.
 */
vec3 unseenLight(vec4 g0, vec3 al, vec4 g2, float gloss, vec2 p) {
  if (g2.z < 0.06) return vec3(0);
  vec3 n = vec3(g0.xy, sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy)))),
    L = vec3(uMind.xy - p, 48.0 - g0.z * 0.4);
  float d = length(L),
    k = 1.0 / (1.0 + pow(d / (uReach * 1.1), 2.0));
  L /= d;
  float w = max(0.0, (dot(n, L) + 0.15) / 1.15),
    h = pow(max(0.0, dot(n, normalize(L + vec3(0, 0, 1)))), mix(10.0, 50.0, gloss));
  vec3 up = normalize(vec3(0.2, 0.9, 0.35));
  float r = pow(1.0 - n.z, 1.4) * max(0.0, dot(n, up));
  // Real things must be the plainest in the picture, so dark skin is lifted; the edge that faces up is hard and bright: here you can stand.
  vec3 skin = al / (al + 0.16);
  float a = max(0.0, dot(n, up)),
    lip = smoothstep(0.35, 0.7, n.y) * smoothstep(0.95, 0.6, n.z);
  return (vec3(1.0, 0.93, 0.82) * (skin * w * 1.5 + h * gloss * 0.6) * k +
    vec3(0.4, 0.3, 0.95) * (r * 0.6 + skin * a * 0.34) +
    vec3(0.8, 0.76, 1.0) * lip * 0.3) *
  (0.25 + 0.75 * g2.y);
}
