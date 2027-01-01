// The sky of the level he was picked for. It is glass. Night blue at first, and something in it that could be cloud; later it is a face, and it is looking in.
// uLook: how rotten the level is, how much of the face is there. uSun: where it looks, and how far its eyes are open.
float soft0(float a, float b, float x) {
  return smoothstep(a, b, x);
}
vec3 abyss(vec2 p) {
  vec2 q = (p - uView.xy) / uView.w;
  float rot0 = uLook.x,
    see = uLook.y,
    t = uT,
    f = fbm(q * vec2(1.1, 2.1) + vec2(t * 0.012, 0.0)),
    g = fbm(q * vec2(2.3, 4.6) + f * 1.4 - vec2(t * 0.02, 0.0)),
    low = soft0(0.75, -0.75, q.y);
  vec3 c = mix(uHazeOut * 0.75, uHazeIn * 0.34, low * low * (0.55 + 0.7 * f));
  c += uHazeIn * 0.16 * soft0(0.42, 0.75, g) * (0.4 + 0.6 * low);
  // The face, a little to the left, as large as the sky. Lit from below: by what it is looking at.
  vec2 e = q - vec2(-0.18, 0.28);
  e.x += 0.02 * sin(t * 0.23);
  e *= 0.92;
  float m = abs(e.x),
    skull = length(e * vec2(0.95, 0.8) + vec2(0.0, 0.05));
  float brow = exp(-pow((e.y - 0.27 - 0.16 * m + 0.5 * m * m) * 9.0, 2.0)) * soft0(0.78, 0.5, m),
    cheek = exp(
      -dot((vec2(m, e.y) - vec2(0.4, -0.28)) * vec2(3.2, 5.0), (vec2(m, e.y) - vec2(0.4, -0.28)) * vec2(3.2, 5.0))
    ),
    nose = exp(-pow(m * 11.0, 2.0)) * soft0(0.2, -0.1, e.y) * soft0(-0.36, -0.2, e.y),
    rim = exp(-pow((skull - 0.74) * 13.0, 2.0)),
    jaw = exp(-pow((e.y + 0.62 - 0.35 * m * m) * 9.0, 2.0)) * soft0(0.42, 0.1, m);
  vec2 s = vec2(m - 0.285, e.y - 0.05);
  float pit = exp(-dot(s * vec2(5.2, 6.4), s * vec2(5.2, 6.4)) * 1.1),
    mouth = exp(-pow((e.y + 0.47 - 0.1 * m * m - 0.02 * sin(m * 60.0)) * 26.0, 2.0)) * soft0(0.34, 0.2, m);
  float shape = brow * 0.75 + cheek * 0.8 + nose * 0.6 + rim * 0.3 + jaw * 0.5;
  vec3 lit = mix(uHazeIn * 1.15, vec3(0.95, 0.55, 0.16), 0.28);
  c = mix(c, c * (0.3 + 0.25 * f), see * soft0(0.95, 0.55, skull) * 0.75);
  c += lit * shape * (0.55 + 0.7 * g) * 0.3 * see;
  c *= 1.0 - see * clamp(pit * 1.05 + mouth * 0.85, 0.0, 0.93);
  // Two lights, wet and far back, that go where he goes.
  vec2 eye = vec2(e.x - sign(e.x) * 0.285, e.y - 0.05) - vec2(uSun.x * 0.045, -0.045 + 0.04 * uSun.y);
  float open = uSun.z,
    lidd = abs(eye.y) / max(0.02, 0.042 * open),
    glint = exp(-dot(eye * vec2(26.0, 30.0), eye * vec2(26.0, 30.0))) * soft0(1.3, 0.6, lidd) * step(0.12, open),
    slit = soft0(0.0045, 0.01, abs(eye.x));
  c += vec3(1.0, 0.64, 0.2) * glint * (0.25 + 0.75 * slit) * (0.1 + 1.15 * see * see);
  // The glass itself: two long, still reflections.
  float w = q.x * 0.8 + q.y * 0.55;
  c += uHazeIn * 0.05 * (soft0(0.035, 0.0, abs(w - 0.72)) + 0.6 * soft0(0.012, 0.0, abs(w - 0.8)));
  return c;
}
vec3 gloom(vec2 p) {
  vec2 q = (p - uView.xy) / uView.w;
  return mix(uHazeOut * 0.7, uHazeIn * 0.26, smoothstep(0.9, -0.7, q.y));
}
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  vec3 n = vec3(g0.xy, sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy)))),
    l = normalize(vec3(-0.42, 0.78, 0.46));
  float near = exp(min(0.0, g0.z) * 0.006),
    d = max(0.0, dot(n, l)),
    s = pow(max(0.0, dot(n, normalize(l + vec3(0, 0, 1)))), mix(10.0, 46.0, gloss)),
    e = pow(1.0 - n.z, 2.0) * smoothstep(0.0, 0.9, n.y);
  return mix(uHazeIn, vec3(0.55, 0.52, 0.5), 0.45) *
  (al * d * 1.25 + s * gloss * 0.1 + e * 0.1) *
  g2.y *
  (0.3 + 0.7 * near) *
  (1.0 - step(0.25, g2.x));
}
