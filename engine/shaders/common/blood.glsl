// The giant's blood. It is molten: it burns where the air gets to it, and it was burning before it left him.
// What can hurt is told by its skin alone: a black line, then a rim that is almost white. Nothing that only burns in the background has that rim.
uniform vec3 uBlood;
// Cracks in the crust that floats on it. 0..1, thin and hard. They run slowly, and join up like cracks do.
float cracks(vec2 p, float T) {
  p += 1.1 * vec2(vn(p * 1.3 + 3.0), vn(p.yx * 1.3 + 11.0));
  float a = abs(vn(p + vec2(T * 0.12, -T * 0.3)) - 0.5),
    b = abs(vn(p * 2.3 - vec2(T * 0.2, T * 0.35) + 7.0) - 0.5);
  return max(smoothstep(0.07, 0.02, a), 0.6 * smoothstep(0.05, 0.015, b));
}
// How hot it is under the crust. 0..1, slow.
float heat(vec2 p, float T) {
  float n = fbm(p * 0.6 + vec2(T * 0.12, -T * 0.3)),
    m = fbm(p * 1.4 + n * 2.0);
  return smoothstep(0.35, 0.8, n * 0.6 + m * 0.5);
}
// Plates of crust that float on it. x: how far to the nearest seam, y: a number of its own for each plate, zw: which way the plate leans.
vec4 plates(vec2 p) {
  vec2 i = floor(p),
    f = p - i;
  float d1 = 9.0,
    d2 = 9.0;
  vec2 own = vec2(0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 c = vec2(x, y),
        r = h22(i + c),
        e = c + 0.15 + 0.7 * r - f;
      float d = dot(e, e);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        own = r;
      } else d2 = min(d2, d);
    }
  return vec4(sqrt(d2) - sqrt(d1), fract(own.x * 7.0 + own.y * 3.0), own - 0.5);
}
// h: how deep inside the shape. Below 0 nothing, then a black line, a rim as hot as iron in the forge, and behind it the melt, with crust on top where the air has cooled it. slope: how fast the depth grows, to the left and down. p: in pixels of the sprite grid, moving with the thing itself. T: seconds, already stepped. cold: how much crust, 0..1.
vec4 blood(float h, vec2 slope, vec2 p, float seed, float T, float cold) {
  if (h < 0.0) return vec4(0);
  if (h < 0.045) return vec4(0.02, 0.002, 0.0, 0.92);
  vec2 q = floor(p) + seed * 97.0;
  vec3 n = normalize(vec3(slope * 1.1, 0.75));
  float dz = bayer(floor(p)) - 0.5,
    slow = vn(q * 0.07 + vec2(T * 0.3, -T * 0.5)),
    fine = vn(q * 0.24 - vec2(T * 0.5, T * 0.2)),
    under = 0.5 - 0.5 * n.y; // it is hottest below, where the air does not reach
  // Torn plates of all sizes: the grid is bent a lot, and the seams between them gape or have closed.
  vec2 bend = vec2(vn(q * 0.09 + 31.0), vn(q.yx * 0.09 + 57.0)) * 2.6 + vec2(fine, vn(q * 0.3 + 11.0)) * 0.7;
  vec4 c = plates(q * 0.052 + bend);
  float deep = smoothstep(0.1, 0.24, h + 0.1 * (fine - 0.5) + 0.03 * dz),
    there =
      smoothstep(0.66, 0.5, c.y * 0.45 + 0.35 * slow + 0.5 * (under - 0.5) + 0.75 * (0.5 - cold)) *
      deep *
      step(0.01, cold),
    gape = 0.02 + 0.3 * slow * slow,
    seam = smoothstep(gape * 0.5, gape + 0.05, c.x + 0.04 * dz);
  // The melt: yellow where it is hottest, deep red in its folds, rounded by its own shadow.
  float hot = clamp(
    0.25 + 0.75 * slow + 0.3 * (fine - 0.5) + 0.35 * (under - 0.5) - 0.35 * smoothstep(0.1, 0.8, h),
    0.0,
    1.0
  );
  hot = floor(hot * 7.0 + dz + 0.5) / 7.0;
  vec3 melt = mix(uBlood * vec3(0.34, 0.16, 0.12), uBlood * 1.15, smoothstep(0.1, 0.55, hot));
  melt = mix(melt, vec3(1.4, 0.66, 0.14), smoothstep(0.62, 1.0, hot));
  melt *= 0.45 + 0.5 * n.z;
  // The crust: black stone, each plate leaning its own way, with the sky on its upper edges.
  vec3 m = normalize(n + vec3(c.zw * 0.9, 0.0) + vec3(0, 0, 0.1));
  float sky = max(0.0, dot(m, normalize(vec3(-0.25, 0.85, 0.45)))),
    shine = pow(max(0.0, dot(m, normalize(vec3(-0.2, 0.6, 0.8)))), 14.0);
  vec3 stone =
    vec3(0.02, 0.006, 0.006) +
    vec3(0.13, 0.026, 0.018) * sky * sky * (0.4 + 1.2 * fine) +
    vec3(0.34, 0.12, 0.07) * shine * fine;
  stone += uBlood * 0.3 * smoothstep(gape + 0.22, gape, c.x);
  vec3 body = mix(melt, stone, there * seam);
  // The rim is what tells him that it hurts. Almost white below and in front, orange where the crust comes over it.
  float rim = smoothstep(0.12 + 0.05 * fine, 0.065, h + 0.02 * dz);
  body = mix(
    body,
    mix(vec3(1.05, 0.3, 0.035), vec3(1.55, 1.05, 0.42), smoothstep(0.3, 0.75, under + 0.5 * (slow - 0.5))),
    rim
  );
  return vec4(body, 1.0);
}
