/* Her whirlpool, see game/swarm/boss/pool.ts. uFig 0: how hot, how much, beat, way run. 1: where, how far it reaches. 2: low rings. 3: her last blow: where, beats since. uList: the eddies: where, how wide, which way. */
uniform vec4 uFig[4];
uniform vec4 uList[8];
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
