// Inside the black sun. Its walls are the dead, laid round a hole in the middle of the picture, and the fall folds them until they tear.
// uTrip: how deep (0 the edge, .5 folded, 1 torn open), how far he has fallen, how far the whole thing has turned, seed. uF0, uF1, uF2 hold the giant's skin here.
uniform vec4 uTrip;
const vec3 TORN = vec3(0.42, 1.0, 1.12);
// From the middle: x how far out, in half heights of the picture; y the angle.
vec2 polar(vec2 p) {
  vec2 s = (p - uView.xy) / uView.w;
  return vec2(length(s), atan(s.y, s.x));
}
vec3 hue(float x) {
  vec3 c = 0.5 + 0.5 * cos(6.283 * (x + vec3(0.0, 0.47, 0.82)));
  return c * c * vec3(1.0, 0.2, 1.0);
} // blood, violet, a little gold; never the hero's cyan
/**
 * Light from hoops that rush outward past him. z: how deep.
 */
float hoop(float z) {
  float f = fract(z);
  return exp(-f * 9.0) + 0.35 * exp(-(1.0 - f) * 40.0);
}
vec3 rift(vec2 p) {
  float k = uTrip.x,
    t = uT,
    far = uTrip.y,
    sd = uTrip.w;
  vec2 q = polar(p);
  float r = max(q.x, 0.004),
    a = q.y + uTrip.z,
    z = 0.72 / r + far * 0.0011;
  float enter = smoothstep(0.04, 0.3, k),
    fold = smoothstep(0.25, 0.6, k),
    tear = smoothstep(0.72, 1.0, k),
    near = smoothstep(0.1, 0.5, r),
    deep = smoothstep(0.015, 0.12, r);
  vec3 c = vec3(0);
  // 1. The edge: storm and stars pulled into threads, and the ring of the sun coming up round him and past him.
  if (enter < 1.0) {
    float tw = a + 0.55 / r * 0.3 + far * 0.0002,
      s = 0.0;
    for (int i = 0; i < 3; i++) {
      float n = 90.0 + 70.0 * float(i),
        id = floor(tw / 6.2832 * n),
        h = h21(vec2(mod(id, n), float(i) * 7.0 + sd)),
        u = fract(tw / 6.2832 * n) - 0.5,
        v = fract(log(r) * 0.55 - far * 0.00042 * (1.0 + h) + h * 17.0);
      s += smoothstep(0.5, 0.0, abs(u)) * pow(v, 14.0) * step(0.45, h) * (0.4 + h);
    }
    float cl = fbm(vec2(cos(a), sin(a)) * 2.1 + vec2(log(r) * 1.7 - far * 0.0007, log(r) * 0.6)),
      R = 0.5 + 2.6 * smoothstep(0.0, 0.24, k),
      x = r - R;
    vec3 storm =
      mix(vec3(0.5, 0.03, 0.05), uHazeOut * 2.0, smoothstep(0.0, 1.3, abs(x))) * smoothstep(0.35, 0.85, cl) * 1.1;
    c +=
      (1.0 - enter) *
      (storm +
        vec3(1.0, 0.72, 0.45) * s * 1.3 * deep +
        (uHazeIn * exp(-abs(x) * 6.0) * (0.4 + cl) + vec3(1.0, 0.86, 0.62) * exp(-abs(x) * 42.0) * 2.6));
    c *= mix(1.0, smoothstep(-0.02, 0.01, x), (1.0 - enter) * 0.9);
  }
  // 2. The walls. They fold like a mirror box, more and more, and every hoop turns them a little further.
  if (enter > 0.0) {
    float step1 = floor(z),
      N = 4.0 + 2.0 * floor(h11(step1 * 3.1 + sd) * 3.9),
      w = 6.2832 / N,
      b = a + fold * (0.5 * sin(z * 0.7 + t * 0.3) + (h11(step1 + sd) - 0.5) * 1.4) + 0.12 * sin(z * 1.3 - t * 0.5);
    float m = abs(mod(b, w) - w * 0.5);
    b = mix(b, m + w * 0.25, step(0.02, fold));
    float bend = fold * 0.16 * sin(m * 9.0 + z * 2.0);
    vec2 u = vec2(b / 6.2832 * 3.0, z * 0.62 + bend);
    float lod = log2(768.0 * max(1.0 * 0.62 * 0.72 / (r * r), 3.0 / (6.2832 * r)) / (uRes.y * 0.5));
    vec4 A = textureLod(uF0, u, lod),
      B = textureLod(uF1, u, lod),
      C = textureLod(uF2, u, lod);
    vec3 al = B.rgb * B.rgb;
    vec2 n = A.xy / max(A.a, 0.01);
    // Lit by the hoops as they go by, from the middle, and by colour that runs through the cracks.
    float hp = hoop(z * 1.0),
      low = max(0.0, -n.y * 0.8 + 0.35),
      side = pow(max(0.0, abs(n.x)), 1.5),
      vein = pow(0.5 + 0.5 * sin(6.283 * (C.a * 3.0 + z * 0.5 - t * 0.35)), 10.0) * (1.0 - C.g),
      shade = exp(-0.16 / r) * near;
    vec3 h = hue(z * 0.13 + fold * (m * 0.35 + 0.12 * sin(z + t * 0.4)) + 0.06 * t * fold);
    vec3 wall =
      al *
        (vec3(0.9, 0.13, 0.2) * (1.0 - fold) + h * 1.5 * fold + 0.12) *
        (low * (0.35 + 3.2 * hp) + side * 0.6) *
        C.g *
        1.7 +
      h * (side * hp * 0.5 + vein * (0.1 + 0.55 * fold)) +
      vec3(1.0, 0.74, 0.5) * hp * hp * pow(low, 3.0) * B.a * 0.35;
    // The seams where the mirrors meet.
    float seam = exp(-min(m, abs(w * 0.5 - m)) * r * mix(60.0, 26.0, tear)) * fold;
    wall += mix(h * 0.5, TORN * 1.6, tear) * seam * (0.25 + hp) * near;
    c = mix(c, wall * shade, enter * deep);
    // Hoops themselves: thin, broken, fast.
    float brk = smoothstep(0.42, 0.6, vn(vec2(cos(a), sin(a)) * 2.6 + step1 * 7.0 + sd));
    c += mix(vec3(1.0, 0.3, 0.1), h * 1.2, fold) * hp * hp * brk * near * enter * 0.5 * smoothstep(3.5, 0.6, r);
  }
  // 3. The way out: a point, then cracks that run outward from it, then nothing but light.
  float g = 0.5 + 0.5 * sin(t * 2.3);
  vec3 pit = mix(vec3(1.0, 0.35, 0.16), TORN, smoothstep(0.45, 0.85, k));
  c += pit * enter * (exp(-r * mix(26.0, 7.0, tear)) * (0.7 + 0.2 * g) + exp(-r * 90.0) * 2.0);
  if (tear > 0.0) {
    float e = 0.0;
    for (int i = 0; i < 2; i++) {
      float n = 7.0 + 6.0 * float(i),
        v =
          a * n / 6.2832 +
          1.1 * (vn(vec2(r * 5.0, sd + float(i) * 9.0)) - 0.5) +
          0.5 * (vn(vec2(r * 15.0, sd + 3.0)) - 0.5),
        h = h21(vec2(mod(floor(v), n), sd + float(i))),
        reach = tear * (0.5 + 1.9 * h);
      e += exp(-abs(fract(v) - 0.5) * r * mix(170.0, 14.0, tear * tear)) * smoothstep(reach, reach * 0.5, r);
    }
    c += TORN * e * tear * 1.5;
    c = mix(
      c,
      TORN * 1.5,
      smoothstep(0.86, 1.0, k) * (0.25 + 0.75 * smoothstep(2.2 * smoothstep(0.86, 1.0, k), 0.0, r))
    );
  }
  return c;
}
// The air between him and what comes at him, and the light on it: from behind, out of the middle, with a hoop's flash now and then.
vec3 riftAir(vec2 p) {
  float r = polar(p).x;
  return mix(vec3(0.05, 0.006, 0.03), TORN * 0.5, smoothstep(0.7, 1.0, uTrip.x)) * (0.4 + exp(-r * 3.0));
}
vec3 riftLight(vec4 g0, vec3 al, vec4 g2, float gloss, vec2 p) {
  vec3 n = vec3(g0.xy, sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy))));
  vec2 to = normalize(uView.xy - p + 1e-3);
  float f = max(0.0, dot(n.xy, to)),
    ed = pow(1.0 - n.z, 1.5),
    dep = max(0.0, -g0.z),
    flash = hoop(uTrip.y * 0.0011 + dep * 0.02),
    tear = smoothstep(0.55, 0.95, uTrip.x);
  vec3 back = mix(vec3(1.0, 0.42, 0.2), TORN, tear),
    cold = normalize(vec3(-0.35, 0.7, 0.6));
  float w = max(0.0, dot(n, cold));
  return (back * f * (ed * 2.4 + al * 2.4) * (0.55 + 0.9 * flash) +
    vec3(0.8, 0.68, 1.0) * (al * w * 3.2 + pow(w, 34.0) * gloss * 0.22)) *
  (0.3 + 0.7 * g2.y) *
  (1.0 - step(0.25, g2.x));
}
