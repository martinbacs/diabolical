#include "../common/noise.glsl"
// Everything meets here: architecture, creature, player, light, smoke and the things crawling under the surface.
in vec2 uv;
out vec4 o;
uniform sampler2D uW0, uW1, uW2, uS0, uS1, uS2, uH0, uH1, uH2, uL0, uL1, uL2, uF0, uF1, uF2;
uniform vec4 uView, uLP[8], uLC[8], uFBox;
uniform vec3 uHazeIn, uHazeOut, uFire, uBloodC, uVeinA, uVeinB, uAmbC, uSmokeC;
uniform vec2 uCam, uAlong, uWin, uRes;
uniform float uT,
  uAmb,
  uHaze,
  uShafts,
  uScat,
  uSmoke,
  uFlow,
  uFlowSpeed,
  uIrid,
  uWet,
  uRelief,
  uCel,
  uGrid,
  uGround,
  uSky,
  uHurt,
  uRim,
  uHeroLight,
  uFrame,
  uBeat,
  uCalm,
  uOpen,
  uQuiet;
uniform vec4 uCasts[4];
#if !defined(STORM) &&                                                                                                 \
    !defined(THROAT) &&                                                                                                \
    !defined(RIFT) &&                                                                                                  \
    !defined(UNSEEN) &&                                                                                                \
    !defined(SHAFT) &&                                                                                                 \
    !defined(CHOSEN) &&                                                                                                \
    !defined(LIVING)
#define HAUNTED
// A face in the smoke far behind everything: x, y, half its height, how much of it is there.
uniform vec4 uGhost;
vec2 ghost(vec2 p) {
  vec2 v = (p - uGhost.xy) / uGhost.z;
  // smoke: it drifts, and is drawn upwards in strands
  v += (vec2(vn(p * 0.03 + uT * 0.16), vn(p * 0.034 + 7.0 - uT * 0.13)) - 0.5) * 0.24;
  v.y += (vn(vec2(p.x * 0.13, p.y * 0.022 - uT * 0.3)) - 0.5) * 0.3;
  float x = abs(v.x),
    jaw = 0.5 + 0.5 * uGhost.w;
  // small deep sockets under a brow that cuts them off, no lids: a skull, and a horned one
  vec2 e = vec2(x - 0.25, v.y - 0.2);
  float eye = max(length(e / vec2(0.15, 0.15)), 1.0 + (e.y - 0.05 - 0.55 * e.x) * 8.0),
    nose = length(vec2(x - 0.055, v.y + 0.12 - 0.4 * x) / vec2(0.055, 0.11)),
    mouth = length(vec2(v.x, v.y + 0.56 + 0.06 * jaw) / vec2(0.23, 0.08 + 0.2 * jaw)),
    tooth = smoothstep(0.35, 0.5, abs(fract(v.x * 9.0) - 0.5)) * smoothstep(0.1, 0.2, abs(v.y + 0.6)),
    up = clamp((v.y - 0.42) / 0.85, 0.0, 1.0),
    horn =
      smoothstep(1.0, 0.25, abs(x - 0.36 - 0.5 * sin(up * 2.4)) / (0.2 * (1.0 - up) + 0.02)) *
      smoothstep(0.36, 0.5, v.y),
    wide = mix(0.3, 0.6, smoothstep(-0.95, 0.0, v.y)),
    skull = smoothstep(1.2, 0.75, x / wide) * smoothstep(-1.1, -0.8, v.y) * smoothstep(0.85, 0.5, v.y);
  float hollow = max(smoothstep(1.3, 0.75, min(eye, nose)), smoothstep(1.25, 0.8, mouth) * (1.0 - 0.6 * tooth));
  hollow = max(hollow, 0.3 * smoothstep(1.3, 0.5, length(vec2(x - 0.42, v.y + 0.3) / vec2(0.12, 0.26))));
  return vec2(hollow * skull, max(skull * (1.0 - hollow), horn)) * uGhost.w;
}
#endif
#ifdef LIVING
// The hall's own air: smoke that flows, and the light of everything that shines in it. See renderer/Air.ts.
#include "../common/air.glsl"
/**
 * x smoke, y heat, z what is left of his cold light.
 */
