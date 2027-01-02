#include "../../../engine/shaders/common/noise.glsl"
// The start screen's picture. Every figure is a flat layer that knows which way each of its points faces (tools/cover), so the light on it is alive. Light, glow in alpha.
in vec2 uv;
out vec4 o;
uniform sampler2D uJaw,
  uGiant,
  uEyes,
  uSpider,
  uHill,
  uHero,
  uTitle,
  uJawM,
  uGiantM,
  uEyesM,
  uSpiderM,
  uHillM,
  uHeroM,
  uTitleM;
uniform vec2 uRes, uLook;
// uWoke: seconds since the first press, under 0 before it. uKick: the song's drum, 0..1. uGo: seconds since the game was started, 0 not yet.
uniform float uT, uWoke, uKick, uGo, uGape;
const vec2 SIZE = vec2(1040, 585);
const vec2 SUN = vec2(196, 44);
struct Skin {
  vec3 n, c;
  float ao, em, gl, on;
};
// The same pictures in every pair of files, see tools/cover/bake.ts.
Skin skin(sampler2D s, sampler2D mask, vec2 q, vec2 size) {
  Skin k = Skin(vec3(0, 0, 1), vec3(0), 0.0, 0.0, 0.0, 0.0);
  vec2 u = q / size;
  if (u.x < 0.001 || u.y < 0.001 || u.x > 0.999 || u.y > 0.999) return k;
  u.y = 1.0 - u.y;
  vec3 m = texture(mask, u).rgb;
  u.x *= 0.5;
  k.on = smoothstep(0.25, 0.75, m.b);
  if (k.on <= 0.0) return k;
  vec3 a = texture(s, u).rgb,
    b = texture(s, u + vec2(0.5, 0)).rgb;
  k.n.xy = (a.rg * 255.0 - 128.0) / 127.0;
  k.n.z = sqrt(max(0.02, 1.0 - dot(k.n.xy, k.n.xy)));
  k.ao = a.b;
  k.c = b * b;
  k.em = m.r * smoothstep(0.03, 0.12, m.r);
  k.gl = m.g;
  return k;
}
float flick(float s) {
  return 0.86 + 0.14 * sin(uT * 7.3 + s) * sin(uT * 4.1 + s * 2.3) + 0.08 * sin(uT * 17.0 + s);
}
// sunk: how much of the smoke between us and it lies over it.
vec3 lit(Skin k, vec2 p, float fire, float cold, float back) {
  vec2 w = normalize(SUN - p + 0.01);
  float rim = pow(max(0.0, dot(k.n.xy, w)), 1.5) * pow(1.0 - k.n.z, 1.1),
    low = max(0.0, dot(k.n, normalize(vec3(0.25, -0.8, 0.5)))) * smoothstep(190.0, -270.0, p.y),
    key = max(0.0, dot(k.n, normalize(vec3(-0.62, 0.62, 0.48)))),
    h = pow(max(0.0, dot(k.n, normalize(vec3(-0.35, 0.42, 0.85)))), 26.0) * k.gl;
  key = (floor(key * 7.0) + smoothstep(0.3, 0.7, fract(key * 7.0))) / 7.0;
  float ao = 0.12 + 0.88 * k.ao;
  return ao *
    (k.c *
      (vec3(0.5, 0.66, 0.95) * (key * key * 2.5 * cold + 0.02) +
        vec3(2.4, 0.36, 0.07) * low * 1.5 * fire * flick(p.x * 0.01)) +
      vec3(0.55, 0.7, 0.95) * h * 0.22 * cold) +
  vec3(1.3, 0.24, 0.05) * rim * back * (0.35 + 0.65 * k.ao);
}
vec3 burning(float e) {
  return mix(vec3(0.9, 0.05, 0.01), vec3(2.2, 1.0, 0.3), smoothstep(0.35, 1.0, e)) * e;
}
void main() {
  vec2 p = (uv - 0.5) * vec2(960, 540);
  // 0 in the dark, 1 awake. His eyes come first, one after the other; then the sun breaks out behind him and lights everything.
  float w = uWoke,
    up = w < 0.0 ? 0.0 : smoothstep(1.15, 1.45, w) * (1.0 + 1.5 * exp(-max(0.0, w - 1.3) * 2.6)),
    dawn = min(up, 1.0),
    blow = w > 1.15 ? exp(-(w - 1.15) * 4.0) : 0.0,
    go = uGo > 0.0 ? smoothstep(0.0, 0.5, uGo) : 0.0;
  p += blow * 7.0 * vec2(sin(uT * 71.0), cos(uT * 59.0));
  p *= 1.0 + 0.05 * (1.0 - dawn) - 0.12 * go * go;
  vec2 look = uLook * dawn,
    c0 = SIZE * 0.5;
  float glow = 0.0;

  // The storm round the black sun.
  vec2 q = p - SUN - look * -2.0;
  float r = length(q),
    a = atan(q.y, q.x),
    R = 205.0 + 3.0 * sin(uT * 0.5) + 4.0 * uKick,
    sw = a + 90.0 / (r * 0.35 + 60.0) * 3.0 + uT * 0.035;
  vec2 cs = vec2(cos(sw), sin(sw));
  float lr = log(r + 30.0) * 2.6,
    n1 = fbm(vec2(cs * 2.1 + lr * 0.9) + vec2(uT * 0.03, -uT * 0.045)),
    n2 = fbm(cs * 4.6 + lr * 2.2 + n1 * 1.7 - uT * 0.06),
    far = max(0.0, r - R),
    cor = exp(-far / 26.0) * step(R, r) + exp(-far / 120.0) * 0.5;
  vec3 c = mix(
    vec3(0.012, 0.005, 0.009),
    vec3(0.085, 0.006, 0.006),
    smoothstep(0.3, 0.8, n1) * smoothstep(0.2, 0.75, n2)
  );
  c += vec3(0.85, 0.06, 0.018) * pow(smoothstep(0.34, 0.86, n2), 2.2) * exp(-far / 120.0) * 0.5;
  c +=
    mix(vec3(0.62, 0.028, 0.012), vec3(2.3, 0.95, 0.3), exp(-far / 11.0)) * cor * (0.12 + 1.25 * n2 * n2 * 1.6) * 0.85;
  c *= smoothstep(R - 3.0, R + 3.0, r);
  c *= up;
  c += vec3(0.0035, 0.003, 0.006) * (0.5 + n1);

  float breath = sin(uT * 0.8);
  // The giant. Its jaw hangs on a hinge behind its cheeks.
  vec2 g = p - look * 3.0 + vec2(0.0, breath * 2.0) + c0,
    hinge = vec2(c0.x + 230.0, c0.y + 6.0);
  float open = uGape * (1.0 - 0.02 * breath);
  vec2 j = g - hinge;
  j.y = j.y + 16.0 * (1.0 - open) * smoothstep(0.0, -120.0, j.y) * -1.0;
  Skin k = skin(uJaw, uJawM, j + hinge, SIZE);
  float smoke = fbm(vec2(p.x * 0.006 + uT * 0.05, p.y * 0.009 - uT * 0.09)),
    veil = smoothstep(60.0, -260.0, p.y + 150.0 * (smoke - 0.5));
  vec3 haze = vec3(0.11, 0.008, 0.005) * (0.2 + smoke) * up;
  // Fire far down in its throat.
  float deep = smoothstep(95.0, 10.0, length((p - vec2(190, -112)) * vec2(1.0, 0.8))) * up;
  if (k.on > 0.0) {
    vec3 s = lit(k, p, up, 0.3 * dawn, 0.4 * up) + burning(k.em) * 0.5 * up;
    s += k.c * vec3(2.4, 0.5, 0.1) * deep * 1.6 * flick(3.0);
    c = mix(c, mix(s, haze, veil * 0.5), k.on);
  } else c += vec3(0.5, 0.05, 0.01) * deep * deep * (0.3 + n2);
  k = skin(uGiant, uGiantM, g, SIZE);
  if (k.on > 0.0) {
    vec3 s;
    if (k.gl > 0.9) {
      // Which eye, and how awake. Each iris slides after the pointer.
      float i = p.y > 190.0 ? 2.0 : p.x < 170.0 ? 0.0 : 1.0,
        lid = w < 0.0 ? 0.0 : smoothstep(0.0, 0.12, w - 0.25 - 0.24 * i),
        blink = smoothstep(0.0, 0.03, abs(fract(uT * 0.13 + 0.01 * i) - 0.5) - 0.004);
      Skin e = skin(
        uEyes,
        uEyesM,
        g - uLook * vec2(6.0, 4.0) - vec2((i < 0.5 ? 13.0 : 7.0) + 1.5 * sin(uT * 0.9 + sin(uT * 2.3)), 2.0),
        SIZE
      );
      float hot = e.em * lid * blink * (0.85 + 0.35 * uKick);
      s = e.c * (0.25 * dawn + 0.5 * lid) * (0.4 + e.n.z) + burning(hot) * 1.5;
      glow = hot * 0.9;
    } else {
      s = lit(k, p, up, 0.55 * dawn, 1.5 * up) + burning(k.em) * 0.5 * up;
      s += k.c * vec3(2.4, 0.5, 0.1) * deep * 0.8;
      glow = 0.0;
    }
    c = mix(c, mix(s, haze, veil * 0.55), k.on);
  }
  c += haze * 0.25 * smoke;

  // The spider climbs; what stands on the hill stays where it is.
  vec2 s0 = p - look * 7.0 + c0;
  float body = smoothstep(-210.0, 60.0, p.y);
  s0 += vec2(1.5 * sin(uT * 0.9 + p.x * 0.012), 3.5 * sin(uT * 1.25 + p.x * 0.006)) * body;
  k = skin(uSpider, uSpiderM, s0, SIZE);
  if (k.on > 0.0) {
    vec3 s = lit(k, p, up, 1.1 * dawn, 1.0 * up);
    float vein = k.em * (0.45 + 0.35 * sin(uT * 1.9 - p.x * 0.02) + 0.5 * uKick);
    s += burning(vein) * up;
    glow = mix(glow, vein * 0.5 * dawn, k.on);
    c = mix(c, mix(s, haze, 0.35 * smoothstep(-90.0, -260.0, p.y)), k.on);
  }
  // Smoke between it and the hill.
  float fog = fbm(vec2(p.x * 0.008 - uT * 0.07, p.y * 0.016 - uT * 0.05) + 9.0);
  c = mix(c, vec3(0.2, 0.016, 0.006) * up * (0.2 + fog), smoothstep(-90.0, -260.0, p.y + 90.0 * (fog - 0.5)) * 0.55);

  vec2 h = p - look * 11.0 + c0;
  k = skin(uHill, uHillM, h, SIZE);
  if (k.on > 0.0) {
    k.c *= vec3(0.27, 0.23, 0.22);
    vec3 s = lit(k, p, 0.16 * up, 0.62 * dawn, 1.9 * up);
    // His own light on what he stands on.
    vec2 d = p - vec2(-70, -195);
    s += k.c * vec3(0.05, 0.9, 1.15) * exp(-dot(d, d) / 5200.0) * (0.35 + 0.65 * k.n.y) * k.ao * 0.9;
    // Coals far inside some of the skulls.
    glow = mix(glow, 0.0, k.on);
    c = mix(c, s, k.on);
  }
  // He breathes, and stands still.
  vec2 m = h;
  m.y += 0.9 * sin(uT * 1.5) * smoothstep(-160.0, 0.0, p.y);
  k = skin(uHero, uHeroM, m, SIZE);
  if (k.on > 0.0) {
    vec3 s = lit(k, p, 0.45 * up, 0.3 + 1.9 * dawn, 3.4 * up);
    float edge = 1.0 - k.n.z;
    s += vec3(0.1, 0.16, 0.2) * edge * edge * max(0.0, dot(k.n.xy, vec2(-0.7, 0.7))) * 1.6;
    s +=
      vec3(0.75, 0.9, 1.1) *
      pow(max(0.0, dot(k.n, normalize(vec3(-0.45, 0.55, 0.7)))), 48.0) *
      k.gl *
      (0.25 + 0.5 * dawn);
    float e = k.em * (0.74 + 0.12 * sin(uT * 1.5 - p.y * 0.03) + 0.45 * uKick + 2.0 * go),
      // The mouth of his rifle is the only thing on him that is white-hot.
      mouth = smoothstep(17.0, 4.0, length(p - vec2(-20, -10)));
    if (k.em > 0.15)
      s =
        mix(vec3(0.015, 0.36, 0.55), vec3(0.16, 0.95, 1.15), smoothstep(0.35, 1.0, k.n.z * 0.6 + e * 0.5)) *
          (0.3 + 1.1 * e) +
        vec3(0.7, 0.5, 0.45) * mouth * e;
    glow = mix(glow, smoothstep(0.2, 0.9, e) * (0.35 + 0.4 * mouth), k.on);
    c = mix(c, s, k.on);
  }

  // Sparks off the fire, rising past everything.
  for (int i = 0; i < 3; i++) {
    float f = float(i),
      z = 46.0 + 26.0 * f;
    vec2 u = p + vec2(18.0 * sin(p.y * 0.012 + uT * 0.7 + f), -uT * (26.0 + 17.0 * f)) - look * (8.0 + 7.0 * f),
      id = floor(u / z),
      v = (fract(u / z) - 0.5) * z;
    float rnd = h21(id + f * 31.0);
    if (rnd > 0.72) {
      v -= (vec2(h21(id + 3.0), h21(id + 7.0)) - 0.5) * z * 0.7;
      float b =
        smoothstep(1.3 + 0.4 * f, 0.4, length(v)) *
        (0.5 + 0.5 * sin(uT * 6.0 * rnd + rnd * 40.0)) *
        smoothstep(230.0, -160.0, p.y);
      c += vec3(2.0, 0.6, 0.12) * b * up;
      glow = max(glow, b * dawn * 0.5);
    }
  }
  // Deep blacks, and what is lit stays lit.
  c *= 0.16 + 0.84 * smoothstep(0.0, 0.2, max(c.r, max(c.g, c.b)));
  // The side the words stand on stays dark and quiet.
  float calm = smoothstep(-90.0, -330.0, p.x) * smoothstep(150.0, 20.0, p.y);
  c *= 1.0 - 0.72 * calm;
  c *= 1.0 - 0.45 * smoothstep(120.0, -80.0, p.x) * smoothstep(20.0, 80.0, p.y);
  c *= 1.0 - 0.5 * smoothstep(0.55, 1.15, length((uv - 0.5) * vec2(1.5, 1.6)));

  // The name.
  vec2 t = p - vec2(-448, 62);
  const vec2 TS = vec2(540, 190);
  k = skin(uTitle, uTitleM, t, TS);
  float shade = skin(uTitle, uTitleM, t + vec2(-3.0, 5.0), TS).on;
  c *= 1.0 - 0.8 * shade;
  if (k.on > 0.0) {
    float y = t.y / TS.y,
      ridge = k.ao,
      key = max(0.0, dot(k.n, normalize(vec3(-0.45, 0.75, 0.45)))),
      warm = max(0.0, dot(k.n, normalize(vec3(0.35, -0.8, 0.35)))),
      wear = fbm(t * vec2(0.09, 0.035)),
      sweep = exp(-pow((t.x + t.y * 0.5 - mod(uT * 210.0, 2400.0)) / 20.0, 2.0)) * dawn;
    float crack = 1.0 - smoothstep(0.0, 0.05, abs(vn(t * vec2(0.055, 0.03) + 2.5 * vn(t * 0.06)) - 0.5)),
      pit = vn(t * 0.42);
    crack *= smoothstep(0.35, 0.6, vn(t * 0.021 + 4.0));
    vec3 bone = mix(vec3(0.1, 0.08, 0.085), vec3(0.95, 0.86, 0.74), smoothstep(0.22, 0.66, wear + 0.16 * (pit - 0.5))),
      s = bone * (0.045 + 2.1 * key * key * key + 0.1 * ridge * key);
    s *= mix(0.3, 1.0, dawn);
    // Below it is still hot from the fire it was broken out of, and the cracks run up from there.
    float heat = smoothstep(0.62, 0.08, y + 0.2 * (fbm(t * 0.03 + vec2(0, -uT * 0.35)) - 0.5)),
      live = crack * (0.25 + 0.75 * heat) * (0.55 + 0.45 * sin(uT * 1.3 + t.x * 0.02) + 0.7 * uKick);
    s = mix(s, vec3(0.62, 0.014, 0.008) * (0.12 + 1.7 * key * key + 0.75 * warm), heat * (0.35 + 0.65 * dawn));
    s *= 1.0 - 0.75 * crack;
    s += vec3(2.3, 0.5, 0.06) * live * up * 0.9;
    s += vec3(2.0, 0.42, 0.05) * heat * heat * smoothstep(0.5, 1.0, ridge) * (0.25 + 0.5 * uKick) * up;
    s += vec3(1.5, 0.26, 0.04) * warm * warm * 0.5 * up;
    s += vec3(1.0, 0.85, 0.7) * sweep * key * 0.9;
    s += vec3(2.0, 0.8, 0.3) * blow * 0.9;
    // A black line round every letter.
    s *= smoothstep(0.04, 0.2, ridge);
    c = mix(c, s, k.on);
    glow = mix(glow, live * 0.5 * dawn + heat * heat * ridge * 0.12 * dawn + blow * 0.4 + sweep * 0.12, k.on);
  }
  c *= 1.0 - 0.45 * go;
  o = vec4(c, glow);
}
