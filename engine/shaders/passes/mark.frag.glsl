#include "../common/noise.glsl"
// Danger has one language: fire. Black soot outside, blood red, the place's own fire colour, and a thin pale heart.
// Flames are drawn in hard steps on the pixel grid and move at 20 pictures a second, like drawn animation.
in vec2 P;
flat in vec4 a, b;
out vec4 o;
uniform vec4 uView;
uniform vec2 uRes;
uniform vec3 uFire;
uniform float uT, uGrid;
uniform vec4 uFace[2];
uniform sampler2D uH0;
float dz;
vec3 warm, fire, core;
// Five steps from soot to white heat. heat under 0 is nothing.
vec4 ramp(float h) {
  h += dz * 0.1;
  if (h < 0.0) return vec4(0);
  vec3 f = fire;
  if (h < 0.14) return vec4(f * 0.012, 0.8);
  if (h < 0.32) return vec4(f * 0.1 + vec3(0.008, 0, 0.004), 0.95);
  if (h < 0.56) return vec4(f * 0.46, 1.0);
  if (h < 0.84) return vec4(f * 1.35 + vec3(0.05, 0.03, 0.0), 1.0);
  if (h < 1.14) return vec4(warm * 1.7, 1.0);
  return vec4(mix(warm, core, 0.55) * 2.5, 1.0);
}
// Dark sinews that run through a flame and climb with it.
float sinew(vec2 q) {
  float v = vn(q + vec2(vn(q * 1.9) * 1.3, 0.0));
  return pow(1.0 - abs(v * 2.0 - 1.0), 7.0);
}
vec4 over(vec4 a, vec4 b) {
  return vec4(a.rgb * a.a + b.rgb * b.a * (1.0 - a.a), a.a + b.a * (1.0 - a.a));
}
float blob(vec2 q, vec2 r) {
  return length(q / r);
}
// How much of a skull's openings is here: two sockets under a heavy brow, a nose, a mouth pulled open by scream.
float holes(vec2 v, float scream) {
  v.x = abs(v.x);
  vec2 w = v - vec2(0.31, 0.06);
  w.y -= 0.5 * w.x;
  float e = max(blob(w, vec2(0.24, 0.21)), 1.0 + (w.y - 0.1) * 7.0),
    n = max(blob(v - vec2(0.0, -0.24), vec2(0.09, 0.13)), 1.0 - (v.x - 0.02) * 22.0),
    h = 0.09 + scream * 0.24;
  float m = blob(v - vec2(0.0, -0.56 - scream * 0.16), vec2(0.3 - 0.05 * scream, h));
  float tooth = abs(fract(v.x * 7.0 + 0.5) - 0.5) * 2.0,
    edge = abs(v.y + 0.56 + scream * 0.16) / h;
  if (edge > 0.52 && tooth < 0.62) m = max(m, 1.1);
  return min(min(e, n), m);
}
// A face as wide as several flames. All of them know it, so together they make one. x: how hollow it is here, y: how hot its bones are, z: how much this belongs to it.
// It is a gaunt head seen through fire, not a mask: no outline, nothing even, and its edges are the flames' own.
vec3 visage(vec2 p, float T) {
  vec2 v = rot(uFace[1].x) * (p - uFace[0].xy) / uFace[0].z;
  // it is fire: it is pulled upwards in strands and never holds still
  float strand = vn(vec2(p.x * 0.3, p.y * 0.035 - T * 2.6)) - 0.5,
    lick = vn(vec2(p.x * 0.75 + 9.0, p.y * 0.07 - T * 4.0)) - 0.5;
  v.x += (vn(vec2(v.y * 1.5 - T * 2.6, 3.7)) - 0.5) * 0.2;
  v.y += strand * 0.15 + lick * 0.1;
  float jaw = uFace[1].y,
    side = v.x < 0.0 ? 1.0 : 0.86,
    x = abs(v.x),
    chin = -0.8 - 0.25 * jaw,
    wide = v.y > 0.15 ? 0.6 : mix(0.6, 0.26, clamp((0.15 - v.y) / (0.15 - chin), 0.0, 1.0)),
    skin = smoothstep(1.25, 0.6, x / wide) * smoothstep(chin - 0.2, chin + 0.15, v.y) * smoothstep(1.0, 0.45, v.y);
  // deep sockets that sag outwards, one a little smaller
  vec2 e = vec2(x - 0.27, v.y - 0.2) / side;
  e.y -= 0.3 * e.x;
  float eye = blob(e, vec2(0.17, 0.14 + 0.04 * jaw)),
    nose = blob(vec2(x - 0.05, v.y + 0.15 - 0.5 * x), vec2(0.06, 0.12)),
    // a long mouth that is torn open; what hangs in it are strands of the same fire
    mouth = blob(vec2(v.x * (1.0 + 0.5 * max(0.0, v.y + 0.5)), v.y + 0.52 + 0.1 * jaw), vec2(0.2, 0.07 + 0.24 * jaw)),
    cheek = blob(vec2(x - 0.42 + 0.25 * (v.y + 0.3), v.y + 0.3), vec2(0.1, 0.26));
  float hollow = max(
    smoothstep(1.15, 0.8, min(eye, nose)),
    max(smoothstep(1.2, 0.7, mouth) * (1.0 - 0.7 * smoothstep(0.1, 0.3, lick)), 0.34 * smoothstep(1.2, 0.4, cheek))
  );
  float bone =
    smoothstep(0.13, 0.0, abs(e.y - 0.23)) * smoothstep(0.34, 0.1, abs(e.x)) +
    smoothstep(0.12, 0.0, abs(x - 0.38 + 0.5 * (v.y + 0.02))) * smoothstep(0.2, 0.04, abs(v.y + 0.06)) +
    0.7 * smoothstep(0.07, 0.0, x) * smoothstep(0.22, 0.05, abs(v.y - 0.12));
  // two flames over its brow lean outwards and curl back in: horns, for whoever looks
  float up = clamp((v.y - 0.45) / 0.85, 0.0, 1.0),
    horn =
      smoothstep(1.0, 0.3, abs(x - 0.36 - 0.34 * sin(up * 2.5)) / (0.16 * (1.0 - up) + 0.02)) *
      smoothstep(0.4, 0.55, v.y) *
      smoothstep(1.3, 1.15, v.y);
  return vec3(hollow * skin, max(bone * skin, 0.8 * horn), max(skin, 0.8 * horn)) * uFace[0].w;
}
// A hole burst through the stone: how deep it goes at x, in jagged steps, and how far the broken lip stands up.
float burst(float x, float R, float s) {
  float k = clamp(1.0 - abs(x) / R, 0.0, 1.0);
  float j = x * 0.42 + s * 50.0,
    c = floor(j),
    f = fract(j);
  return pow(k, 0.6) * (6.0 + 8.0 * mix(h11(c), h11(c + 1.0), f) * (0.4 + 0.6 * k));
}
float slabs(float x, float R, float s) {
  float t = 0.0;
  for (int i = 0; i < 6; i++) {
    float j = float(i),
      d = i < 3 ? -1.0 : 1.0,
      l = h11(j * 5.1 + s * 70.0),
      at = d * R * (0.62 + 0.21 * mod(j, 3.0)),
      w = 2.0 + 1.6 * l,
      u = (x - at) * d / w;
    t = max(t, (2.2 + 4.2 * l) * (u < 0.55 ? 1.0 - (0.55 - u) / 1.1 : 1.0 - (u - 0.55) / 0.35));
  }
  return t;
}
void paint() {
  float px = uView.w * 2.0 / uGrid;
  vec2 p = (floor(P / px) + 0.5) * px,
    c = a.yz;
  float r = a.w,
    s = b.w;
  int k = int(a.x + 0.5);
  vec3 hot = vec3(1.0, 0.93, 0.72) * 2.6,
    rim = uFire * 1.9 + vec3(0.12, 0.02, 0.0);
  vec3 col = vec3(0);
  float al = 0.0;
  float T = floor(uT * 20.0) / 20.0;
  dz = bayer(floor(P / px)) - 0.5;
  warm = mix(uFire, vec3(1.0, 0.5, 0.14), 0.5);
  fire = uFire;
  core = vec3(1.0, 0.86, 0.62);
  if (k == 7) {
    // his own fire is cold: it swells and tears into threads as it goes out
    fire = vec3(0.05, 0.5, 0.72);
    warm = vec3(0.16, 0.95, 1.15);
    core = vec3(0.8, 1.05, 1.1);
    vec2 d = rot(b.x) * (p - c) / r;
    float age = b.y;
    d.x *= 0.62;
    float n = fbm(vec2(d.x * 1.3 - T * 8.0 + s * 31.0, d.y * 2.1 + s * 17.0));
    d.y += (vn(vec2(d.x * 1.6 - T * 7.0, s * 23.0)) - 0.5) * 0.7 * age;
    float h =
      (1.0 - length(d)) * (1.5 - 0.75 * age) +
      (n - 0.5) * (0.55 + 1.1 * age) -
      sinew(vec2(d.x * 1.2 - T * 6.0, d.y * 2.0 + s * 9.0)) * 0.45 * age -
      0.28 * age;
    vec4 f = ramp(h);
    f.a *= 1.0 - 0.5 * age * age;
    o = vec4(f.rgb * f.a, f.a);
    if (f.a <= 0.0) discard;
    return;
  }
  if (k == 8) {
    // One flame of his blast: licks from the first moment, grows on its way, then tears loose from below and is gone.
    fire = vec3(0.04, 0.46, 0.68);
    warm = vec3(0.14, 0.92, 1.12);
    core = vec3(0.8, 1.05, 1.1);
    float g = cos(b.x),
      q = sin(b.x),
      age = b.y,
      tall = 0.42 + 0.58 * smoothstep(0.0, 0.7, age),
      gone = smoothstep(0.84, 1.0, age);
    vec2 d = mat2(g, q, -q, g) * (p - c) / r;
    float up = max(0.0, d.y),
      high = 1.0 + 2.1 * tall,
      y = up / high,
      side = s > 0.5 ? 1.0 : -1.0;
    // the whole flame sways, the tip most; finer licks eat into its sides
    d.x += (vn(vec2(d.y * 0.6 - T * 2.4, s * 23.0)) - 0.5) * 1.25 * up * tall / (1.0 + 0.3 * up);
    d.x += (vn(vec2(d.y * 1.9 - T * 4.4, s * 41.0 + 5.0)) - 0.5) * 0.6 * tall * smoothstep(-0.6, 0.8, d.y);
    float n = fbm(vec2(d.x * 1.7 + s * 31.0, d.y * 0.8 - T * 3.0 + s * 17.0)),
      w = d.y > 0.0 ? pow(max(0.0, 1.0 - y), 1.15) : sqrt(max(0.0, 1.0 - d.y * d.y)),
      h = (1.0 - abs(d.x) / max(w, 0.04)) * min(1.0, w * 1.6) - step(w, 0.0);
    // two smaller tongues beside the big one, each with a height of its own that comes and goes
    for (int i = 0; i < 2; i++) {
      float j = i == 0 ? side : -side,
        top = (i == 0 ? 1.7 : 1.05) * (0.75 + 0.5 * vn(vec2(T * 1.7 + j * 3.0, s * 7.0))) * tall,
        x = d.x - j * (0.62 + 0.16 * up);
      if (up < top && d.y > -0.45) h = max(h, (1.0 - abs(x) / (0.44 * max(0.05, 1.0 - up / max(top, 0.05)))) * 0.7);
    }
    h = h * mix(1.5, 1.12, tall) + 0.1;
    h += (n - 0.5) * (0.25 + 0.95 * tall * smoothstep(-0.7, 1.2, d.y));
    h -= sinew(vec2(d.x * 1.25 + s * 9.0, d.y * 0.55 - T * 2.2)) * 0.6 * tall * smoothstep(-0.7, 0.6, d.y);
    // white only in its seat, and further out only in every third, or it would be a string of lamps
    h = min(
      h,
      mix(
        1.3,
        (fract(s * 7.0) > 0.62 ? 1.24 : 1.1 - 0.3 * age) - 0.6 * smoothstep(0.0, 0.7, y),
        smoothstep(0.1, 0.4, age)
      )
    );
    h -= gone * (1.5 - 0.42 * d.y + 0.5 * n);
    vec4 f = ramp(h);
    // They overlap: no dark edge may part one from the next, and what stands behind the blast shows through it.
    f.a *= h < 0.32 ? 0.22 : h < 0.56 ? 0.55 : 0.78;
    f.rgb *= 0.88;
    o = vec4(f.rgb * f.a, f.a);
    if (f.a <= 0.0) discard;
    return;
  }
  if (k == 1) {
    // a spat bolt: a torn comet, hottest at the lip, its tail splitting as it burns out
    vec2 d = rot(b.x) * (p - c) / r;
    float back = max(0.0, -d.x),
      n = fbm(vec2(d.x * 0.75 + T * 9.0, d.y * 1.5 + s * 31.0)),
      w = vn(vec2(d.x * 0.9 + T * 7.0, s * 17.0)) - 0.5;
    d.y += w * back * 0.42;
    float body = 1.12 - length(vec2(d.x > 0.0 ? d.x * 1.05 : d.x * 0.27, d.y * (1.0 + back * 0.1)));
    body -= 0.5 * exp(-pow(d.y / 0.22, 2.0)) * smoothstep(1.6, 3.2, back);
    float h =
      body * 1.2 + (n - 0.52) * (0.35 + back * 0.62) - sinew(vec2(d.x * 0.8 + T * 8.0, d.y * 2.3 + s * 9.0)) * 0.4;
    h = max(h, (1.0 - length(d - vec2(0.12, 0.0))) * 1.5);
    vec4 f = ramp(h);
    o = vec4(f.rgb * f.a, f.a);
    if (f.a <= 0.0) discard;
    return;
  }
  if (k == 0) {
    // a burning skull thrown out of the dark
    float near = 1.0 - b.x;
    vec2 v = (p - c) / r;
    float up = max(0.0, v.y),
      n = fbm(vec2(v.x * 1.5 + s * 23.0, v.y * 0.8 - T * 3.4)),
      w = vn(vec2(v.y * 1.1 - T * 4.0, s * 11.0)) - 0.5;
    vec2 q = v;
    q.x += w * up * 0.9;
    float h =
      1.22 - length(vec2(q.x * (1.0 + up * 0.12), q.y > 0.0 ? q.y * 0.46 : q.y)) + (n - 0.5) * (0.55 + up * 0.75);
    h -= sinew(vec2(q.x * 1.7 + s * 9.0, v.y * 1.1 - T * 3.6)) * 0.5;
    vec4 f = ramp(h);
    if (r < 5.5) {
      // small ones stay apart from each other: little skulls, lit from inside, no long flames
      float l = min(length((v - vec2(0.0, 0.15)) / vec2(0.86, 0.82)), length((v + vec2(0.0, 0.5)) / vec2(0.55, 0.5)));
      f = ramp(min((1.12 - l) * 2.0 + (n - 0.5) * 0.35, 1.1));
      vec2 e = vec2(abs(v.x) - 0.34, v.y - 0.08);
      if (length(e / vec2(0.24, 0.26)) < 1.0 || abs(v.x) < 0.3 && abs(v.y + 0.55) < 0.13) f = vec4(uFire * 0.05, 1.0);
    } else if (r < 7.0)
      f = ramp(h * 1.2 + 0.12); // a coal: too small for a face, so it is all heat
    else {
      vec2 u = rot(0.3 * sin(T * 2.6 + s * 20.0)) * v * 1.06;
      float bite = 0.5 + 0.5 * sin(T * 7.0 + s * 9.0),
        skull = min(
          blob(u - vec2(0.0, 0.26), vec2(0.7, 0.66)),
          min(
            blob(vec2(abs(u.x) - 0.36, u.y + 0.12), vec2(0.3, 0.22)),
            max(abs(u.x) / (0.42 + 0.18 * (u.y + 0.6)), abs(u.y + 0.52 + 0.1 * bite) / (0.42 + 0.1 * bite))
          )
        );
      if (skull < 1.0) {
        float hole = holes(u, bite),
          crack = abs(vn(u * 3.3 + s * 40.0) - 0.5),
          edge = smoothstep(0.62, 1.0, skull);
        vec3 bone =
          mix(uFire * 0.75, warm * 1.35, edge * (0.4 + 0.6 * smoothstep(-0.7, 0.6, u.y))) *
          (0.75 + 0.5 * vn(u * 2.6 + s * 40.0));
        bone = mix(bone, uFire * 0.12, step(crack, 0.045) * (1.0 - edge));
        bone = mix(bone, mix(warm, core, 0.4) * 2.2, step(0.9, skull));
        // Lit from inside like the small ones, with black holes in it: red on red vanishes, and dark on red too.
        if (hole < 1.0) bone = u.y > -0.12 && hole < 0.24 ? mix(warm, core, 0.5) * 2.4 : vec3(0.006, 0.001, 0.003);
        f = vec4(bone, 1.0);
      }
    }
    f.rgb *= 0.5 + 0.5 * near;
    f.a *= 0.55 + 0.45 * smoothstep(0.0, 0.35, near);
    o = vec4(f.rgb * f.a, f.a);
    if (f.a <= 0.0) discard;
    return;
  }
  if (k == 4) {
    // fire standing on the floor. In the tall ones something screams on its way up
    vec2 q = p - c;
    float H = b.x,
      y = max(0.0, q.y / max(H, 1.0)),
      floorX = q.x,
      low;
    // It never starts on a line: out of a crack it comes up from inside the stone, elsewhere it lies on the floor like burning oil.
    if (b.y > 0.5) low = q.y + burst(q.x, r * 1.35, s) - 0.6;
    else
      low =
        q.y +
        r * 0.3 * sqrt(max(0.0, 1.0 - pow(q.x / (r * 1.25), 2.0))) -
        1.6 * (vn(vec2(q.x * 0.55 + s * 40.0, T * 3.0)) - 0.35) * step(q.y, 2.0);
    if (low < 0.0) discard;
    float tall = smoothstep(26.0, 44.0, H);
    q.x +=
      (vn(vec2(q.y * 0.075 - T * 4.2, s * 13.0)) - 0.5) * r * 1.5 * min(y, 1.0) +
      (vn(vec2(q.y * 0.2 - T * 7.0, s * 29.0 + 4.0)) - 0.5) * r * 0.5 * min(1.0, y * 2.0);
    // three tongues that climb at their own pace, torn by stretched noise and laced with dark sinew
    float n = fbm(vec2(q.x * 0.2 + s * 37.0, q.y * 0.05 - T * 3.3)),
      fine = vn(vec2(q.x * 0.5 + s * 11.0, q.y * 0.11 - T * 6.5)),
      h = -1.0;
    for (int i = 0; i < 3; i++) {
      float j = float(i) - 1.0,
        top = i == 1 ? 1.12 : 0.62 + 0.3 * vn(vec2(T * 2.7 + j * 5.0, s * 7.0)),
        X = q.x - j * r * (0.5 + 0.25 * y) - sin(q.y * 0.09 - T * 6.0 + j * 2.2 + s * 8.0) * r * 0.3 * y,
        W = r * (i == 1 ? 0.92 : 0.52) * (1.0 - 0.75 * smoothstep(0.1, 1.0, y / top));
      h = max(h, (1.0 - abs(X) / max(W, 0.6)) * 0.95 - 1.3 * pow(max(0.0, y / top - 0.45), 2.0));
    }
    h += (n - 0.5) * (1.0 + 1.2 * min(y, 1.0)) + (fine - 0.5) * 0.42 * min(1.0, y * 3.0);
    h -= sinew(vec2(q.x * 0.17 + s * 7.0, q.y * 0.08 - T * 3.8)) * (0.25 + 0.5 * min(y, 1.0));
    h = min(h, 0.62 + 0.85 * (1.0 - y) - 0.5 * abs(q.x) / r);
    // squeezed in the crack, bursting wide over the lip, with small flames creeping out sideways
    if (b.y > 0.5) h -= smoothstep(3.0, -7.0, q.y) * smoothstep(0.15, 0.8, abs(floorX) / r) * 0.9;
    float creep =
        vn(vec2(floorX * 0.42 + s * 21.0, T * 2.6)) * vn(vec2(floorX * 0.9 - T * 2.0 * sign(floorX), s * 5.0)),
      lick = 1.05 - abs(floorX) / (r * 1.75) - max(0.0, q.y + 1.0) / (r * (0.12 + 1.1 * creep));
    h = max(h, min(lick * 1.1, 0.95) * smoothstep(4.0, 16.0, H));
    h -= 0.5 * smoothstep(1.4, 0.0, low);
    float ph = fract(uT * 1.15 + s * 3.0),
      show = tall * smoothstep(0.0, 0.18, ph) * smoothstep(1.0, 0.6, ph);
    vec2 v = (q - vec2(0.0, H * (0.34 + 0.42 * ph))) / (r * 1.05);
    v.y *= 0.82;
    float hole = holes(v, 0.9);
    h += show * 0.3 * smoothstep(1.25, 0.5, blob(v - vec2(0.0, -0.1), vec2(0.75, 1.05)));
    h -= show * 1.0 * smoothstep(1.35, 0.75, hole);
    if (uFace[0].w > 0.0) {
      vec3 w = visage(p, T);
      if (w.z > 0.0) {
        // its skin is the same fire, held together a little
        h =
          max(h, mix(h, 0.42 + 1.0 * fbm(vec2(p.x * 0.2, p.y * 0.05 - T * 3.0)) - 0.12 * w.z, 0.85 * w.z)) + 0.34 * w.y;
        // and what is hollow is soot: dark, but never a hole one could stand in
        h = mix(h, 0.1, min(1.0, w.x));
      }
    }
    vec4 f = ramp(h);
    float sm = fbm(vec2(q.x * 0.09 + s * 19.0, q.y * 0.045 - T * 1.7)),
      sk = (sm - 0.45) * 2.2 - abs(q.x) / (r * 1.7) - pow(max(0.0, y - 0.95) * 1.9, 2.0) + 0.12;
    if (y > 0.45 && sk > 0.0)
      f = over(f, vec4(vec3(0.006, 0.005, 0.008), 0.55 * smoothstep(0.0, 0.18, sk + dz * 0.12))),
        f.rgb /= max(f.a, 0.001);
    for (int i = 0; i < 7; i++) {
      float j = float(i),
        l = h11(j * 7.3 + s * 91.0),
        t = fract(uT * (0.8 + l * 0.8) + l * 9.0);
      vec2 e = vec2(
        (h11(j * 3.1 + s * 17.0) - 0.5) * r * 1.7 + sin(uT * 6.0 + j * 2.0) * r * 0.35 * t,
        H * (0.15 + 1.2 * t)
      );
      vec2 g = abs(p - c - e);
      if (max(g.x, g.y) < px * (t < 0.5 ? 0.95 : 0.6) && t < 0.93) f = vec4(mix(warm * 2.4, uFire * 1.3, t), 1.0);
    }
    o = vec4(f.rgb * f.a, f.a);
    if (f.a <= 0.0) discard;
    return;
  }
  if (k == 6) {
    // the burst stone itself. b.y 0 is the hole and its cracks, behind the fire; 1 is the broken lip, in front
    vec2 q = p - c;
    float R = r * 1.35,
      heat = b.x,
      d = burst(q.x, R, s);
    if (b.y < 0.5) {
      if (q.y > 0.0) discard;
      float in0 = q.y + d;
      vec4 f = vec4(0);
      if (in0 > 0.0) {
        float n = fbm(vec2(q.x * 0.3 + s * 30.0, q.y * 0.22 - T * 1.6));
        f = vec4(uFire * 0.012, 1.0);
        if (in0 > 1.1) {
          vec4 g = ramp(heat * (1.5 - abs(q.x) / R * 1.1 + in0 * -0.03) + (n - 0.55) * 0.9 - 0.22);
          if (g.a > 0.0) f = vec4(g.rgb, 1.0);
        }
      } else {
        float far = length(q / vec2(r * 2.7, 19.0)),
          a0 = atan(q.x, -q.y),
          v = abs(fract(a0 * 1.9 + s * 9.0 + (vn(q * 0.33 + s * 60.0) - 0.5) * 1.1) - 0.5) * length(q) * 0.55;
        if (far < 1.0) {
          float w = 1.25 * (1.0 - far) + 0.12;
          if (v < w * 0.5)
            f = vec4(
              far < 0.35 + 0.5 * heat
                ? mix(uFire * 1.5, warm * 1.9, step(far, 0.5 * heat)) *
                  (0.12 + heat * (0.75 + 0.25 * sin(T * 9.0 + far * 9.0)))
                : vec3(0.004),
              1.0
            );
          else if (v < w + 0.7) f = vec4(0, 0, 0, 0.8 * (1.0 - far));
          f = over(f, vec4(0, 0, 0, 0.6 * smoothstep(1.0, 0.35, far)));
          f.rgb /= max(f.a, 0.001);
        }
      }
      o = vec4(f.rgb * f.a, f.a);
      if (f.a <= 0.0) discard;
      return;
    }
    float top = slabs(q.x, R, s),
      foot = -1.6 - 1.5 * vn(vec2(q.x * 0.7, s * 8.0));
    if (q.y > top || q.y < foot || top <= 0.0) discard;
    float edge = slabs(q.x - sign(q.x) * px * 1.1, R, s),
      lit = step(edge, q.y) + step(top - px * 1.1, q.y);
    float g = vn(p * 0.9 + s * 9.0);
    vec3 k = vec3(0.017, 0.015, 0.023) * (0.45 + floor(g * 4.0) * 0.35);
    k +=
      uFire * heat * (1.1 * min(lit, 1.0) + 0.2 * step(0.55, g) * smoothstep(R * 1.2, 0.0, abs(q.x))) +
      vec3(0.05, 0.055, 0.075) * step(top - px * 1.1, q.y);
    o = vec4(k, 1.0);
    return;
  }
  if (k == 5) {
    vec2 d = abs(p - c) / r * (1.0 + 0.05 * sin(uT * 7.0));
    float m = max(d.x, d.y),
      w = px * 1.6 / r;
    if (abs(m - 1.0) < w && min(d.x, d.y) > 0.62) {
      al = 1.0;
      col = vec3(1.5, 0.95, 0.22);
    } else if (abs(m - 1.0) < w * 1.9 && min(d.x, d.y) > 0.62 - w) al = 0.8;
  } else if (k == 2) {
    if (b.y > 0.5) {
      rim = vec3(0.1, 0.95, 1.15);
      hot = vec3(0.6, 1.4, 1.5);
    }
    vec2 d = (p - c) / vec2(r, max(r * 0.3, 3.2));
    float l = length(d),
      w = max(px * 1.3 / max(r * 0.3, 3.2), 0.13),
      kk = clamp(b.x, 0.0, 1.0),
      blink = step(0.0, sin(uT * mix(9.0, 34.0, kk)));
    float ring = step(abs(l - 1.0), w),
      inner = step(abs(l - max(1.0 - kk, 0.04)), w * 0.8),
      fill = step(l, 1.0) * (0.12 + 0.3 * kk);
    al = clamp(max(ring, inner) * 0.95 + fill, 0.0, 1.0);
    col = rim * (ring + inner) * (0.8 + 0.9 * kk) + hot * inner * kk * 0.4 + rim * fill * blink * 0.5;
    if (l > 1.0 + w && l < 1.0 + w * 2.2) al = 0.7;
  } else if (k == 3) {
    vec2 d = b.xy - c;
    float L = length(d);
    d /= max(L, 0.01);
    vec2 q = p - c;
    float x = dot(q, d),
      y = abs(dot(q, vec2(-d.y, d.x)));
    if (x < 0.0 || x > L) discard;
    float h = b.z,
      wob = 0.75 + 0.35 * vn(vec2(x * 0.12 - uT * 26.0, s * 9.0)),
      R = r * wob;
    if (h < 0.99) {
      al = step(y, px * 0.8) * step(0.45, fract(x * 0.07 - uT * 2.5)) * (0.35 + 0.6 * h);
      col = rim * al;
    } else {
      float n = fbm(vec2(x * 0.05 - T * 9.0, q.x * 0.1 + q.y * 0.1 + s * 7.0));
      vec4 f = ramp((1.0 - y / (r * 1.25)) * 1.25 + (n - 0.5) * 1.5);
      o = vec4(f.rgb * f.a, f.a);
      if (f.a <= 0.0) discard;
      return;
    }
  }
  if (al <= 0.01) discard;
  o = vec4(col * al, al);
}
// Fire burns around him, not over him: he has to see where he stands in the middle of it.
void main() {
  paint();
  vec2 q = gl_FragCoord.xy / uRes;
  if (texture(uH0, q).a > 0.5) o *= 0.2;
}
