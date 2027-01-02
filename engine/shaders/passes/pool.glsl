/* Her whirlpool, see game/swarm/boss/pool.ts. uFig 0: how hot, how much, beat, way run. 1: where, how far it reaches. 2: low rings. 3: her last blow: where, beats since. uList: the eddies: where, how wide, which way. */
uniform vec4 uFig[4];
uniform vec4 uList[8];
uniform vec3 uWring; /* her web before it is the whirlpool: how far it has run round her, how much of it has gone over into it, how it glows */
// Where the web that lies here now came from. Every eddy opens in it like an iris: the threads are pushed aside, crowd round the hole and wind up, and no thread is ever cut. Then all of it runs round her, the nearer the faster.
vec2 wound(vec2 P) {
  if (uWring.x <= 0.0) return P;
  vec2 p = P - uFig[1].xy,
    o = p;
  for (int i = 0; i < 8; i++) {
    vec2 w = p - uList[i].xy;
    float r = uList[i].z,
      d = max(length(w), 0.01),
      e = max(d - r, 0.0),
      k = min(r / 30.0, 1.0),
      a = 6.5 * k * exp(-e / 21.0) * uList[i].w,
      c = cos(a),
      s = sin(a);
    o +=
      mat2(c, s, -s, c) *
        w *
        mix(1.0, sqrt(max(d * d - r * r, 0.0)) / d, exp(-e / 45.0)) *
        (1.0 + 1.7 * k * exp(-e / 32.0)) -
      w;
  }
  float a = 7.0 * uWring.x * exp(-length(p) / 150.0),
    c = cos(a),
    s = sin(a);
  return uFig[1].xy + mat2(c, s, -s, c) * o;
}
// It glows where it is wound tight, and inside the eddies there is nothing.
vec3 strain(vec3 c, vec2 P) {
  vec2 p = P - uFig[1].xy;
  float R = length(p),
    edge = 1e3,
    tight = 0.0;
  for (int i = 0; i < 8; i++) {
    float r = uList[i].z,
      d = length(p - uList[i].xy) - r;
    if (r < 0.3) continue;
    edge = min(edge, d);
    tight = max(tight, min(r / 12.0, 1.0) * exp(-max(d, 0.0) / 20.0));
  }
  float heat = max(uWring.z, 0.22 + 0.4 * min(uWring.x, 1.0)) * step(0.0005, uWring.x) * exp(-R / 210.0);
  c =
    c * (1.0 + 9.0 * heat + 7.0 * tight) +
    uRose * dot(c, vec3(1.0)) * (9.0 * heat + 13.0 * tight) +
    uRose * 0.05 * tight * tight;
  return c * smoothstep(-1.5, 1.0, edge) * (1.0 - uWring.y);
}
// How far the nearest thread is, in units; f counts one turn for each of them.
float strand(float f, float px, out float tight) {
  vec2 w = vec2(cos(f), sin(f));
  float s = max(length(vec2(length(dFdx(w)), length(dFdy(w)))) / (px * 1.3), 0.02);
  tight = smoothstep(1.3, 0.5, s * px);
  return abs(f - 6.2831853 * floor(f / 6.2831853 + 0.5)) / s;
}
vec3 pool(vec2 P, float px, float fore) {
  vec2 p = P - uFig[1].xy,
    o = p;
  float hot = fore * clamp(uFig[0].x, 0.0, 1.0),
    edge = 1e3,
    curl = 0.0,
    R = length(o),
    beat = uFig[0].z,
    thump = exp(-4.0 * fract(beat));
  // It breathes: swells run out from her, one every other beat, and the threads sway with them.
  float swell = sin(R * 0.04 - beat * 3.1415927),
    sway = 0.07 * sin(R * 0.023 + beat * 0.7854),
    cs = cos(sway),
    sn = sin(sway);
  p = mat2(cs, sn, -sn, cs) * p * (1.0 + 10.0 * swell / (R + 40.0));
  // Where she strikes, a jolt runs out through them.
  vec2 h = o - uFig[3].xy;
  float hd = length(h),
    hit = exp(-uFig[3].z * 1.1) * step(0.0, uFig[3].z),
    front = (hd - uFig[3].z * 110.0) / 22.0;
  p += h / max(hd, 1.0) * 15.0 * hit * front * exp(-front * front);
  // Round every eddy the stream is wound up, the nearer the tighter.
  for (int i = 0; i < 8; i++) {
    vec2 q = o - uList[i].xy;
    float w = uList[i].z,
      d = length(q) - w;
    if (w < 0.5) continue;
    edge = min(edge, d);
    float e = exp(-max(d, 0.0) / 17.0) * min(w / 12.0, 1.0),
      a = 2.6 * e * uList[i].w,
      c = cos(a),
      s = sin(a);
    curl = max(curl, e);
    p += mat2(c, s, -s, c) * q - q;
  }
  float r = max(length(p), 4.0),
    a = atan(p.x, p.y),
    t = uFig[0].w,
    tu,
    tv,
    u = strand(7.0 * a + 0.19 * r - t * 2.6, px, tu),
    v = strand(-9.0 * a + 0.19 * r - t * 2.6, px, tv),
    // Three broad arms in which it burns brighter: that is what one sees turning.
    arm = pow(0.5 + 0.5 * cos(3.0 * a + 0.045 * r - t * 1.3), 1.5),
    lush = (0.3 + 0.7 * arm) * (0.85 + 0.3 * max(swell, 0.0)) * (1.0 + 0.3 * uBass),
    w1 = max(0.5 + 0.35 * hot + 0.25 * thump * hot, px * 0.75),
    outer = smoothstep(-0.6, 0.8, edge);
  float lu = exp(-u * u / (w1 * w1)) * tu,
    lv = exp(-v * v / (w1 * w1)) * tv,
    knot = exp(-(u * u + v * v) / 14.0) * tu * tv;
  vec3 c = uRose * (lu + 0.7 * lv) * (0.3 + 0.75 * hot * lush);
  c += uRose * (exp(-u / 2.6) * tu + 0.7 * exp(-v / 2.6) * tv) * (0.05 + 0.26 * hot * lush);
  c += vec3(1.0, 0.75, 0.82) * knot * hot * (0.3 + 0.9 * arm + 0.5 * thump);
  c += uRose * hot * (0.015 + 0.055 * arm + 0.1 * curl);
  c *= outer;
  // Its rim is white hot, where one may stand it is black.
  float rim = exp(-edge * edge / max(0.9, px * px)),
    halo = exp(-max(edge, 0.0) / 5.0) * outer;
  c += mix(uRose, vec3(1.0, 0.86, 0.9), 0.2 + 0.8 * hot) * rim * (0.3 + 1.0 * hot) + uRose * halo * (0.1 + 0.55 * hot);
  for (int i = 0; i < 3; i++) {
    float d = uFig[2][i];
    if (d < 1.0) continue;
    d = abs(R - d);
    c += fore * (vec3(1.0, 0.92, 0.95) * exp(-d * d / 5.0) * 1.6 + uRose * exp(-d / 5.0) * 0.8);
  }
  return c * smoothstep(4.0, 30.0, R) * smoothstep(uFig[1].z + 20.0, uFig[1].z - 20.0, R);
}
