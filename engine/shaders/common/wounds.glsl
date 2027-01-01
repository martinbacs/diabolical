// Torn flesh, on top of a finished surface. Under the bone he is meat, and under the meat something is awake.
uniform sampler2D uWound;
uniform float uTorn;
uniform vec2 uGaze, uDown;
float torn0(vec2 l) {
  return textureLod(uWound, (l - uBox.xy) / uBox.zw * 0.5 + 0.5, 0.0).r;
}
float torn1(vec2 l) {
  float w = torn0(l);
  return w < 0.004
    ? 0.0
    : clamp(
      w +
        (vn(l * 12.0) * 0.6 + vn(l * 27.0) * 0.4 - 0.5) *
          0.34 *
          smoothstep(0.0, 0.22, w) *
          (1.0 - smoothstep(0.8, 0.96, w)),
      0.0,
      1.0
    );
}
// to: turns a direction on the sculpture into one on the stage
void wounds(vec2 l, mat2 to, inout vec4 n, inout vec4 mat, inout vec4 misc) {
  float w = torn1(l),
    run = 0.0;
  // blood runs down from every wound, in threads
  float col = vn(vec2(dot(l, vec2(uDown.y, -uDown.x)) * 22.0, 3.0));
  for (int i = 1; i < 5; i++) {
    float f = float(i);
    run = max(
      run,
      smoothstep(0.12, 0.4, torn0(l - uDown * f * 0.085)) * smoothstep(0.34 + 0.1 * f, 0.5 + 0.1 * f, col)
    );
  }
  run *= (1.0 - smoothstep(0.05, 0.2, w)) * step(misc.x, 0.5);
  mat.rgb = mix(mat.rgb, vec3(0.42, 0.03, 0.06), run * 0.85);
  mat.a = max(mat.a, run * 0.95);
  if (w <= 0.02) return;
  const float e = 0.03;
  vec2 g = vec2(torn1(l + vec2(e, 0)), torn1(l + vec2(0, e))) - w;
  float rim = smoothstep(0.02, 0.12, w) * (1.0 - smoothstep(0.14, 0.24, w)),
    meat = smoothstep(0.13, 0.2, w),
    deep = smoothstep(0.5, 0.6, w);
  vec2 q = l * vec2(1.0, 0.55) + 0.12 * vec2(vn(l * 4.0), vn(l * 4.0 + 7.0));
  float fib = vn(rot(0.6) * q * vec2(46.0, 8.0)),
    fat = smoothstep(0.62, 0.8, vn(l * 9.0 + 3.0));
  vec3 flesh = mix(vec3(0.36, 0.05, 0.09), vec3(0.74, 0.17, 0.2), fib);
  flesh = mix(flesh, vec3(0.84, 0.62, 0.5), fat * 0.5 * (1.0 - deep));
  // his hands are only stripped, to pale wet bone, so a blow is as easy to see as ever
  if (uTorn > 1.0) {
    flesh = mix(vec3(0.94, 0.88, 0.74), vec3(0.62, 0.16, 0.17), smoothstep(0.55, 0.8, fib) * 0.8 + fat * 0.2);
    deep = 0.0;
  }
  vec3 c = mix(mat.rgb * mix(vec3(1), vec3(0.5, 0.32, 0.34), rim), flesh, meat);
  float gloss = mix(mat.a, 0.8, meat);
  vec2 bump = (vec2(fib) - 0.5) * 0.5 * meat;
  if (deep > 0.0) {
    // eyes, packed like roe, all turned to him
    vec2 s = (l + 0.07 * vec2(vn(l * 3.0), vn(l * 3.0 + 5.0))) * rot(0.5) * 5.6,
      id = floor(s),
      f = fract(s);
    float near = 9.0;
    vec2 at = vec2(0),
      who = vec2(0);
    for (int y = -1; y < 2; y++)
      for (int x = -1; x < 2; x++) {
        vec2 o = vec2(x, y),
          h = h22(id + o),
          r = o + 0.5 + (h - 0.5) * 0.85 - f;
        float d = length(r) - 0.22 * h21(id + o + 3.0);
        if (d < near) {
          near = d;
          at = -r;
          who = id + o;
        }
      }
    float h = h21(who + 3.0),
      beat = fract(uLT * (0.11 + 0.1 * h) + h * 7.0),
      lid = smoothstep(0.0, 0.03, beat) * (1.0 - smoothstep(0.95, 1.0, beat)),
      R = 0.26 + 0.24 * h,
      d = length(at) / R;
    vec2 see = normalize(uGaze - l + 1e-4) * rot(0.5) * 0.42;
    float ball = 1.0 - smoothstep(0.88, 1.0, d),
      slit =
        1.0 -
        smoothstep(
          lid * sqrt(max(0.0, 1.0 - at.x * at.x / (R * R))) - 0.12,
          lid * sqrt(max(0.0, 1.0 - at.x * at.x / (R * R))),
          abs(at.y) / R
        ),
      open = ball * slit * lid;
    float i = length(at / R - see);
    vec3 eye = mix(vec3(0.95, 0.9, 0.74), vec3(0.6, 0.16, 0.22), smoothstep(0.45, 1.1, d + 0.3 * vn(at * 30.0 + who)));
    eye = mix(
      eye,
      mix(vec3(0.7, 0.62, 0.86), vec3(0.24, 0.12, 0.36), smoothstep(0.2, 0.46, i)),
      1.0 - smoothstep(0.42, 0.5, i)
    );
    eye = mix(eye, vec3(0.02), 1.0 - smoothstep(0.17, 0.24, i));
    vec3 bed = mix(vec3(0.2, 0.04, 0.13), vec3(0.46, 0.13, 0.24), ball);
    c = mix(c, mix(bed, eye, open), deep);
    bump = mix(bump, rot(0.5) * at / R * ball * 0.75, deep);
    gloss = mix(gloss, 1.0, deep);
    misc.y = mix(misc.y, mix(0.35, 1.0, ball), deep);
  }
  float k = max(meat, rim * 0.6);
  n.xy = mix(n.xy, n.xy * 0.35, meat) + to * (g / e * 0.16 + bump);
  float len = length(n.xy);
  if (len > 0.97) n.xy *= 0.97 / len;
  n.z -= w * 9.0;
  mat = vec4(c, gloss);
  misc.y *= 1.0 - 0.45 * rim;
  misc.x *= 1.0 - 0.6 * k;
}
