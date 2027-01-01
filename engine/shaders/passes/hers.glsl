// Her web, as a rule and not as a drawing: how far a point is from the nearest strand, where on the strand that is, and which way it runs there. Uneven spokes, rings that sag inwards between them, and holes.
uniform vec4 uWeb; /* hub x, z; seconds since her blow, 0 before it; how bright the web is */
const float SPOKES = 17.0;
float spoke(float i) {
  return i + (h11(mod(i, SPOKES) * 3.7 + 1.3) - 0.5) * 0.62;
}
float strand(vec2 q, float seed, out vec2 to, out vec2 way) {
  q += vec2(vn(q * 0.011 + seed) - 0.5, vn(q * 0.011 + seed + 31.0) - 0.5) * min(34.0, length(q) * 0.22);
  float r = max(length(q), 0.001),
    a = fract(atan(q.y, q.x) / 6.2831853 + 1.0) * SPOKES,
    i = floor(a);
  if (a < spoke(i)) i -= 1.0;
  else if (a >= spoke(i + 1.0)) i += 1.0;
  float A = spoke(i),
    B = spoke(i + 1.0),
    u = clamp((a - A) / (B - A), 0.0, 1.0),
    near = u < 0.5 ? A : B,
    t = near * 6.2831853 / SPOKES;
  vec2 dir = vec2(cos(t), sin(t));
  float al = dot(q, dir),
    ds = abs(q.x * dir.y - q.y * dir.x);
  to = dir * al - q;
  way = dir;
  float dip = 1.0 - 0.24 * 4.0 * u * (1.0 - u),
    k = pow(r / dip / 24.0, 0.8),
    best = 1e5;
  for (float j = max(1.0, floor(k) - 0.0); j <= floor(k) + 1.0; j++) {
    float id = mod(i, SPOKES) + seed * 7.0;
    if (h21(vec2(id, j + 0.5)) < 0.16) continue;
    float R = j + (h11(j + seed) - 0.5) * 0.5 + (h21(vec2(id, j)) - 0.5) * 0.12,
      rr = 24.0 * pow(R, 1.25) * dip,
      d = abs(rr - r);
    if (d < best) {
      best = d;
      if (d < ds) {
        to = q / r * (rr - r);
        float s = 0.24 * 4.0 * (1.0 - 2.0 * u) / dip * SPOKES / (6.2831853 * (B - A));
        way = normalize(vec2(-q.y, q.x) / r - q / r * s);
      }
    }
  }
  return min(ds, best);
}
// How far the field has become hers here: her blow runs out from under her, and what it has passed comes to rest in another order.
float since(vec2 p) {
  return uWeb.z - length(p - uWeb.xy) / 250.0;
}
float hers(float t) {
  return smoothstep(0.15, 2.1, t);
}
