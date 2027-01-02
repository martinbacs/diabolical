// The mouths carved into the floor are not quite dead. Each has its own slow rhythm, and most of them lie still. No extra picture is read: where one opens, the same carving is read a little to the side.
// s, c: as in layer(), from the floor's own zero. size: of the carving. Returns how deep inside an open mouth this point is, 0 outside; eye: what may look out of it.
const float MOUTH = 1.45;
float mouthing(float id, float t) {
  float h = h11(id * 1.7 + 4.0);
  if (h < 0.24) return 0.0; // some never do
  float u = fract(t / (8.0 + 9.0 * h) + h11(id + 60.0)) * 3.2;
  float wide = smoothstep(0.0, 0.42, u) * smoothstep(1.0, 0.72, u);
  return wide * (0.55 + 0.45 * h11(id * 3.1 + 9.0)) * (1.0 + 0.07 * sin(t * 5.0 + id));
}
float gape(inout vec2 s, inout vec2 c, float size, float t, out float eye) {
  eye = 0.0;
  float id = floor(s.x / size / MOUTH + 0.5);
  vec2 q = s / size - vec2(id * MOUTH, -0.88);
  float y = q.y / 0.38,
    w = 1.0 - y * y;
  if (w <= 0.0 || abs(q.x) > 0.44) return 0.0;
  float g = mouthing(id, t);
  if (g < 0.02) return 0.0;
  g *= 0.165 * sqrt(w);
  // teeth grow from the left and the right lip in turn, and each goes with its own
  float row = floor(q.y / 0.075 + 0.5),
    b = mod(row, 2.0) < 0.5 ? -0.055 : 0.055,
    a = g * smoothstep(0.44, 0.2, abs(q.x));
  if (q.x + a < b) {
    s.x += a * size;
    c.x += a * size;
  } else if (q.x - a > b) {
    s.x -= a * size;
    c.x -= a * size;
  } else {
    // in one of many something looks out, for as long as it is open
    if (h11(id * 5.3 + 1.0) > 0.86) {
      vec2 e = (q - vec2(0.02 * sin(t * 0.7 + id), 0.03)) / vec2(0.1, 0.085 * smoothstep(0.03, 0.09, g));
      float r = length(e);
      eye = r < 1.0 ? abs(e.x - 0.25 * sin(t * 0.45 + id * 2.0)) < 0.17 ? 0.04 : 1.0 - 0.6 * r * r : 0.0;
    }
    return 1.0;
  }
  return 0.0;
}
// The inside: dark, a little wet.
void throat(float eye, float y, inout vec4 o0, inout vec4 o1, inout vec4 o2) {
  o0 = vec4(0.0, 0.25, 8.0, 1.0);
  o1 = eye > 0.0 ? vec4(vec3(0.95, 0.78, 0.5) * eye, 0.9) : vec4(0.07, 0.006, 0.008, 0.15);
  o2 = vec4(0.0, eye > 0.0 ? 0.8 : 0.05, 0.0, 0.5);
}
