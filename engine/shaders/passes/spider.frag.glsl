#include "../common/noise.glsl"
#include "../common/tender.glsl"
// Black flesh with something burning under it, bone, iron, one eye. Rose with a white core is only what can hurt right now. uForm: 0 it is only a pattern in the waves, 1 a body. uGhost: where it was a moment ago.
in vec3 vO, vN, vW;
in float vA, vD;
flat in int vM;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o1;
uniform vec3 uBack, uRose, uAt, uLook;
uniform vec2 uHero;
uniform vec4 uHole;
uniform vec3 uFrom;
uniform float uT, uForm, uHot, uGhost, uFlash, uGape, uWild, uShut, uBlack, uPale, uRaw, uBold; /* 0..1: how far it gives up fine grain for a few big clear planes */
/* What lies under the floor is only seen through the slit it comes out of: where the look goes through the floor. 0 hidden, and darker the deeper. */
float below() {
  if (uHole.w <= 0.0 || vW.y >= 0.0) return 1.0;
  vec3 f = mix(vW, uFrom, -vW.y / (uFrom.y - vW.y));
  vec2 q = (f.xz - uHole.xy) / uHole.zw;
  return abs(q.y) < 1.0 && abs(q.x) < 1.0 - q.y * q.y
    ? exp(vW.y * 0.022)
    : 0.0;
}
void main() {
  float deep = below();
  if (deep <= 0.0) discard;
  vec3 n = normalize(vN),
    v = uBack,
    crim = vec3(0.6, 0.012, 0.022);
  float m = float(vM),
    ao = vA;
  o1 = vec4(m / 8.0, uHot > 0.5 && m == 2.0 || m == 6.0 ? 1.0 : 0.0, uHot > 0.5 && m == 2.0 ? 1.0 : 0.0, 0.0);
  vec3 K = normalize(vec3(-0.5, 0.8, -0.1)),
    R = normalize(vec3(0.35, 0.35, -0.9));
  float key = max(0.0, dot(n, K)),
    rim = pow(1.0 - max(0.0, dot(n, v)), 2.2),
    bk = max(0.0, dot(n, R)),
    sp = pow(max(0.0, dot(reflect(-K, n), v)), 14.0);
  if (uGhost > 0.0) {
    /* only its edges, and never the far side of it */
    rim *= step(0.0, dot(n, v));
    o = vec4(
      mix(
        crim * (0.02 + 0.5 * rim * rim),
        vec3(0.5, 0.46, 0.55) *
          (0.05 + 0.9 * rim * rim + 0.25 * key * step(0.0, dot(n, v)) * step(1.5, m) * step(m, 2.5)),
        uPale
      ) *
        uGhost,
      0.0
    );
    return;
  }
  // Where the waves don't add up to enough there is no body, only their lines, as on the skin it stands on.
  vec3 z = vW - uAt;
  float wv =
      0.5 +
      0.25 * sin(length(z.xz - vec2(35.0, -20.0)) * 0.38 - uT * 7.0) +
      0.25 * sin(length(z.xz + vec2(35.0, 20.0)) * 0.34 + uT * 5.5) +
      0.12 * sin(vW.y * 0.6 + uT * 3.0),
    have = uForm * 1.35 - 0.2;
  if (wv > have) {
    float q = (wv - have) * 7.0,
      l = abs(fract(q) - 0.5) * 2.0,
      w = max(0.16, fwidth(q) * 1.3),
      line = smoothstep(1.0 - w, 1.0, l) * smoothstep(4.5, 0.5, q);
    if (line < 0.12 || uForm < 0.03) discard;
    o = vec4((vec3(0.62, 0.66, 0.9) * (0.25 + 0.5 * key) + crim * (0.5 * rim + 0.9 * step(q, 0.5))) * line, vD);
    return;
  }
  float gr = mix(vn3(vO * 0.35) * 0.6 + vn3(vO * 0.9) * 0.4, vn3(vO * 0.16), uBold),
    edge = smoothstep(0.8, 1.0, ao);
  vec3 c;
  if (uHot > 0.5 && m == 2.0) {
    c = mix(uRose * 1.5, vec3(1.7, 1.45, 1.5), pow(max(0.0, dot(n, v)), 3.0));
  } else if (m == 1.0) {
    c =
      vec3(0.004, 0.002, 0.004) +
      vec3(0.034, 0.026, 0.038) * floor(pow(key, 2.2) * 5.0 + gr * 1.2 - 0.5) / 5.0 +
      vec3(0.8, 0.55, 0.65) * sp * 0.2 * gr;
    c = mix(
      c,
      vec3(0.002, 0.0015, 0.003) +
        vec3(0.125, 0.098, 0.142) *
          pow(
            floor(
              clamp(max(0.0, dot(n, normalize(vec3(-0.8, 0.42, -0.3)))) * 1.12 + (gr - 0.5) * 0.12, 0.0, 1.0) * 4.0 +
                0.2
            ) /
              4.0,
            2.4
          ),
      uBold
    );
    c = max(c, vec3(0.003)) + crim * rim * (0.1 + bk) * 0.6 + vec3(0.55, 0.45, 0.55) * edge * key * key * 0.05;
    c *= 0.12 + 0.88 * ao;
    // Veins of fire: thin lines where a slow noise crosses its middle.
    float w = abs(vn3(vO * 0.085 + 0.6 * vn3(vO * 0.03)) - 0.5),
      cr = 1.0 - smoothstep(0.02 * uBold, 0.035 + 0.03 * uWild + 0.022 * uBold, w),
      lit = cr * smoothstep(0.5 - 0.35 * uWild, 0.68 - 0.35 * uWild, vn3(vO * 0.045 + 3.0) - 0.03 * uBold),
      pu = 0.55 + 0.45 * sin(uT * 2.6 - length(vO) * 0.06);
    c =
      c * mix(0.55, 0.8, uBold) * (1.0 - 0.7 * cr) +
      vec3(0.085, 0.095, 0.115) * pow(rim, 1.6) * (0.25 + bk) +
      crim * lit * pu * mix(0.9 * (0.4 + 0.6 * ao), 1.15, uBold);
    c *= mix(1.0, 0.45 + 0.55 * smoothstep(0.01, 0.055, max(c.r, c.b)), uBold);
    o1.g = step(0.35, lit) * step(0.3, uBold);
  } else if (m == 2.0) {
    float l = clamp(key * 0.85 + 0.16 * dot(n, v) + 0.1 * edge, 0.0, 1.0);
    l = floor(l * 6.0 + gr * 1.1 - 0.3) / 6.0;
    l = mix(l, floor(clamp(key * 0.95 + 0.12 * dot(n, v), 0.0, 1.0) * 3.6 + 0.3 + gr * 0.4) / 3.6, uBold);
    c = mix(vec3(0.03, 0.008, 0.02), vec3(0.6, 0.53, 0.53), clamp(l * l * 1.05, 0.0, 1.0));
    c *= mix(0.42, 1.0, smoothstep(-0.1, 0.7, dot(n, normalize(vec3(-0.4, 0.6, 0.3)))));
    c += crim * (rim * (0.2 + bk) * 0.45 + max(0.0, -n.y) * 0.1);
    c *= 0.22 + 0.78 * ao;
  } else if (m == 5.0) {
    c =
      vec3(0.007, 0.004, 0.007) +
      vec3(0.036, 0.022, 0.031) * floor(key * 4.0 + gr) +
      crim * rim * 0.22 +
      vec3(0.6, 0.5, 0.6) * edge * key * 0.16;
    c *= 0.3 + 0.7 * ao;
  } else if (m == 4.0) {
    float f = vn3(vO * 0.09 + vec3(0, uT * 2.0, 0));
    c = mix(crim * 0.9, vec3(1.0, 0.34, 0.36) * 1.2, smoothstep(0.45, 0.75, f)) * (0.55 + 1.1 * uGape);
  } else {
    vec3 w = normalize(vO - vec3(0, 17.0, 33.0));
    vec2 r = vec2(w.x, dot(w, vec3(0, 0.6, -0.8))) - uLook.xy;
    float y = length(r),
      sl = abs(r.x) / (0.05 + 0.15 * sqrt(max(0.0, 1.0 - r.y * r.y * 1.3))),
      fb = vn(vec2(atan(r.y, r.x) * 9.0, y * 5.0 - uT * 1.4));
    c = crim * (0.25 + 1.5 * fb * fb) * smoothstep(1.02, 0.55, y);
    c += vec3(1.0, 0.3, 0.16) * 0.8 * smoothstep(1.9, 1.0, sl) * smoothstep(0.9, 0.5, abs(r.y));
    c = mix(c, vec3(1.0, 0.9, 0.8) * 1.9, smoothstep(1.05, 0.7, sl) * smoothstep(0.86, 0.7, abs(r.y)));
  }
  // Where it can be hurt: raw cords along its back, over the sack and up to between its shoulders; in the last form what hangs in its ribs. Wine dark, never lit from inside, and gone as soon as nothing reaches it.
  if (uRaw > 0.02 && (m == 1.0 || m == 4.0)) {
    vec3 p = vO;
    float ribs = step(1.5, uRaw),
      k = uRaw - 2.0 * ribs,
      back = smoothstep(14.0, -24.0, p.z),
      w = (11.0 + 15.0 * back) * (0.55 + 0.5 * k),
      e = abs(p.x) / w + 0.45 * (vn3(p * 0.11 + 7.0) - 0.5),
      on = smoothstep(1.0, 0.8, e) * smoothstep(6.0, 13.0, p.y) * smoothstep(22.0, 8.0, p.z);
    if (m == 4.0) on = max(on, ribs);
    on *= smoothstep(0.0, 0.3, k);
    if (on > 0.01) {
      vec4 h = cords(p * mix(0.1, 0.07, uBold), uT);
      vec3 N = normalize(n + 1.5 * h.xyz);
      float L = 0.16 + 0.95 * max(0.0, dot(N, K)) + 0.25 * max(0.0, dot(N, v)),
        wet = pow(max(0.0, dot(reflect(-K, N), v)), 22.0);
      vec3 f =
        flesh(mix(h.w, smoothstep(0.38, 0.85, h.w), uBold), 0.25 + 0.6 * gr) *
          vec3(0.74, 0.3, 0.5) *
          L *
          (0.35 + 0.65 * ao) +
        vec3(0.34, 0.27, 0.27) * wet * h.w;
      c = mix(c, f, on);
    }
  }
  // Closed: the fire goes out of it and it is cold iron all over.
  if (uHot < 0.5) {
    float g = dot(c, vec3(0.3, 0.5, 0.2));
    c = mix(
      c,
      vec3(0.3, 0.33, 0.4) *
        (0.03 + 0.2 * floor(key * key * 5.0 + gr * 0.6) / 5.0 + 0.45 * sp + 0.35 * rim * bk) *
        (0.15 + 0.85 * ao) +
        g * 0.06,
      uShut
    );
    c = mix(c, vec3(0.0012) + crim * pow(rim, 2.5) * 0.5 + (m == 6.0 || m == 4.0 ? c : vec3(0)), uBlack);
  }
  if (m < 3.0 && uHot < 0.5 && uBlack < 0.5) {
    vec3 him = vec3(uHero.x, 24.0, uHero.y) - vW;
    c +=
      vec3(0.04, 0.5, 0.6) * max(0.0, dot(n, normalize(him))) * exp(-dot(him, him) / 3000.0) * (m == 2.0 ? 0.3 : 0.1);
  }
  if (m != 6.0) c += vec3(0.55, 0.42, 0.46) * uFlash * (0.006 + 0.13 * rim);
  if (uHole.w > 0.0)
    c +=
      uRose *
      0.55 *
      exp(-abs(vW.y) * 0.03) *
      exp(-max(0.0, length((vW.xz - uHole.xy) * vec2(1.0, 0.5)) - uHole.z) * 0.05) *
      (0.25 + 0.75 * clamp(0.3 - normalize(vN).y, 0.0, 1.0)) *
      (0.35 + 0.65 * smoothstep(0.0, 20.0, uHole.z));
  /* the light far inside it comes up at it */
  o = vec4(max(c, vec3(0)) * deep, vD);
}