vec3 carried(vec2 q) {
  return textureLod(uGlow, vec2(0.5 + 0.5 * clamp(q.x, 0.002, 0.998), q.y), 0.0).rgb;
}
/**
 * Light of fire is held back, and all of it a little while something threatens: what burns has to stand out from the room it lights.
 */
vec3 held(vec3 v) {
  return v * (1.0 - 0.55 * smoothstep(0.0, 0.7, (v.r - v.b) / (v.r + 0.03))) * (1.0 - 0.25 * uQuiet);
}
#endif
vec3 film(float x) {
  return 0.5 + 0.5 * cos(6.283 * (x + vec3(0.0, 0.33, 0.67)));
}
vec2 swirl(vec2 p, float t) {
  for (int i = 0; i < 3; i++) {
    float f = float(i) + 1.0;
    p += vec2(sin(p.y * 1.3 / f + t * 0.7 + f * 1.7), cos(p.x * 1.1 / f - t * 0.6 + f * 2.3)) * 0.55 / f;
  }
  return p;
}
vec3 trip(float x) {
  return mix(uVeinA, uVeinB, 0.5 + 0.5 * sin(x * 6.283)) + 0.35 * film(x * 0.5 + uT * 0.03) * length(uVeinA);
}
#if defined(STORM) || defined(THROAT) || defined(RIFT) || defined(UNSEEN) || defined(SHAFT) || defined(CHOSEN)
#define SKY
#include "abyss.glsl"
#endif
vec3 skyc(vec2 p) {
  // the light beyond, slowly marbling
  #ifdef SKY
  return abyss(p);
  #else
  float r = length((p - uWin) * vec2(1.0, 0.85));
  vec3 c = mix(uHazeIn, uHazeOut, smoothstep(0.0, mix(105.0, 220.0, uSky), r));
  vec2 q = swirl(p * mix(0.012, 0.0085, uSky), uT * 0.09);
  float m = fbm(q * 1.6 + vec2(uT * 0.015, 0)),
    b = 0.5 + 0.5 * sin(m * 22.0 + uT * 0.35);
  c *= 0.1 + 0.62 * m;
  c += uSky * (mix(uVeinA, uVeinB, m) * pow(b, 3.0) * 0.3 * smoothstep(20.0, 150.0, p.y) + uHazeOut * b * 0.35);
  c *= 1.0 - 0.35 * (1.0 - uSky) * b * smoothstep(10.0, 70.0, r);
  return c;
  #endif
}
vec3 shade(vec4 g0, vec4 g1, vec4 g2, vec2 p, float live, float k0) {
  vec3 n = vec3(g0.xy * uRelief, 0.0);
  float l = length(n.xy);
  if (l > 0.985) n.xy *= 0.985 / l;
  n.z = sqrt(max(0.03, 1.0 - dot(n.xy, n.xy)));
  vec3 P = vec3(p, g0.z),
    al = g1.rgb * g1.rgb,
    V = vec3(0, 0, 1);
  float ao = g2.y,
    gl = g1.a * uWet;
  vec4 s0 = texture(uL0, uv),
    s1 = texture(uL1, uv);
  float sh[8] = float[8](s0.x, s0.y, s0.z, s0.w, s1.x, s1.y, s1.z, s1.w);
  vec3 df = uAmbC * uAmb * (0.35 + 0.65 * n.y * 0.5 + 0.3) * (0.3 + 0.7 * ao),
    sp = vec3(0);
  float dz = bayer(floor(uv * uGrid * vec2(uRes.x / uRes.y, 1.0))) - 0.5;
  #ifdef LIVING
  df +=
    held(upon(n, inAir(p))) *
    (0.3 + 0.7 * ao) *
    exp(min(0.0, P.z) * 0.0045) *
    (k0 < 0.5
      ? 1.2
      : live > 0.5
        ? 1.9
        : 4.6);
  #endif
  for (int i = 0; i < 8; i++) {
    if (uLC[i].w <= 0.0) continue;
    vec3 L = uLP[i].xyz - P;
    float d = length(L),
      a = max(0.0, 1.0 - d / uLP[i].w);
    if (a <= 0.0) continue;
    a *= a;
    L /= d;
    float nl = dot(n, L);
    float w = max(0.0, (nl + 0.12) / 1.12);
    w = mix(w, floor(w * 5.0 + 0.5 + dz) / 5.0, uCel);
    vec3 c = uLC[i].rgb * a * sh[i];
    #ifdef LIVING
    if (uLC[i].w > 0.1) c *= 0.3; // what shines near by now lights the hall itself
    #endif

    df += c * w * (0.35 + 0.65 * ao);
    vec3 h = normalize(L + V);
    float s = pow(max(0.0, dot(n, h)), mix(9.0, 52.0, clamp(gl, 0.0, 1.0)));
    if (L.z < 0.1) s = pow(max(0.0, nl), 3.0) * pow(1.0 - n.z, 1.5) * 2.2;
    s = mix(s, step(0.42 + dz * 0.3, s) * 0.75, uCel * 0.7);
    sp += c * s * gl * ao;
  }
  vec3 c = al * df * 2.1 + sp * 0.55 * mix(vec3(1), film(n.z * 1.1 + g2.w * 2.0 + uT * 0.04) * 1.7, uIrid);
  // veins of light creep along the grain of every surface
  float ph = g2.w * 13.0 - uT * uFlowSpeed * 0.22,
    band = pow(0.5 + 0.5 * cos(6.283 * ph), 60.0) * (1.0 - 0.8 * ao);
  float gate = smoothstep(0.5, 0.85, vn(p * 0.021 + vec2(uT * 0.11, -uT * 0.08)));
  #ifndef SKY
  c +=
    trip(g2.w * 2.0 + uT * 0.05) *
    band *
    gate *
    uFlow *
    k0 *
    0.5 *
    (0.25 + 0.75 * pow(0.5 + 0.5 * sin(p.y * 0.09 + p.x * 0.03 + uT * 1.6), 3.0));
  #endif
  float em = g2.x;
  c +=
    em *
    (k0 < 0.5
      ? vec3(0.09, 0.8, 1.0)
      : live < 0.5 && abs(g2.z * 8.0 - 6.5) < 0.25
        ? al * 1.5 // lit from inside, in its own colour
        : live < 0.5 && abs(g2.z * 8.0 - 5.0) < 0.5
          ? mix(uBloodC, vec3(1.0, 0.74, 0.42), step(0.9, g2.w))
          : mix(uFire, vec3(1.0, 0.42, 0.12), step(0.99, g2.w) * step(1.01, g0.w))) *
    (live > 0.5
      ? 0.75 + 0.35 * sin(uT * 2.2 + g2.w * 30.0) + uBeat * 0.9
      : 1.1) *
    mix(0.55, 2.6, smoothstep(0.5, 1.0, em));
  c += uHurt * 0.35 * live * 0.5 * uFire * (1.0 - n.z);
  return c;
}
// A cold key that follows the player everywhere, so armour stays steel and bone stays bone in any place.
vec3 heroLight(vec4 g0, vec4 g1, vec4 g2) {
  vec3 n = vec3(g0.xy, sqrt(max(0.03, 1.0 - dot(g0.xy, g0.xy)))),
    al = g1.rgb * g1.rgb,
    L = normalize(vec3(-0.38, 0.74, 0.56));
  float d = max(0.0, dot(n, L)),
    s = pow(max(0.0, dot(n, normalize(L + vec3(0, 0, 1)))), 34.0) * g1.a;
  d = mix(d, floor(d * 4.0 + 0.5) / 4.0, uCel);
  return (1.0 - step(0.25, g2.x)) *
  (al * (vec3(0.92, 1.0, 1.08) * d * 1.02 + vec3(0.07, 0.08, 0.14)) + vec3(0.8, 0.92, 1.0) * s * 0.42) *
  (0.3 + 0.7 * g2.y) *
  uHeroLight;
}
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  vec4 l2 = texture(uL2, uv);
  ivec2 I = ivec2(gl_FragCoord.xy);
  vec4 w0 = texelFetch(uW0, I, 0);
  // The storm is only worked out where nothing stands in front of it.
  #ifdef SKY
  vec3 veil = gloom(p),
    sky = veil;
  if (w0.a <= 0.5) sky = skyc(p);
  #else
  vec3 sky = skyc(p),
    veil = sky;
  #endif
  vec3 c = sky;
  if (w0.a > 0.5) {
    vec4 g2 = texelFetch(uW2, I, 0),
      b = texelFetch(uW1, I, 0);
    #ifdef UNSEEN
    if (g2.z < 0.06) c = b.rgb * b.rgb * (1.0 + g2.w * 1.6);
    else
    #endif
    c = shade(w0, b, g2, p, 0.0, 1.0);
    #ifdef SKY
    c += burn(w0, b.rgb * b.rgb, g2, b.a, l2.a, p);
    #endif
    float dep = max(0.0, -w0.z);
    float h = 1.0 - exp(-dep * uHaze * 0.0026);
    h *= 0.55 + 0.45 * smoothstep(250.0, 20.0, p.y);
    c = mix(c, veil * (0.55 + 0.45 * g2.y), clamp(h, 0.0, 0.97));
  }
  #ifdef HAUNTED
  if (uGhost.w > 0.0 && w0.z < -190.0) {
    vec2 g = ghost(p);
    c = mix(c, uHazeIn * (0.3 + 0.5 * smoothstep(-0.9, 0.9, (p.y - uGhost.y) / uGhost.z)), 0.48 * g.y);
    c *= 1.0 - 0.76 * g.x;
  }
  #endif
  // smoke behind the creature
  vec2 sq = swirl(vec2((p.x + uAlong.x * 0.4) * 0.016 - uT * 0.045, p.y * 0.034), uT * 0.13);
  float sm = fbm(sq * 1.5),
    low = smoothstep(uGround + 95.0, uGround - 8.0, p.y);
  vec3 lit = uSmokeC * (0.3 + 0.5 * l2.a) + l2.rgb * 0.55;
  #ifdef LIVING
  vec3 air = carried(inAir(p));
  // Smoke has sides: where it thins out towards a light it catches it, and behind it lies dark.
  vec2 aq = inAir(p),
    ac = 2.0 / (uAirBox.zw * 2.0);
  vec2 slope = vec2(
    carried(aq + vec2(ac.x, 0.0)).x - carried(aq - vec2(ac.x, 0.0)).x,
    carried(aq + vec2(0.0, ac.y)).x - carried(aq - vec2(0.0, ac.y)).x
  );
  vec3 puff = normalize(vec3(-slope * 3.2, 0.55));
  lit = uSmokeC * (0.2 + 0.5 * l2.a) * (0.65 + 0.5 * puff.y) + held(upon(puff, aq) * 3.4 + around(aq) * 0.6);
  #endif
  bool front = w0.z > 10.0 && w0.a > 0.5;
  #ifdef LIVING
  if (!front) c = mix(c, lit, clamp(air.x * uSmoke * 0.8, 0.0, 0.9));
  #else
  if (!front) c = mix(c, lit, clamp(smoothstep(0.32, 0.85, sm) * low * uSmoke * 0.8, 0.0, 0.9));
  #endif
  #ifndef SKY
  // What can't hurt steps back while something else can: darker, greyer, and its brightest edges most of all.
  if (uQuiet > 0.0) c = mix(c, mix(vec3(lum(c)), c, 0.7) * 0.62 / (1.0 + 2.4 * lum(c)), uQuiet * (front ? 0.3 : 1.0));
  #endif
  vec4 s0 = texelFetch(uS0, I, 0);
  float cov = 0.0;
  if (s0.a > 0.5 && !front) {
    vec4 g2 = texelFetch(uS2, I, 0);
    float keen = clamp(s0.a - 1.0, 0.0, 1.0);
    vec3 k =
      shade(s0, texelFetch(uS1, I, 0), g2, p, 1.0, 1.0 - 0.5 * keen) +
      keen * texelFetch(uS1, I, 0).rgb * texelFetch(uS1, I, 0).rgb * (0.2 + 0.8 * smoothstep(-0.5, 0.8, s0.y)) * 0.85;
    k = mix(k, veil, clamp(uHaze * 0.07 * (1.0 - g2.x), 0.0, 0.4) * (1.0 - keen));
    k = mix(k, veil, (1.0 - exp(min(0.0, s0.z + 100.0) * uHaze * 0.006)) * (1.0 - 0.6 * g2.x)); // the fighting space stays quiet, so the hero and the shots stand out
    float q = (1.0 - keen) * uCalm * smoothstep(uGround + 88.0, uGround + 4.0, p.y);
    k = mix(k, mix(vec3(lum(k)), k, 0.6) * 0.5 + sky * 0.1, q * (1.0 - 0.8 * g2.x));
    #ifndef SKY
    k *= 1.0 - 0.45 * uQuiet * (1.0 - keen) * (1.0 - 0.35 * g2.x);
    #endif
    c = k;
    cov = 1.0;
  }
  #ifdef LIVING
  // In front of a creature it is thinner, and thinnest before what can hurt.
  if (!front) {
    float thin = s0.a > 0.5 ? 0.36 * (1.0 - 0.8 * clamp(s0.a - 1.0, 0.0, 1.0)) : 0.3;
    c = mix(c, lit * 0.9, clamp(air.x * uSmoke * thin * smoothstep(uGround + 85.0, uGround - 4.0, p.y), 0.0, 0.45));
    c += (uFire * 0.16 * air.y * air.y + vec3(0.03, 0.3, 0.4) * 0.3 * air.z * air.z) * (1.0 - 0.6 * cov);
  }
  #else
  float s2 = fbm(swirl(vec2(p.x * 0.021 + uT * 0.07, p.y * 0.05 + 3.0), -uT * 0.11) * 1.4);
  if (!front)
    c = mix(
      c,
      lit * 0.85,
      clamp(smoothstep(0.4, 0.9, s2) * smoothstep(uGround + 48.0, uGround - 4.0, p.y) * uSmoke * 0.75, 0.0, 0.8)
    );
  #endif
  #ifndef SKY
  // Light and shadow of what comes down, lying on the floor. Torn by the stone, so that it never looks drawn.
  if (s0.a < 1.01)
    for (int i = 0; i < 4; i++) {
      vec4 q = uCasts[i];
      if (q.w == 0.0) continue;
      vec2 d = (p - q.xy) / vec2(q.z, 8.0);
      float r = length(d) + 0.35 * (vn(p * vec2(0.35, 0.9)) - 0.5);
      if (q.w > 0.0)
        c = mix(
          c + (c * 2.6 + uHazeIn * 0.035) * q.w * smoothstep(3.0, 1.2, r),
          c * 0.04,
          min(1.0, q.w * 1.25) * smoothstep(1.2, 0.8, r)
        );
      else c += (c * 3.0 + 0.05) * uFire * -q.w * smoothstep(1.3, 0.1, r);
    }
  #endif
  vec4 h0 = texelFetch(uH0, I, 0);
  if (h0.a > 0.5) {
    c = shade(h0, texelFetch(uH1, I, 0), texelFetch(uH2, I, 0), p, 0.0, 0.0);
    c = c * 0.8 + heroLight(h0, texelFetch(uH1, I, 0), texelFetch(uH2, I, 0));
    // a hard rim keeps the player readable against anything
    float e = 1.0;
    for (int i = 0; i < 4; i++) {
      ivec2 q = I + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0) * int(ceil(uRes.y / uGrid * 0.5));
      e = min(e, texelFetch(uH0, q, 0).a);
    }
    c +=
      (1.0 - e) *
      uRim *
      vec3(0.3, 0.46, 0.56) *
      (1.0 - min(1.0, lum(c) * 2.0)) *
      (0.25 + 0.75 * smoothstep(-0.2, 0.5, h0.y));
    cov = 1.0;
  }
  #ifdef LIVING
  c += (l2.rgb * 0.35 + held(around(inAir(p))) * 0.2) * uScat * 0.32 * (1.0 - 0.72 * cov);
  #else
  c += l2.rgb * uScat * 0.32 * (1.0 - 0.72 * cov);
  #endif
  #ifdef STORM
  {
    float a = sunAngle(p),
      R = uSkyLens.w;
    c +=
      mix(uHazeOut, uHazeIn, 0.75) *
      uHazeIn *
      l2.a *
      uShafts *
      (1.0 - 0.8 * cov) *
      (w0.a > 0.5
        ? 0.03 * exp(-a * 2.0)
        : 0.5 * smoothstep(R * 0.98, R * 1.05, a) * exp(-a * 1.5));
  }
  #endif
  #ifdef THROAT
  {
    float a = acos(clamp(dot(ahead(p), uSun), -1.0, 1.0));
    c +=
      mix(uHazeOut, uHazeIn, 0.75) *
      uHazeIn *
      l2.a *
      uShafts *
      (1.0 - 0.8 * cov) *
      (w0.a > 0.5
        ? 0.03 * exp(-a * 2.0)
        : 0.5 * exp(-a * 1.5));
  }
  #endif
  #ifndef SKY
  c += uHazeIn * l2.a * uShafts * (1.0 - 0.7 * cov);
  #endif
  #ifndef SKY
  // foreground growth, nearly black, catching only edges of light
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid);
  vec2 fp = uView.xy + ((floor(uv * g) + 0.5) / g * 2.0 - 1.0) * uView.zw;
  fp.x += sin(fp.y * 0.03 + uT * 0.4) * 1.6;
  vec2 fu = vec2(
    (fp.x - uView.x) / uView.z * 0.5 + 0.5 + uCam.x * 0.0011 * sign(uv.x - 0.5) * 0.0,
    (fp.y - uView.y) / uView.w * 0.5 + 0.5
  );
  fu = (fu - vec2(0.5, 0.45)) * (vec2(0.66, 0.74) - uOpen * vec2(0.12, 0.2)) + vec2(0.5, 0.45);
  fu.x += uCam.x * 0.0007;
  vec4 f0 = texture(uF0, fu);
  if (f0.a > 0.5 && uFrame > 0.0) {
    vec4 f1 = texture(uF1, fu),
      f2 = texture(uF2, fu);
    vec2 n = f0.xy / f0.a;
    vec3 k = f1.rgb * f1.rgb * uAmbC * uAmb * 0.12;
    float side = max(0.0, -n.x * sign(uv.x - 0.5));
    k += (l2.rgb * 1.2 + uHazeIn * 0.12) * pow(side, 1.6) * f2.y * (0.3 + f1.a * 0.6);
    k +=
      trip(f2.w * 2.0) *
      pow(0.5 + 0.5 * cos(6.283 * (f2.w * 11.0 - uT * uFlowSpeed * 0.16)), 30.0) *
      (1.0 - f2.y) *
      smoothstep(0.5, 0.8, vn(fp * 0.02 + uT * 0.1)) *
      uFlow *
      0.12;
    c = mix(c, k, uFrame);
    cov *= 1.0 - uFrame;
  }
  #endif
  o = vec4(max(c, 0.0), cov);
}
