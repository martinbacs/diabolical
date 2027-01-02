// The dead in the giant's skin (sculpt/hide.glsl) are pressed together and still trying to get out. Near him a hand slowly closes, or a jaw falls open. No extra picture is read: where one moves, the same carving is read a little to the side. hole: how deep inside an open mouth this point is.
// uDead: where it lies, in the carving's own measure (8 to a repeat), then the way it points divided by its size. uClench: how far it has closed, over 0 a hand, under 0 a jaw; 0 ends the list. See game/colossus/dead.ts.
uniform vec4 uDead[6];
uniform float uClench[6];
vec2 stirred(vec2 u, float t, out float hole) {
  hole = 0.0;
  vec2 p = u * 8.0,
    off = vec2(0);
  for (int i = 0; i < 6; i++) {
    float a = uClench[i];
    vec2 d = p - uDead[i].xy,
      k = uDead[i].zw;
    if (a == 0.0 || dot(d, d) > 4.0) continue;
    vec2 q = vec2(dot(k, d), k.x * d.y - k.y * d.x),
      e = vec2(0);
    if (a > 0.0) {
      // The fingers fold in towards the palm, one after the other, never all at once.
      vec2 r = q - vec2(0.22, 0.13);
      float l = length(r),
        way = atan(r.y, r.x),
        own = 0.72 + 0.28 * sin(t * 1.15 - way * 2.6 + uDead[i].x * 5.0);
      e =
        r /
        max(l, 0.01) *
        0.3 *
        a *
        own *
        smoothstep(0.08, 0.5, l) *
        smoothstep(1.15, 0.62, l) *
        smoothstep(1.9, 1.25, abs(way));
    } else {
      // The jaw sinks with its teeth, the cheeks are drawn out, and between the two rows it is black.
      float g = -0.32 * a,
        x = abs(q.x),
        low = -0.6 - g,
        cheek = smoothstep(0.24, 0.34, x),
        fall = mix(step(q.y, low), smoothstep(-0.2, low - 0.1, q.y), cheek),
        v = (q.y + 0.6 + 0.5 * g) / (0.5 * g + 0.02),
        wide = 0.25 + 0.05 * sqrt(max(0.0, 1.0 - v * v)) - 0.05 * v * v;
      e.y = g * fall * smoothstep(-1.9, -1.15, q.y) * smoothstep(0.68, 0.42, x);
      hole = max(hole, smoothstep(1.0, 0.8, abs(v)) * smoothstep(wide, wide - 0.07, x));
    }
    off += vec2(k.x * e.x - k.y * e.y, k.y * e.x + k.x * e.y) / dot(k, k);
  }
  return u + off / 8.0;
}
