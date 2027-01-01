#include "../common/noise.glsl"
// Today's picture, touched up: the place is left exactly as it is, and he, the creatures and the things that matter get clean surfaces, a dark line round them and light along their upper edges.
// Drawn once for each of his pixels, not for each of the screen's, since it looks around a lot; neaten.glsl lays it over the picture. Alpha 1: rgb is the clean colour. Alpha 0: the place stays, times r plus g.
// uC is the finished lit picture; its alpha says where the nearest thing is not covered by growth in front.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW2, uS0, uS2, uH0, uH2;
uniform vec2 uRes, uGrid;
uniform float uK, uGround;
uniform vec4 uView;
uniform int uScene, uSofts;
uniform vec4 uSoft[24];
uniform float uRest, uLine, uT;
bool big(vec4 w) {
  return w.a > 1.004 && w.a < 2.5;
}
ivec2 at(vec2 c) {
  return ivec2((c + 0.5) / uGrid * uRes);
}
// 0 the place, 2 a creature or a thing, 3 he.
int who(vec2 c) {
  ivec2 I = at(c);
  if (any(lessThan(I, ivec2(0))) || any(greaterThanEqual(I, ivec2(uRes)))) return -1;
  if (texelFetch(uC, I, 0).a < 0.5 && uScene == 0) return 0;
  if (texelFetch(uH0, I, 0).a > 0.5) return 3;
  vec4 w = texelFetch(uW0, I, 0);
  if (w.a > 2.5 || uScene == 1 && big(w)) return 2;
  if (texelFetch(uS0, I, 0).a > 0.5 && !(w.z > 10.0 && w.a > 0.5)) return 2;
  return 0;
}
// How far his shots count here, 1 or 0 with a short way between. The line and the contrast follow it, so that the picture never promises a hit that isn't one.
float soft(vec2 c) {
  if (uSofts < 0) return 1.0;
  vec2 p = uView.xy + ((c + 0.5) / uGrid * 2.0 - 1.0) * uView.zw;
  float s = 0.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uSofts) break;
    s = max(
      s,
      mod(uSoft[i].w, 2.0) *
        (1.0 -
          smoothstep(
            0.5,
            1.0,
            (length(p - uSoft[i].xy) - uSoft[i].z) / mix(15.0, 3.0, smoothstep(18.0, 50.0, uSoft[i].z))
          ))
    );
  }
  return mix(1.0, s, uRest);
}
// A target that was just hit: 1, and back to 0 in a moment.
float struck(vec2 c) {
  vec2 p = uView.xy + ((c + 0.5) / uGrid * 2.0 - 1.0) * uView.zw;
  float s = 0.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uSofts) break;
    s = max(s, floor(uSoft[i].w / 2.0) / 15.0 * step(length(p - uSoft[i].xy) - uSoft[i].z, 15.0));
  }
  return s;
}
// What he stands on keeps its line: nobody takes it for a target.
bool floorAt(vec2 c) {
  ivec2 I = at(c);
  int h = int(texelFetch(uS2, I, 0).z * 8.0 + 0.5);
  return uScene == 0 && texelFetch(uS0, I, 0).a > 0.5 && (h == 5 || h == 3);
}
bool inW(ivec2 I) {
  return texelFetch(uW0, I, 0).a > 1.004;
}
vec4 g0(int k, ivec2 I) {
  return k == 3
    ? texelFetch(uH0, I, 0)
    : inW(I)
      ? texelFetch(uW0, I, 0)
      : texelFetch(uS0, I, 0);
}
vec4 g2(int k, ivec2 I) {
  return k == 3
    ? texelFetch(uH2, I, 0)
    : inW(I)
      ? texelFetch(uW2, I, 0)
      : texelFetch(uS2, I, 0);
}
float heavy(vec2 q, float low, float wob) {
  return (uLine > 2.5
    ? 1.2 + 0.7 * low + 2.8 * pow(h21(floor(q / 2.0) + floor(uT * 8.0) * 7.3), 1.5)
    : uLine > 1.5
      ? 2.2
      : 1.2 + 2.3 * low + 0.6 * wob) +
  1.5 * struck(q);
}
// The line in ink. What can be shot: thick and black, heavy below and thin towards the light, and it jumps when hit. What is only there: one thin line in a dark shade of its own colour, lost where the light falls.
// uLine 1: that. 2: a pale edge round the black, and the thin line unbroken. 3: the black one is ragged and never lies still.
bool ink(vec2 c, out vec4 res) {
  float best = 99.0;
  vec2 b = vec2(0);
  int kind = 0;
  for (int y = -4; y <= 4; y++)
    for (int x = -4; x <= 4; x++) {
      vec2 v = vec2(x, y);
      float r = length(v);
      if (r > 4.3 || r >= best || r < 0.5) continue;
      int j = who(c + v);
      if (j > 1) {
        best = r;
        b = v;
        kind = j;
      }
    }
  if (best > 50.0) return false;
  vec2 q = c + b,
    dir = -b / best;
  if (kind == 3 || floorAt(q)) {
    if (best > 1.1) return false;
    res = vec4(0.05, 0, 0, 0);
    return true;
  }
  float told = soft(q),
    low = 0.5 + 0.5 * dot(dir, normalize(vec2(0.5, -0.85)));
  vec3 own = texelFetch(uC, at(q), 0).rgb;
  vec2 p = uView.xy + (q / uGrid * 2.0 - 1.0) * uView.zw;
  float wob = sin(p.x * 0.19 + p.y * 0.13) * sin(p.y * 0.23 - p.x * 0.07);
  float wide = heavy(q, low, wob);
  if (told > 0.5) {
    wide *= told;
    if (best <= wide + 0.15) {
      res = vec4(0.03, 0, 0, 0);
      return true;
    }
    if (uLine > 1.5 && uLine < 2.5 && best <= wide + 1.15) {
      res = vec4(vec3(0.34, 0.3, 0.25), 1);
      return true;
    }
    return false;
  }
  if (best > 1.1) return false;
  if (uLine < 1.5 && low < 0.42 + 0.2 * wob) return false;
  if (uLine > 2.5 && wob < -0.05) return false;
  own = own / (0.02 + lum(own));
  res = vec4(own * 0.022, 1);
  return true;
}
// The same line where the target lies over more of the same body: 1 black, 2 the pale edge.
int over(vec2 c, float z) {
  float best = 99.0;
  vec2 b = vec2(0);
  for (int y = -4; y <= 4; y++)
    for (int x = -4; x <= 4; x++) {
      vec2 v = vec2(x, y);
      float r = length(v);
      if (r > 4.3 || r >= best || r < 0.5 || who(c + v) != 2) continue;
      if (g0(2, at(c + v)).z - z > 4.0 + 2.5 * r) {
        best = r;
        b = v;
      }
    }
  if (best > 50.0) return 0;
  vec2 q = c + b;
  if (floorAt(q) || soft(q) < 0.5) return 0;
  vec2 p = uView.xy + (q / uGrid * 2.0 - 1.0) * uView.zw;
  float wide = heavy(
    q,
    0.5 + 0.5 * dot(-b / best, normalize(vec2(0.5, -0.85))),
    sin(p.x * 0.19 + p.y * 0.13) * sin(p.y * 0.23 - p.x * 0.07)
  );
  return best <= wide + 0.15
    ? 1
    : uLine > 1.5 && uLine < 2.5 && best <= wide + 1.15
      ? 2
      : 0;
}
void main() {
  vec2 c = floor(uv * uGrid);
  ivec2 I = at(c);
  int k = who(c);
  if (k <= 0) {
    vec4 r;
    if (uLine > 0.5 && uSofts >= 0 && ink(c, r)) {
      o = vec4(mix(vec3(1, 0, 0), r.rgb, r.a > 0.5 ? 1.0 : uK), r.a);
      if (r.a < 0.5) o.gb = vec2(0);
      return;
    }
    float line = 0.0,
      near = 0.0,
      m = 1.0,
      add = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 q = c + vec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0);
      int j = who(q);
      if (j > 1) line = max(line, j == 3 || floorAt(q) ? 1.0 : 0.01);
    }
    float told = line > 0.0 && line < 1.0 ? soft(c) : 1.0;
    if (line <= 0.0)
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.4,
          r = 2.0 + float(i) * 0.55;
        if (who(c + floor(vec2(cos(a), sin(a)) * r + 0.5)) > 1) near += 1.0 / 12.0;
      }
    // The edge he stands on catches the light.
    vec4 w = texelFetch(uW0, I, 0);
    if (
      k == 0 &&
      texelFetch(uC, I, 0).a < 0.5 &&
      w.a > 0.5 &&
      w.z > -10.0 &&
      texelFetch(uW0, at(c + vec2(0, 1)), 0).z < w.z - 8.0 &&
      line <= 0.0
    ) {
      m = 1.0 + 1.1 * uK;
      add = 0.006 * uK;
    }
    float q = 1.0 - uK * 0.42 * min(1.0, near * 2.0); // what is right behind them is a little quieter
    if (line > 0.0) q *= mix(1.0, 0.05, uK * mix(0.22, 1.0, told));
    o = vec4(m * q, add * q, 0, 0);
  } else {
    vec4 a = g0(k, I),
      e = g2(k, I);
    int h = int(e.z * 8.0 + 0.5);
    bool giant = k == 2 && inW(I) && texelFetch(uW0, I, 0).a < 2.5,
      large = giant || k == 2 && !inW(I) && (h == 0 || h == 5 || h == 6);
    vec3 L = vec3(0);
    vec2 n = vec2(0);
    float ao = 0.0,
      w = 0.0;
    for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
        vec2 q = c + vec2(x, y);
        if (who(q) != k) continue;
        ivec2 J = at(q);
        vec4 t = g0(k, J);
        if (abs(t.z - a.z) > 6.0) continue;
        float m = x == 0 && y == 0 ? 2.0 : 1.0;
        vec3 l = texelFetch(uC, J, 0).rgb;
        L += l / (1.0 + lum(l)) * m;
        n += t.xy * m;
        ao += g2(k, J).y * m;
        w += m;
      }
    L /= w;
    L /= max(0.05, 1.0 - lum(L));
    n /= w;
    ao /= w;
    vec3 N = normalize(vec3(n * 1.2, sqrt(max(0.04, 1.0 - dot(n, n)))));
    float d = dot(N, normalize(vec3(-0.42, 0.78, 0.46)));
    float top = 0.0,
      fold = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 q = c + vec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0);
      int j = who(q);
      if (j < 0) continue;
      if (i == 2 && j < k) top = 1.0;
      if (j == k && g0(k, at(q)).z - a.z > 4.0) fold = 1.0;
      if (j > k) fold = 1.0;
    }
    float told = k == 3 ? 1.0 : soft(c);
    // Light and shade follow the big shapes, in a few clean steps, in the colours it already has.
    vec3 own = texelFetch(uC, I, 0).rgb;
    bool slab = k == 2 && !inW(I) && h == 5,
      small = k == 2 && !large;
    L = mix(L, own, k == 3 ? 0.85 : small ? 0.6 : 0.35);
    float sh = (giant ? 0.5 : 0.42) + (giant ? 1.15 : 1.3) * smoothstep(-0.3, 0.95, d) * (0.4 + 0.6 * ao);
    vec3 s = L * sh * (k == 3 ? 1.02 : giant ? 1.6 : slab ? 1.9 : large ? 1.45 : 1.22);
    s = mix(vec3(lum(s)), s, 1.12);
    float l = pow(lum(s) + 1e-5, 1.0 / 2.2),
      st = k == 3 ? 12.0 : large ? 11.0 : 9.0,
      f = (floor(l * st) + 0.5) / st;
    s *= pow(mix(l, f, giant ? 0.0 : large ? 0.35 : k == 3 ? 0.3 : 0.5) / l, 2.2);
    // He brings his own light and shade, worked out for him alone; here he only gets the edges.
    if (k == 3) s = mix(own, L, 0.15);
    if (top > 0.5 && d > -0.1) s = k == 3 ? s * 1.35 + vec3(0.012) : s * 1.7 + L * 0.25 + vec3(0.01, 0.011, 0.013);
    if (fold > 0.5) s *= k == 3 ? 0.45 : mix(0.6, giant ? 0.45 : 0.22, told);
    // What burns keeps its own light.
    float hot = smoothstep(0.22, 0.4, e.x);
    s = mix(s, own * (h == 6 && k == 2 && !inW(I) ? 0.45 + 1.1 * smoothstep(-0.1, 0.9, d) : 1.12), hot);
    // What can't be shot steps back, unless it is about to strike.
    if (k == 2 && !floorAt(c))
      s *= mix(mix(giant ? 0.5 : 0.78, 1.0, smoothstep(1.35, 1.7, a.a) * step(a.a, 2.5)), 1.0, told);
    if (k == 2 && uLine > 0.5 && uSofts >= 0) {
      int l = over(c, a.z);
      if (l == 1) s *= 0.03;
      else if (l == 2) s = vec3(0.34, 0.3, 0.25);
    }
    o = vec4(s, 1);
  }
}
