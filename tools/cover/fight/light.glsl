// Lights the figures and hangs the sky behind them, in the colours of an old painted cover: one hot light, one cold, nothing grey.
#include "../../../engine/shaders/common/noise.glsl"
in vec2 uv;
out vec4 o;
uniform sampler2D uA, uB, uC;
uniform vec2 uRes;
uniform int uScene;
uniform vec3 uHotDir, uHot, uColdDir, uCold, uAmb, uMist;
// flashes: x, y in heights from the middle, depth, strength; colours beside them
uniform vec4 uFlash[3];
uniform vec3 uFlashC[3];
uniform vec2 uShot[6];
float sw(vec2 p) {
  return fbm3(vec3(p, 1.7));
}
vec2 rot(vec2 p, float a) {
  float c = cos(a),
    s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
float ridge(vec2 p) {
  float f = 0.0,
    a = 0.55;
  for (int i = 0; i < 5; i++) {
    f += a * (1.0 - abs(vn3(vec3(p, 3.1 + float(i))) * 2.0 - 1.0));
    p = rot(p * 1.93, 0.6);
    a *= 0.5;
  }
  return f;
}
// a broken skyline: height at x
float ruin(float x, float s, float seed) {
  float i = floor(x / s),
    f = fract(x / s),
    h = fract(sin((i + seed) * 127.1) * 43758.5),
    k = fract(sin((i + seed) * 311.7) * 9631.7);
  float y = h * h;
  // tops broken off at a slant, and spires
  y += (k > 0.5 ? f : 1.0 - f) * 0.16 * h;
  if (k > 0.72) y = max(y * 0.7, h * 1.25 - abs(f - 0.5) * 2.6);
  return y + 0.05 * (vn3(vec3(x * 46.0, s, 1.0)) - 0.5);
}
vec3 sky(vec2 p) {
  vec3 c;
  if (uScene == 1) {
    // a burning storm that turns about one point
    vec2 e = vec2(0.3, 0.02),
      q = p - e;
    float l = length(q * vec2(1, 1.5)),
      a = atan(q.y * 1.5, q.x);
    vec2 w = rot(q * vec2(1, 1.5), 1.6 / (l + 0.25) + 0.3);
    float n = ridge(w * 3.1),
      n2 = sw(w * 2.0 + 4.0 + n * 0.6);
    c = mix(hex(0x12040f), hex(0x8a1410), smoothstep(0.35, 1.0, n * (0.55 + n2)));
    c = mix(c, hex(0xf0641a), smoothstep(0.62, 1.15, n * (0.5 + n2) * 1.1) * smoothstep(1.3, 0.1, l));
    c = mix(c, hex(0xffcf5a), smoothstep(0.62, 0.0, l + 0.2 * n) * 0.95);
    c = mix(c, hex(0x1a1030) * (0.6 + n), smoothstep(0.1, 1.0, -p.x + 0.25 * p.y) * 0.75);
  } else if (uScene == 2) {
    // night with a cold moonless glow, fire low down on the left
    float n = ridge(p * vec2(1.6, 2.6) + vec2(0.4, 0)),
      n2 = sw(p * 2.3 + n);
    c = mix(hex(0x050818), hex(0x1c4a86), smoothstep(0.4, 1.1, n * (0.45 + n2)) * smoothstep(-0.7, 0.8, p.x + 0.2));
    c = mix(c, hex(0x8ad4ff), smoothstep(0.5, 0.0, length((p - vec2(0.42, 0.34)) * vec2(1, 1.25)) + 0.22 * n) * 0.8);
    float f = smoothstep(0.35, -0.5, p.y + 0.25 * n2);
    c = mix(c, mix(hex(0x6a0c10), hex(0xff7a1c), smoothstep(0.5, 1.1, n)), f * smoothstep(0.7, -0.9, p.x - 0.1) * 0.9);
  } else {
    // the inside of hell: heat from below and a sick violet above
    float n = ridge(p * 2.2 + 7.0),
      n2 = sw(p * 1.7 + 9.0 + n);
    c = mix(hex(0x0c0418), hex(0x58136a), smoothstep(0.45, 1.1, n * (0.5 + n2)) * smoothstep(-0.5, 0.5, p.y));
    c = mix(c, hex(0xe8401a), smoothstep(0.25, -0.5, p.y + 0.25 * n2) * (0.35 + 0.65 * smoothstep(0.4, 1.0, n)));
    c = mix(c, hex(0xffb347), smoothstep(0.5, 0.0, length((p - vec2(0.3, -0.1)) * vec2(1, 1.3)) + 0.2 * n) * 0.8);
  }
  // what is left of a city
  for (int i = 0; i < 3; i++) {
    float z = float(i),
      tilt = uScene == 1 ? -0.16 : uScene == 2 ? 0.05 : 0.12;
    vec2 q = rot(p, tilt);
    float y = ruin(q.x + z * 0.37, 0.16 + 0.07 * z, 3.0 + z * 17.0) * (0.34 + 0.1 * z) - 0.3 - 0.13 * z;
    float d = q.y - y;
    vec3 far = mix(c * 0.5, uMist * 0.3, 0.5) * (0.8 - 0.26 * z) + uMist * 0.1 * smoothstep(0.1, -0.35, p.y);
    // fire behind some of the walls
    float br = ridge(q * vec2(7.0, 9.0) + z * 3.0);
    far += uHot * 0.3 * smoothstep(1.05, 1.25, br) * smoothstep(-0.2, 0.0, d);
    c = mix(c, far, smoothstep(0.003, -0.003, d));
    // smoke between the rows
    float sm = ridge(q * vec2(1.7, 3.0) + z * 5.0);
    c = mix(
      c,
      mix(uMist, uHot, 0.25) * (0.1 + 0.6 * sm * sm),
      0.55 * smoothstep(0.1, -0.35, q.y + 0.1 * z + 0.15 * sm) * sm
    );
  }
  // the streets burn
  float st = ridge(p * vec2(2.5, 3.5) + 20.0);
  c +=
    mix(uMist, uHot, 0.5) * smoothstep(-0.1, -0.6, p.y - 0.12 * st) * (0.08 + 0.92 * smoothstep(0.65, 1.15, st)) * 0.55;
  return c;
}
// airbrushed chrome: a horizon in every curve
vec3 chrome(vec3 r) {
  float y = r.y + 0.06 * sin(r.x * 9.0);
  vec3 up = mix(hex(0xd9f4ff), hex(0x1b4fa0), smoothstep(0.02, 0.75, y));
  vec3 dn = mix(hex(0x1c0a10), mix(uHot, hex(0xffb060), 0.4), smoothstep(-0.05, -0.8, y));
  return y > 0.0
    ? up
    : dn;
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1);
  vec4 A = texelFetch(uA, at, 0),
    Bb = texelFetch(uB, at, 0),
    C = texelFetch(uC, at, 0);
  vec3 c;
  if (C.a < 0.5) c = sky(p);
  else {
    vec3 n = normalize(A.xyz),
      a = Bb.rgb * Bb.rgb,
      v = vec3(p * 0.5, 1);
    v = normalize(v);
    float z = A.w,
      ao = C.g,
      m = floor(C.b * 8.0 + 0.5),
      gl = Bb.a;
    float hot = dot(n, uHotDir),
      cold = dot(n, uColdDir);
    // a painter's shadow: a clear edge, and the strongest colour right at it
    float lit = smoothstep(0.02, 0.75, hot) * mix(0.15, 1.0, ao * ao);
    float edge = smoothstep(-0.2, 0.1, hot) * smoothstep(0.5, 0.1, hot);
    vec3 b = a * uAmb * (0.2 + 0.8 * ao) * (0.7 + 0.5 * n.y);
    b += a * uHot * lit * 1.9;
    b += pow(a, vec3(1.5)) * uHot * edge * 0.8 * ao;
    b += a * uCold * smoothstep(0.0, 0.8, cold) * ao * 0.9;
    vec3 r = reflect(v, n);
    float s = pow(max(0.0, dot(r, uHotDir)), mix(8.0, 60.0, gl)),
      s2 = pow(max(0.0, dot(r, uColdDir)), mix(6.0, 40.0, gl));
    b += (uHot * s + uCold * s2) * gl * 0.9 * ao;
    // the edge that the far light cuts out
    float rim = pow(1.0 - max(0.0, -dot(n, v)), 3.0);
    b += uCold * rim * smoothstep(-0.25, 0.5, cold) * 1.5 * (0.35 + 0.65 * ao);
    b += uHot * rim * smoothstep(0.0, 0.6, hot) * 0.9 * (0.35 + 0.65 * ao);
    if (m == 7.0) {
      // his shell
      vec3 k = chrome(r);
      b = b * 0.8 + k * (0.12 + 0.75 * rim + 0.22 * smoothstep(0.35, 0.9, dot(k, vec3(0.33)))) * mix(0.25, 1.0, ao);
    }
    for (int i = 0; i < 3; i++) {
      vec3 l = vec3(uFlash[i].xyz) - vec3(p, z);
      float d = length(l);
      l /= d;
      b += (a + 0.04) * uFlashC[i] * uFlash[i].w * smoothstep(-0.1, 0.9, dot(n, l)) * ao / (0.03 + d * d * 9.0);
    }
    b = mix(b, uMist * 0.5, clamp((z - 0.5) * 0.3, 0.0, 0.8));
    b = mix(b, a * 1.9 + C.r * 0.12, C.r);
    // ink where one thing stands before another
    float ink = 0.0;
    for (int i = 0; i < 8; i++) {
      float t = float(i) * 0.7854;
      ivec2 k = at + ivec2(round(vec2(cos(t), sin(t)) * uRes.y / 430.0));
      vec4 A2 = texelFetch(uA, k, 0);
      float has = texelFetch(uC, k, 0).a;
      if (has > 0.5) ink = max(ink, smoothstep(0.05, 0.12, z - A2.w));
      else ink = max(ink, 0.35);
    }
    b *= 1.0 - 0.75 * ink;
    c = b;
  }
  o = vec4(c, C.a);
}
