#include "../common/noise.glsl"
#include "../common/blood.glsl"
#include "../common/tender.glsl"
// The giant's surface. The mesh gives the big shapes; the skin of the dead (assets/carvings/hide) is laid over it at three sizes, so there is always something to see, from his feet to the horizon.
in vec3 vO, vW, vN, vON;
in float vAO, vTooth;
in vec2 vTense;
flat in int vM;
uniform sampler2D uHA, uHB, uHC;
uniform mat3 uCamera;
uniform mat4 uModel;
uniform vec3 uEye, uEyes[3];
uniform vec4 uHeat;
uniform vec2 uFog;
uniform float uT, uFar, uUnit, uTile, uDim, uPale, uOwn, uGlow, uBloody, uKeen, uCastLight, uBoss, uHalf, uNeat;
uniform vec4 uCast[4], uCastUp, uQuick[3];
uniform vec3 uCold;
uniform vec4 uVein, uVeinB, uLook;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
#ifdef GHOST
#include "psi.glsl"
#endif
struct Skin {
  vec2 n;
  float ao, g, f;
  vec3 c;
};
Skin at(vec2 u) {
  vec4 a = texture(uHA, u),
    b = texture(uHB, u),
    c = texture(uHC, u);
  return Skin(a.xy / max(a.a, 0.01), c.g, b.a, c.a, b.rgb * b.rgb);
}
// Laid on from the side the surface faces most; the edges between sides are torn by noise.
vec3 lay(float size, float k, vec3 n, inout float ao, inout vec3 al, inout float gl, out float fl) {
  vec3 w = abs(vON);
  w.x *= 0.9;
  vec3 q = vO / size;
  w += 0.16 * (vn3(q * 5.0) - 0.5);
  vec3 t, b;
  vec2 u;
  if (w.z > w.x && w.z > w.y) {
    u = q.xy;
    t = vec3(1, 0, 0);
    b = vec3(0, 1, 0);
  } else if (w.y > w.x) {
    u = q.xz;
    t = vec3(1, 0, 0);
    b = vec3(0, 0, 1);
  } else {
    u = q.zy;
    t = vec3(0, 0, 1);
    b = vec3(0, 1, 0);
  }
  Skin s = at(u);
  ao *= mix(1.0, s.ao, k);
  al = mix(al, al * (0.12 + 4.6 * s.c), k);
  gl = mix(gl, s.g, k * 0.6);
  fl = s.f;
  return n + (t * s.n.x + b * s.n.y) * k;
}
void surface() {
  vec3 n = normalize(vN),
    on = vec3(0),
    V = vW - uEye;
  float w = -dot(V, uCamera[2]),
    px = w / uFar / max(uUnit, 1e-4) * 0.6;
  int m = vM;
  if (vTooth > 0.5) m = 4;
  else if (m == 4) m = 2; /* A tooth ends along a clean line, not along the edges of the triangles. */
  vec3 al = vec3(1);
  float ao = vAO * vAO,
    gl = 0.6,
    em = 0.0,
    fl = 0.0,
    f1,
    f2,
    f3;
  bool plain = m == 5 || m == 7 || m == 8; // A gate in the throat is bare muscle, so that its shape reads at once.
  bool gate = uDim > 1.0;
  float kt = (m == 4 ? 0.25 : m == 3 ? 0.4 : 1.0) * (gate ? 0.3 : 1.0);
  // Each size fades in as its details become larger than a pixel.
  if (!plain) {
    on = lay(uTile, kt * 0.95 * smoothstep(uTile * 0.05, uTile * 0.012, px), on, ao, al, gl, f1);
    on = lay(
      uTile * 6.3,
      kt * 0.85 * smoothstep(uTile * 0.3, uTile * 0.08, px) * smoothstep(uTile * 0.0012, uTile * 0.007, px),
      on,
      ao,
      al,
      gl,
      f2
    );
    on = lay(uTile * 31.0, kt * 0.6 * smoothstep(uTile * 0.012, uTile * 0.05, px), on, ao, al, gl, f3);
    fl = mix(f1, f2, smoothstep(uTile * 0.01, uTile * 0.05, px));
  }
  vec3 c;
  float r = vn3(vO / uTile * 2.3 + 7.0),
    r2 = vn3(vO / uTile * vec3(9.0, 3.0, 9.0));
  if (m == 1 || m == 6) {
    c = mix(vec3(0.05, 0.045, 0.055), vec3(0.25, 0.23, 0.24), r * r * 1.1);
    c = mix(c, vec3(0.05, 0.03, 0.04), smoothstep(0.55, 0.8, r2) * 0.5);
    gl = max(gl, 0.45);
    if (m == 6) c *= 0.5;
  } else if (gate && m == 2) c = mix(vec3(0.17, 0.026, 0.065), vec3(0.42, 0.12, 0.17), r2), gl = 0.95;
  else if (m == 2) {
    c = mix(vec3(0.03, 0.016, 0.026), vec3(0.14, 0.045, 0.05), r2);
    c = mix(c, vec3(0.2, 0.13, 0.12), smoothstep(0.6, 0.8, r) * 0.35);
    gl = 0.85;
  } else if (m == 3) {
    c = mix(vec3(0.02, 0.02, 0.028), vec3(0.09, 0.085, 0.1), r);
    gl = 0.95;
  } else if (m == 4) {
    float age = smoothstep(0.55, 1.0, vTooth) * smoothstep(0.25, 0.9, vAO);
    c = mix(vec3(0.17, 0.1, 0.065), mix(vec3(0.4, 0.31, 0.2), vec3(0.72, 0.63, 0.47), r), age);
    gl = 0.8;
  } else if (m == 5 && uBloody > 0.5) {
    // Its blood, open to the air: molten, a dark crust that drifts and cracks, and hottest where it meets the flesh.
    vec3 v = normalize(-V);
    float e = 1.0 - clamp(dot(n, v), 0.0, 1.0),
      rip = vn(vO.xz * 0.035 + vec2(uT * 0.45, -uT * 0.3)),
      hot = heat(vO.xz * 0.05, uT),
      crack = cracks(vO.xz * 0.045, uT);
    float skin = max(smoothstep(0.88, 0.98, e + (rip - 0.5) * 0.1), smoothstep(0.55, 0.3, vAO + (rip - 0.5) * 0.2));
    em = max(max(crack * (0.3 + 0.6 * hot), skin * 0.6), 0.3 * smoothstep(0.45, 1.0, hot));
    fl = 0.0;
    c = mix(vec3(0.006, 0.002, 0.003), vec3(0.035, 0.006, 0.004), hot);
    al = vec3(1);
    ao = 0.3;
    gl = 0.05;
  } else if (m == 5) {
    float v = vn3(vO * 0.05 + vec3(0, -uT * 0.7, uT * 0.2)),
      v2 = vn3(vO * 0.14 + vec3(uT * 0.3, -uT * 1.6, 0));
    em = 0.35 + 0.65 * smoothstep(0.35, 0.75, v * 0.6 + v2 * 0.4);
    c = vec3(0.1, 0.02, 0.01);
    ao = 1.0;
  } else if (m == 8) {
    float q = uTile < 100.0 ? pow(210.0 / uTile, 2.0) : 1.0,
      v = vn3(vO * 0.006 * q + vec3(0, -uT * 0.35, 0)),
      v2 = vn3(vO * 0.019 * q + vec3(uT * 0.2, -uT * 0.8, 0));
    /* small bodies burn in small patches */
    em = (0.25 + 0.75 * smoothstep(0.3, 0.75, v * 0.55 + v2 * 0.45)) * uHeat.w;
    c = vec3(0.12, 0.03, 0.02);
    ao = 1.0;
    if (uPale < 0.0) {
      /* burnt-out bone: black crust, and the fire only in its cracks */
      float k = 1.0 - abs(2.0 * vn3(vO * vec3(0.021, 0.014, 0.021) + vec3(0, -uT * 0.12, uT * 0.05)) - 1.0),
        k2 = 1.0 - abs(2.0 * vn3(vO * 0.05 + vec3(uT * 0.05, 0, 0)) - 1.0);
      em = uHeat.w * (0.1 + 1.15 * pow(k, 6.0) + 0.45 * pow(k2, 8.0));
      c = vec3(0.02, 0.008, 0.008);
      ao = 0.5;
    }
  } else if (uLook.z > 0.0) {
    // The great eye, so near that its iris is a country: a well of slow fire with black threads standing in it, all running inwards. uHeat.x: how hot.
    float h = uHeat.x;
    vec3 u = normalize(vO);
    vec3 g = vec3(sin(uLook.x) * cos(uLook.y), sin(uLook.y), cos(uLook.x) * cos(uLook.y)),
      ex = normalize(vec3(g.z, 0.0, -g.x)),
      ey = cross(g, ex);
    vec3 v = normalize((uEye - vW) * mat3(uModel));
    vec3 k = u - v * 0.16 * max(0.0, dot(u, g));
    vec2 q = vec2(dot(k, ex), dot(k, ey)) + 0.13 * vec2(dot(v, ex), dot(v, ey));
    float d = length(q),
      a = atan(q.y, q.x);
    /* two pupils: each half of the iris has its own */
    vec2 pq = vec2(abs(q.x) - uLook.w, q.y);
    if (uLook.w <= 0.0) pq.x = q.x;
    float hi = sqrt(max(0.0, 1.0 - pq.y * pq.y * 7.5)),
      slit = abs(pq.x) / (0.006 + uLook.z * 0.15 * hi),
      rim = 0.66 + 0.02 * sin(a * 9.0 + 2.0 * sin(a * 4.0)),
      run = uT * 0.07;
    float warp = vn(vec2(a * 5.0, d * 5.0 + run * 3.0)) - 0.5;
    float f1_ = vn(vec2(a * 19.0 + warp * 5.0, d * 5.0 + run * 4.0)),
      f2_ = vn(vec2(a * 47.0 + warp * 9.0, d * 11.0 + run * 6.0)),
      f3_ = vn(vec2(a * 111.0 + warp * 12.0, d * 17.0 + run * 9.0));
    float thread = smoothstep(0.3, 0.75, f1_ * 0.5 + f2_ * 0.35 + f3_ * 0.25),
      well = vn(vec2(a * 7.0 + 30.0, d * 8.0 + run * 2.0)),
      crypt = smoothstep(0.62, 0.78, well) * smoothstep(0.15, 0.3, d) * smoothstep(0.6, 0.45, d);
    float iris = smoothstep(rim, rim - 0.05, d),
      collar = exp(-pow((d - 0.3 - 0.03 * sin(a * 13.0 + warp * 8.0)) * 17.0, 2.0)),
      open = smoothstep(0.9, 1.12, slit);
    /* hot at the pupil, a dark ring out at the edge */
    em =
      iris *
      open *
      (1.0 - 0.85 * crypt) *
      ((0.1 + 0.62 * thread) * mix(1.15, 0.28, smoothstep(0.1, 0.62, d)) + 0.3 * collar * (0.4 + thread)) *
      (0.35 + 0.85 * h);
    em = max(em, h * 0.95 * smoothstep(1.55, 1.12, slit) * open * smoothstep(0.42, 0.3, abs(pq.y)));
    em *= 1.0 - 0.9 * smoothstep(rim - 0.1, rim - 0.015, d);
    fl = smoothstep(0.55, 1.0, em) * 0.5;
    /* the white of it has not been white for long: dark flesh, and vessels that branch towards the iris */
    vec2 w2 = u.xy * 5.0 + 1.3 * vec2(vn(u.xy * 4.0), vn(u.yx * 4.0 + 9.0));
    float vessel = pow(1.0 - abs(2.0 * vn(w2) - 1.0), 9.0) + 0.6 * pow(1.0 - abs(2.0 * vn(w2 * 2.7 + 4.0) - 1.0), 8.0),
      white = smoothstep(rim - 0.02, rim + 0.05, d);
    c = mix(vec3(0.012, 0.003, 0.004), mix(vec3(0.16, 0.06, 0.055), vec3(0.3, 0.008, 0.01), min(vessel, 1.0)), white);
    em = max(em, white * (0.25 + 0.5 * h) * smoothstep(0.55, 1.2, vessel) * smoothstep(rim + 0.45, rim, d));
    n = normalize(n + (ex * (f1_ - 0.5) + ey * (f2_ - 0.5)) * 0.9 * iris);
    gl = 1.0;
    ao = mix(1.0, vAO, 0.3);
  } else {
    // An eye: a wet ball with a burning well in it, a slit across the opening of the lids. It looks where the camera looks, which is always him.
    float h = uHeat.x;
    vec3 u = normalize(vO);
    mat3 M = mat3(uModel);
    vec3 him = (uEye - uCamera[2] * uFar - uModel[3].xyz) * M,
      g = normalize(normalize(him) * vec3(0.8, 0.8, 1.0) + vec3(0, 0, 0.45)),
      v = normalize((uEye - vW) * M);
    g = normalize(g + 0.02 * vec3(sin(uT * 2.1 + sin(uT * 5.3)), cos(uT * 1.7), 0.0));
    vec3 ax = vec3(1, 0, 0),
      ex = normalize(ax - g * dot(ax, g)),
      ey = cross(g, ex);
    // The iris lies deep under the wet surface, so it slides when we move.
    vec3 k = u - v * 0.34 * max(0.0, dot(u, g));
    vec2 q = vec2(dot(k, ex), dot(k, ey)) + 0.22 * vec2(dot(v, ex), dot(v, ey));
    float d = length(q),
      a = atan(q.y, q.x);
    gl = 1.0;
    ao = mix(vAO, 1.0, 0.35);
    if (h >= 0.0) {
      float slit = abs(q.x) / (0.035 + 0.15 * h * (0.8 + 0.2 * sin(uT * 1.3)) * sqrt(max(0.0, 1.0 - q.y * q.y * 2.6))),
        fib = vn(vec2(a * 11.0, d * 3.0 - uT * 0.35)) * 0.65 + vn(vec2(a * 27.0, d * 7.0)) * 0.45,
        iris = smoothstep(0.86, 0.78, d) * smoothstep(0.85, 1.25, slit);
      float web = smoothstep(0.1, 0.0, abs(vn(u.xy * 7.0 + 3.0 * vn(u.yx * 4.0)) - 0.5));
      c =
        mix(vec3(0.12, 0.035, 0.045), vec3(0.3, 0.01, 0.015), web) *
        smoothstep(0.75, 0.95, d) *
        (1.0 - 0.5 * smoothstep(0.9, 1.2, d));
      em = iris * step(0.02, h) * (0.18 + 0.8 * h) * (0.32 + 0.75 * fib) * mix(1.25, 0.5, smoothstep(0.12, 0.8, d));
      em = max(em, h * 0.98 * smoothstep(1.7, 1.12, slit) * smoothstep(0.95, 1.1, slit) * smoothstep(0.8, 0.5, d));
    } else {
      float w2 = vn3(u * 4.0 + uT * 0.1);
      c = vec3(0.12, 0.02, 0.02) * w2;
      em = smoothstep(0.62, 0.8, w2) * 0.55 * max(0.0, 2.0 + h);
      n = normalize(n + 0.8 * (vec3(w2, r, r2) - 0.5));
    }
  }
  if (m == 4 && uBloody > 0.5 && !gate && uKeen <= 0.0 && uOwn <= 0.0) c *= 0.2, gl *= 0.35; // Teeth that only hang there are old and brown: pale points are for what bites.
  if (uPale > 0.0) {
    c = mix(c, vec3(0.34, 0.35, 0.42) * (0.55 + 0.9 * r2), uPale);
    al = mix(al, vec3(1.3 * max(al.r, al.g)), uPale);
    em *= 1.0 - uPale;
  } // Not real yet: ash all through, and nothing in it burns.
  // Small creatures keep clean, clear colours of their own: ivory, linen and near-black, with only a little of the giant's skin on them.
  if (uOwn > 0.0 && m != 8 && m != 5) {
    vec3 w =
      m == 4
        ? mix(vec3(0.27, 0.17, 0.13), vec3(0.6, 0.5, 0.37), smoothstep(0.25, 0.85, ao)) *
        (0.62 + 0.5 * smoothstep(0.3, 0.62, r))
        : m == 6
          ? mix(vec3(0.22, 0.17, 0.23), vec3(0.66, 0.6, 0.6), smoothstep(0.3, 0.9, ao))
          : m == 1
            ? vec3(0.42, 0.31, 0.42)
            : m == 2
              ? mix(vec3(0.2, 0.08, 0.33), vec3(0.5, 0.24, 0.62), r2)
              : vec3(0.022, 0.018, 0.026);
    /* On the giant: cold bone, wet dark flesh, and black between them. */
    if (uBloody > 0.5)
      w =
        m == 4
          ? mix(vec3(0.09, 0.06, 0.05), vec3(0.98, 0.76, 0.36), smoothstep(0.3, 0.95, ao)) *
          (0.72 + 0.4 * smoothstep(0.3, 0.62, r))
          : m == 2
            ? mix(vec3(0.07, 0.008, 0.012), vec3(0.24, 0.035, 0.035), r2)
            : m == 1
              ? vec3(0.34, 0.28, 0.2)
              : vec3(0.012, 0.008, 0.012);
    c = mix(c, w, uOwn);
    al = mix(al, vec3(1), uOwn * 0.75);
    on *= 1.0 - 0.6 * uOwn;
    gl = mix(gl, m == 4 ? 0.75 : m == 6 ? 0.2 : 0.95, uOwn);
  }
  // Where he can be hurt: raw flesh in knots, standing out of it. All round it the rest of him is colder and darker. Teeth, eyes and fire stay what they are.
  float raw = 0.0;
  if (uCold.x > 0.0) {
    float grain = vn3(vO / uTile * 5.0);
    for (int i = 0; i < 3; i++)
      if (uQuick[i].w > 0.0)
        raw = max(raw, 1.0 - smoothstep(0.72, 1.0, length(vW - uQuick[i].xyz) / uQuick[i].w + 0.5 * (grain - 0.5)));
    float cold = uCold.x * (1.0 - raw),
      g = dot(c, vec3(0.3, 0.5, 0.2));
    if (m == 7) cold = raw = 0.0;
    if (m == 4) raw = 0.0;
    c = mix(c, g * vec3(0.72, 0.86, 1.15), cold * 0.85) * (1.0 - (0.25 + 0.45 * uCold.z) * cold);
    al = mix(al, vec3(dot(al, vec3(0.33))), cold * 0.7);
    if (m == 8 || m == 5) em *= mix(1.0, 0.3, cold);
    if (raw > 0.0) {
      vec4 k = cords(vO / uCold.y, uT);
      float rim = smoothstep(0.0, 0.35, raw) * smoothstep(1.0, 0.5, raw);
      c = mix(c, 1.05 * flesh(k.w, r) * mix(vec3(1), vec3(0.45, 0.66, 0.57), uCold.z) * (1.0 - 0.75 * rim), raw);
      al = mix(al, uOwn > 0.0 ? vec3(0.34, 0.23, 0.14) : vec3(1), raw);
      /* the small ones stand in bright light of their own: without this it would look like skin */
      on = mix(on, vec3(0), raw);
      n = normalize(n + k.xyz * (uOwn > 0.0 ? 1.3 : 3.2) * raw);
      ao = mix(ao, mix(0.35, 1.0, k.w), raw);
      gl = mix(gl, uOwn > 0.0 ? 0.12 : 1.0, raw);
      em *= 1.0 - raw;
      fl *= 1.0 - raw;
    }
  }
  // The fire in a vessel, seen through its skin: a thread of it always runs, and a lump shines through everything but the thickest cords.
  if (uVein.z > 0.0 && uVeinB.w > 0.0) {
    float a = (vO.x - uVein.x) / uVein.z,
      b = (vO.x - uVein.y) / uVein.z,
      lump = exp(-a * a * 1.3) + exp(-b * b * 1.3),
      thin =
        smoothstep(0.95, 0.2, vAO) * 0.6 +
        0.4 * smoothstep(0.35, 0.7, vn3(vec3(vO.x * 0.022 - uT * 2.6, vO.yz * 0.16)));
    float in_ =
      uVeinB.w *
      max(
        1.15 * lump * mix(0.6, 1.0, thin),
        0.42 * thin * smoothstep(0.5, 0.75, vn3(vec3(vO.x * 0.011 - uT * 3.2, vO.yz * 0.05)))
      );
    em = max(em, min(in_, 0.96));
    c *= 1.0 - 0.6 * min(in_, 1.0);
    fl = 0.0;
  }
  // What is where he is and can hurt has a calm surface, pale nails and a hard pale edge. Nothing else has all three.
  if (uKeen > 0.0) {
    float grey = dot(al, vec3(0.33));
    al = mix(al, vec3(max(grey, 0.55)), 0.6 * uKeen);
    on *= 1.0 - 0.55 * uKeen;
    if (m == 4)
      c = mix(
        c,
        mix(vec3(0.16, 0.085, 0.06), vec3(0.7, 0.62, 0.48), smoothstep(0.5, 1.0, vTooth) * smoothstep(0.25, 0.95, ao)),
        uKeen
      );
    /* A tooth keeps its own light and shadow: brown at the root, bone at the point. */
    float q = 1.0 - max((n * uCamera).z, 0.0),
      edge =
        uKeen *
        (m == 4
          ? 0.62 * smoothstep(0.62, 0.9, q) * smoothstep(0.2, 0.6, ao)
          : 0.8 * smoothstep(0.62, 0.86, q) * smoothstep(0.1, 0.45, ao));
    if (uBloody > 0.5 && m == 4) edge = max(edge, uKeen * smoothstep(0.6, 0.95, vTooth) * smoothstep(0.25, 0.6, q));
    /* the end that strikes is as hot as what he bleeds */
    edge *= 1.0 - raw;
    if (edge > em) em = edge, fl = 1.0;
  } // The hand between the sky and the ground: what light comes past the fingers lies on the ground, and under each finger it is dark.
  else if (uCastLight > 0.0 && dot(n, uCastUp.xyz) > 0.25) {
    float near = 1e3,
      dark = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 d = vW - uCast[i].xyz;
      float y = dot(d, uCastUp.xyz);
      float level = 1.0 - smoothstep(12.0, 30.0, abs(y));
      if (level <= 0.0) continue;
      d -= uCastUp.xyz * y;
      /* On a wall that faces us a shadow is round; on the ground it is seen from the side. */
      float l = uCastUp.z > 0.7 ? length(d) : length(vec2(dot(d, uCamera[0]), 0.4 * dot(d, uCamera[2])));
      near = min(near, l + 130.0 * (1.0 - level));
      dark = max(dark, level * uCast[i].w * smoothstep(uCastUp.w * 1.25, uCastUp.w * 0.7, l + 7.0 * (r2 - 0.5)));
    }
    float day = uCastLight * smoothstep(190.0, 60.0, near);
    al = mix(al, al * 3.2 + vec3(1.1, 0.92, 0.78), day);
    ao = mix(ao, 1.0, 0.5 * day);
    al *= 1.0 - 0.96 * dark;
    ao *= 1.0 - dark;
    gl *= 1.0 - dark;
  }
  if (vTense.x + vTense.y > 0.01) {
    /* Stretched over the muscle the skin turns pale, and the blood pressed along under it shines through its folds. */
    float k = vTense.x * vTense.x;
    al = mix(al, al * 1.9 + vec3(0.3, 0.15, 0.1), k);
    al *= 1.0 - 0.75 * vTense.y * (1.0 - k);
    ao = mix(ao, 1.0, 0.4 * k);
    float seam = smoothstep(0.75, 0.25, vAO) * vTense.x;
    if (seam * 0.9 > em) em = seam * 0.9, fl = 0.0;
  }
  n = normalize(n + on * 1.05);
  vec3 e = n * uCamera;
  if (uOwn > 0.0 && m != 8) {
    float q = 1.0 - max(e.z, 0.0);
    float edge = uOwn * 0.42 * q * q * smoothstep(-0.3, 0.7, e.y);
    /* On the giant they stand in pale light from above, which nothing else there has. */
    if (uBloody > 0.5) {
      edge = uOwn * 0.4 * pow(q, 1.6) * smoothstep(-0.45, 0.6, e.y);
      fl = edge > em ? 1.0 : 0.0;
      if (m != 5) c = min(c * 1.25, vec3(1.0));
    }
    em = max(em, edge * (1.0 - raw));
    if (uGlow > 0.0 && uBloody > 0.5) {
      float rim = smoothstep(0.3, 0.55, q),
        cr = cracks(vO.xy * 0.16 + vO.z * 0.1, uT);
      em = mix(em, max(rim, max(0.3, cr * 0.8)), min(uGlow * 1.6, 1.0));
      fl = rim > 0.5 ? 1.0 : 0.0;
      c *= 1.0 - 0.9 * min(uGlow * 1.6, 1.0);
      gl *= 1.0 - 0.8 * min(uGlow, 1.0);
    } else if (uGlow > 0.0) {
      em = max(em, uGlow * (0.8 + 0.2 * q) * mix(0.45, 1.0, smoothstep(0.1, 0.6, ao)));
      c = mix(c, vec3(1.0, 0.8, 0.55), 0.7 * min(uGlow, 1.0));
    }
  }
  if (e.z < 0.03) e.z = 0.03;
  e = normalize(e);
  // Depth is squeezed the further away it is, so light still reaches the giant. Clouds swallow what is low.
  float z = (uFar - w) * uUnit;
  z = z < 0.0 ? -170.0 * log(1.0 - z / 170.0) : min(z, 95.0);
  z -= 1100.0 * smoothstep(uFog.x, uFog.y, vW.y + 260.0 * (fbm(vW.xz * 0.0011 + uT * 0.02) - 0.5));
  // The two halves of a skull that has split: raw and burning along the edge.
  if (uHalf != 0.0) {
    float q = vO.x * uHalf + 9.0 * (vn3(vO.yzz * 0.05) - 0.5);
    float line = smoothstep(7.0, 0.0, q);
    em = max(em, 1.1 * line);
    c *= 1.0 - line;
    if (line > 0.3) fl = 1.0;
  }
  o0 = vec4(e.xy, z, uNeat > 0.5 && uOwn > 0.0 ? 3.0 : 1.0 + max(clamp(uKeen, 0.0, 1.0), 0.01 * uBoss));
  /* like a piece: over 1 it is keen; a trace over 1 only tells that it belongs to the boss */
  o1 = vec4(sqrt(clamp(c * al * uDim, 0.0, 1.0)), gl);
  o2 = vec4(
    em,
    clamp(ao, 0.0, 1.0),
    float(
      uPale > 0.5
        ? 4
        : uBloody > 0.5 &&
        ((uOwn > 0.0 && m != 8 || uKeen > 0.0) && em > 0.0 || gate && m == 8 || uVeinB.w > 0.0 && uVein.z > 0.0)
          ? 5
          : m
    ) /
      8.0,
    fl
  );
}
void main() {
  #ifdef GHOST
  float f = torn();
  if (f <= 0.1 || uCopy.w > 0.0) ghost(f);
  else
  #endif
  {
    if (uHalf != 0.0 && vO.x * uHalf + 9.0 * (vn3(vO.yzz * 0.05) - 0.5) < 0.0) discard;
    surface();
  }
}
