// The start screen: a painted picture, cut into plate, hero, flash and name (tools/cover/cut.py), and brought to life. All places are in the picture's own 1920 x 1080 points, from the upper left.
in vec2 uv;
out vec4 o;
uniform sampler2D uPlate, uMap, uHero, uFlash, uTitle, uBat;
uniform vec2 uLook;
// uWoke: seconds since the first press, under 0 before it. uGo: seconds since the game was started, 0 not yet. uFire: his rifle, 0..1.
uniform float uT, uWoke, uGo, uFire;
const vec2 S = vec2(1920, 1080);
const vec2 MUZZLE = vec2(1512, 522);
const float BLOW = 5.2; // as in Cover.ts

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p),
    f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 1.7) * 0.17;
}
// 1 in the middle of an oval, 0 at its edge.
float oval(vec2 p, vec2 c, vec2 r) {
  vec2 d = (p - c) / r;
  float k = max(0.0, 1.0 - dot(d, d));
  return k * k;
}
vec4 cutout(sampler2D s, vec2 p) {
  vec2 q = p / vec2(textureSize(s, 0));
  return any(greaterThan(abs(q - 0.5), vec2(0.5)))
    ? vec4(0)
    : texture(s, q);
}
// Small bends in the paint: what is alive breathes, flaps and reaches. Gives back where to read.
vec2 bend(vec2 p) {
  float t = uT,
    breath = sin(t * 0.9);
  vec2 d = vec2(0);
  // the demon: its head swells, its lower jaw works
  float head = oval(p, vec2(1400, 150), vec2(520, 400));
  d += (p - vec2(1400, 120)) * 0.011 * breath * head;
  d.y += 9.0 * (0.5 + 0.5 * sin(t * 0.9 - 0.8)) * oval(p, vec2(1445, 430), vec2(230, 110));
  // the winged one hangs in the air and beats its wing
  float wing = oval(p, vec2(1720, 130), vec2(190, 260)),
    body = oval(p, vec2(1830, 250), vec2(260, 260));
  d += vec2(5.0 * sin(t * 0.7), 9.0 * sin(t * 1.3)) * body;
  d += vec2(0.06, 0.1) * (1790.0 - p.x) * sin(t * 1.3 + 2.2) * wing;
  // the one below: it strains towards him, and its claw opens
  d += vec2(-9.0, 5.0) * sin(t * 0.8 + 1.0) * oval(p, vec2(1620, 760), vec2(190, 190));
  d += vec2(-6.0, 4.0) * sin(t * 1.1) * oval(p, vec2(1830, 640), vec2(200, 190));
  d.y += 5.0 * max(0.0, sin(t * 1.1 + 0.7)) * oval(p, vec2(1770, 700), vec2(70, 60));
  // painted bats
  float a = oval(p, vec2(1711, 242), vec2(60, 42)),
    b = oval(p, vec2(1792, 406), vec2(72, 46)),
    c = oval(p, vec2(905, 492), vec2(130, 90));
  d.y += a * (4.0 * sin(t * 2.1) + (abs(p.x - 1711.0) - 14.0) * 0.5 * sin(t * 9.0));
  d.y += b * (5.0 * sin(t * 1.7) + (abs(p.x - 1792.0) - 16.0) * 0.5 * sin(t * 8.0 + 1.0));
  d.y += c * (5.0 * sin(t * 1.2) + (abs(p.x - 905.0) - 30.0) * 0.28 * sin(t * 5.0 + 2.0));
  return p - d;
}
vec3 plate(vec2 p, vec2 shift, float lit, float eyes) {
  // The sky lies far off, the hill near: each slides its own way.
  float deep = texture(uMap, p / S).g;
  p += shift * (1.0 - deep);
  vec2 q = bend(p);
  vec3 m = texture(uMap, q / S).rgb;
  // Smoke and fire really drift: the paint is carried along twice, and the two take turns.
  vec2 way = vec2(0.5 + 0.9 * (noise(q * 0.004 + 3.0) - 0.5), -0.75 + 0.9 * (noise(q * 0.0045) - 0.5)) * 46.0 * m.r;
  float f = fract(uT * 0.13 + 0.25 * noise(q * 0.006)),
    g = fract(f + 0.5);
  vec3 a = texture(uPlate, (q - way * (f - 0.5)) / S).rgb,
    b = texture(uPlate, (q - way * (g - 0.5)) / S).rgb;
  vec3 c = mix(a, b, abs(f * 2.0 - 1.0));
  // the fires burn
  float hot = smoothstep(0.3, 0.8, c.r) * m.r;
  c *= 1.0 + hot * (fbm(vec2(q.x * 0.006, q.y * 0.006 + uT * 0.9)) - 0.42) * 1.1;
  c *= 1.0 + 0.1 * m.r * (noise(vec2(uT * 2.3, q.x * 0.002)) - 0.5);
  // its eyes follow the pointer a little
  vec3 e = texture(uPlate, (q - uLook * vec2(5, 3) * m.b) / S).rgb;
  float burn = eyes * (0.95 + 0.14 * sin(uT * 1.7) + 0.12 * noise(vec2(uT * 5.0, 1)));
  c = mix(c * lit, e * burn * 1.12, m.b);
  float halo =
    exp(-length((q - vec2(1302, 166)) / vec2(1.5, 1)) / 46.0) +
    exp(-length((q - vec2(1506, 128)) / vec2(1.3, 1)) / 40.0);
  return c + vec3(0.75, 0.24, 0.03) * halo * eyes * 0.3;
}
// Sparks: three sheets, the near one big and quick.
vec3 embers(vec2 p, vec2 shift) {
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float k = float(i),
      size = mix(95.0, 210.0, k * 0.5),
      v = mix(38.0, 105.0, k * 0.5);
    vec2 q = p - shift * k * 0.7 + vec2(-uT * v * 0.45, uT * v);
    q.x += 14.0 * sin(q.y * 0.011 + uT * 0.5 + k);
    vec2 id = floor(q / size),
      at = (fract(q / size) - 0.5) * size;
    float h = hash(id + k * 17.0),
      h2 = hash(id + k * 31.0 + 5.0);
    at -= (vec2(h, h2) - 0.5) * size * 0.7;
    float on = step(0.62, hash(id * 1.3 + k)) * smoothstep(0.1, 0.5, 0.5 + 0.5 * sin(uT * (1.0 + 2.5 * h) + h2 * 40.0));
    at = vec2(at.x + at.y * 0.4, at.y * 0.62);
    float r = mix(1.5, 3.2, k * 0.5) * (0.6 + 0.7 * h2),
      d = length(at);
    c += on * (vec3(1, 0.62, 0.2) * smoothstep(r, r * 0.4, d) + vec3(0.9, 0.22, 0.04) * exp(-d / (r * 2.2)) * 0.4);
  }
  return c;
}
void main() {
  float w = uWoke,
    t = uT,
    go = uGo > 0.0 ? smoothstep(0.0, 0.5, uGo) : 0.0;
  // Before the press only his lights. They go out, its eyes slowly begin to glow in the black, the name burns into being, the picture comes up out of the dark, and the first shot lights it fully.
  float his =
      w < 0.0
        ? 0.36
        : w < 2.0
          ? 0.36 * smoothstep(0.5, 0.0, w)
          : smoothstep(3.3, 3.6, w) * (w > 3.9 ? 1.0 : 0.6 + 0.4 * step(0.3, fract(w * 8.0))),
    lit =
      w < 0.0
        ? 0.02
        : 0.02 * smoothstep(0.5, 0.0, w) +
        0.6 * pow(smoothstep(2.9, BLOW + 0.3, w), 1.6) +
        0.4 * smoothstep(BLOW, BLOW + 0.12, w) +
        0.45 * exp(-max(0.0, w - BLOW) * 3.0) * step(BLOW, w),
    eyes = w < 0.0 ? 0.0 : pow(smoothstep(0.35, 2.9, w), 1.7);
  float fire = uFire * (0.9 + 0.2 * noise(vec2(t * 13.0, 2)));
  vec2 p = vec2(uv.x, 1.0 - uv.y) * S,
    shift = uLook * vec2(11, 6) + vec2(7.0 * sin(t * 0.21), 4.0 * sin(t * 0.17 + 1.0));
  // A little closer than the picture, so that it can slide; on Start the camera goes for the muzzle.
  p = (p - vec2(1100, 520)) / (1.025 + 0.16 * go * go) + vec2(1100, 520);

  vec3 c = plate(p, shift, lit, eyes);
  // bats, far off, past the moon
  for (int i = 0; i < 4; i++) {
    float k = float(i),
      at = fract(t * (0.021 + 0.005 * k) + k * 0.29 + 0.1);
    vec2 b = vec2(mix(1180.0, 380.0, at), 250.0 + 42.0 * k - 190.0 * at + 26.0 * sin(t * 0.8 + k * 2.0)) - shift;
    vec2 q = (p - b) / (0.34 + 0.09 * k);
    q.y += abs(q.x) * 0.55 * sin(t * (8.0 + k) + k * 2.0);
    vec4 s = cutout(uBat, q + vec2(57, 40));
    c = mix(c, s.rgb * 0.35 * lit, s.a * smoothstep(0.0, 0.12, at) * smoothstep(1.0, 0.8, at) * 0.9);
  }
  // the light of the shots on everything near them
  float far = length((p - MUZZLE) * vec2(0.8, 1.0));
  float glow = exp(-far / 210.0);
  c *= mix(1.0 - 0.45 * exp(-far / 260.0), 1.0 + 0.35 * glow, fire);
  c += vec3(1, 0.36, 0.07) * glow * fire * 0.16;

  // black smoke rolls over the left side, where the name and the menu stand
  float sm = fbm(vec2(p.x * 0.0026 - t * 0.045, p.y * 0.0038 + t * 0.03) + 0.9 * fbm(p * 0.002 + t * 0.02));
  float left = smoothstep(1150.0, 250.0, p.x + 260.0 * (sm - 0.5));
  c *= 1.0 - left * mix(0.25, 0.8, smoothstep(0.35, 0.68, sm));
  c *= 1.0 - 0.45 * smoothstep(700.0, 300.0, p.x) * smoothstep(440.0, 620.0, p.y);

  // The name: iron with lava in its cracks.
  vec2 tp = (p - shift * 0.35 - vec2(34, 84)) / 0.757;
  float ts = 1.0;
  vec4 n = cutout(uTitle, tp);
  // It burns into being: from many small places the fire eats outwards, and the iron behind it is white hot, then red, then cold.
  float burn = (max(w, 0.0) - 2.1) / 1.9 - (fbm(tp * 0.011) * 1.1 + 0.35 * (noise(tp * 0.07) - 0.5) - 0.1);
  float there = w < 0.0 ? 0.0 : smoothstep(0.0, 0.05, burn),
    ember = there * exp(-max(burn, 0.0) * 3.4);
  c *= 1.0 - 0.6 * cutout(uTitle, tp - vec2(-8, 22)).a * there;
  if (w > 1.9 && w < 6.5) {
    float lick = fbm(vec2(tp.x * 0.022, tp.y * 0.013 + t * 3.1)),
      sway = 16.0 * (noise(vec2(tp.y * 0.03 + t * 3.0, tp.x * 0.01)) - 0.5);
    float f = 0.0;
    for (int i = 1; i <= 7; i++) {
      float k = float(i);
      f = max(f, cutout(uTitle, tp + vec2(sway * k * 0.28, 7.5 * k)).a * (1.1 - 0.14 * k));
    }
    f *= smoothstep(0.34, 0.72, lick) * smoothstep(-0.12, 0.1, burn) * exp(-max(burn - 0.15, 0.0) * 2.6);
    c += vec3(1.5, 0.42, 0.05) * f + vec3(0.7, 0.55, 0.15) * f * f;
  }
  n *= there;
  if (n.a > 0.0) {
    float heat = smoothstep(0.2, 0.62, n.r / max(n.a, 0.02) - n.b / max(n.a, 0.02) * 1.15);
    float along = tp.x / 1380.0;
    // it wells up slowly, and every stretch has its own pulse
    float pulse =
      0.72 + 0.4 * sin(t * 1.15 - along * 7.0) * 0.5 + 0.55 * (fbm(vec2(tp.x * 0.012, tp.y * 0.012 + t * 0.35)) - 0.3);
    vec3 iron = n.rgb * mix(0.4, 1.0, smoothstep(3.2, BLOW, w));
    vec3 lava = n.rgb * vec3(1.15, 1.05, 1.0) * pulse * 1.35;
    vec3 x = mix(iron, lava, heat);
    x +=
      n.a *
      (0.25 + 1.4 * dot(n.rgb, vec3(0.4))) *
      (vec3(1.3, 0.36, 0.05) * ember + vec3(0.9, 0.8, 0.5) * ember * ember * ember);
    // a glint runs along its edges now and then
    float run = fract(t / 6.5 - 0.35) * 2.6 - 0.6,
      band = exp(-pow((along + tp.y * 0.00035 - run) * 15.0, 2.0));
    float edge = smoothstep(0.34, 0.7, dot(n.rgb, vec3(0.3, 0.5, 0.2)) * (1.0 - heat));
    x += vec3(1, 0.86, 0.7) * band * edge * 0.85 * step(BLOW, w);
    c = c * (1.0 - n.a) + x;
  }

  // He himself. He breathes, and the rifle kicks.
  float up = smoothstep(900.0, 420.0, p.y);
  // His feet stay on the rock, his shoulders are nearer.
  vec2 h = p + shift * 0.3 * up;
  h += vec2(-0.6, 2.6) * up * sin(t * 1.25) + vec2(1.5, 0.3) * up * fire * (0.8 + 0.4 * noise(vec2(t * 13.0, 4)));
  vec4 r = cutout(uHero, h - vec2(800, 255));
  float cyan = smoothstep(0.06, 0.4, min(r.g, r.b) - r.r),
    warm = smoothstep(0.02, 0.3, r.r - r.b);
  float heart = 0.9 + 0.16 * sin(t * 1.25 + 0.6);
  vec3 him =
    r.rgb *
    mix(lit * mix(1.0, mix(0.62, 1.15, fire), exp(-length(h - MUZZLE) / 330.0) + 0.25 * warm), his * heart * 1.1, cyan);
  // the end of the barrel cools between the bursts
  him = mix(
    him,
    vec3(0.5, 0.2, 0.13) * dot(him, vec3(0.5)),
    (1.0 - fire) * (1.0 - cyan) * exp(-pow(length(h - MUZZLE) / 70.0, 2.0))
  );
  // before the press a thin light still shows his shape
  him += r.rgb * vec3(0.1, 0.16, 0.2) * (w < 0.0 ? 1.0 : smoothstep(0.5, 0.0, w));
  c = c * (1.0 - r.a) + him;

  // the flash itself
  vec2 fp =
    (h - MUZZLE) /
      (0.84 + 0.22 * fire * vec2(1.0 + 0.5 * noise(vec2(t * 19.0, 6)), 0.8 + 0.5 * noise(vec2(t * 15.0, 8)))) +
    MUZZLE;
  c += cutout(uFlash, fp - vec2(1470, 400)).rgb * fire * 1.1;

  c += embers(p, shift) * mix(0.0, 1.0, smoothstep(2.0, 4.0, w)) * (0.45 + 0.55 * smoothstep(300.0, 1000.0, p.x));
  // corners fall away
  vec2 v = (uv - 0.5) * vec2(1.75, 1.5);
  c *= 1.0 - 0.5 * smoothstep(0.62, 1.25, length(v));
  // Start: one bright blow, then it goes dark for the game.
  if (uGo > 0.0) c = c * (1.0 + 1.6 * exp(-uGo * 9.0)) * mix(1.0, 0.16, smoothstep(0.16, 0.5, uGo));
  o = vec4(max(c, 0.0), 1);
}
