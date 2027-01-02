#include "../common/noise.glsl"
#include "../common/blood.glsl"
#include "../common/tender.glsl"
// What the giant bleeds and vomits. Thick, slow, with a skin on it: it hangs together, stretches, and tears into drops. Drawn at 20 pictures a second on the pixel grid.
in vec2 P;
flat in vec4 a, b;
out vec4 o;
uniform vec4 uView;
uniform vec2 uRes;
uniform float uT, uGrid;
uniform sampler2D uH0;
float join(float x, float y, float k) {
  float h = clamp(0.5 + 0.5 * (x - y) / k, 0.0, 1.0);
  return mix(y, x, h) + k * h * (1.0 - h);
}
float lump(vec2 q, vec2 at, float r) {
  return 1.0 - length(q - at) / r;
}
// The shape of one of them at a place: how deep inside it, below 0 outside. It must not discard: on Windows a function that does cannot return a value.
float shape(vec2 p, float px, float T) {
  vec2 c = a.yz,
    q = p - c;
  float r = a.w,
    h = -1.0,
    s = b.w,
    thin = max(1.0, px * 5.0 / r);
  int k = int(a.x + 0.5);
  if (k == 0) {
    // a drop in flight: a torn clod with a short blunt back, and crumbs that have come off it. Never a round head on a thread
    vec2 d = rot(b.x) * q / r;
    float back = max(0.0, -d.x),
      L = 1.15 + 0.75 * b.y;
    if (b.z < 0.5) {
      vec2 e = d;
      e += (vec2(vn(d * 1.7 + s * 31.0), vn(d * 1.7 + s * 57.0 + 9.0)) - 0.5) * 0.75;
      h = 1.0 - length(vec2(e.x > 0.0 ? e.x : e.x / L, e.y * (1.0 + 0.35 * back)));
      for (int i = 0; i < 3; i++) {
        float j = float(i),
          t = fract(T * 2.2 + j * 0.37 + s * 7.0);
        h = max(
          h,
          lump(d, vec2(-1.0 - 1.5 * t * b.y - 0.3 * j, (h11(j + s * 50.0) - 0.5) * 1.5), 0.3 * (1.0 - t) + 0.08)
        );
      }
      h *= 0.62 * min(thin, 1.6);
    } else {
      // one of the dead: a skull, upright, its jaw torn open, and the shroud it is dragged out of, as wide as itself and in rags
      vec2 e = q / r;
      float gape = 0.5 + 0.12 * sin(T * 20.0 + s * 9.0),
        m = abs(e.x);
      float skull = 1.0 - length((e - vec2(0.0, 0.22)) / vec2(0.98, 0.92)),
        jaw = 1.0 - length(vec2(m / (0.62 + 0.2 * (e.y + 0.6)), (e.y + 0.62 + gape * 0.3) / 0.56));
      h = max(skull, min(jaw, 0.4) * 1.1);
      bool face = h > 0.0;
      if (!face) {
        float rag = vn(vec2(d.y * 3.2 + s * 40.0, back * 0.8 + T * 5.0)),
          len = (1.0 + 1.5 * b.y) * (0.35 + rag);
        h = min((1.05 - abs(d.y) - 0.12 * back) * 0.8, (len - back) * 0.5);
        if (d.x > 0.2) h = -1.0;
        h = h < 0.0 ? -1.0 : min(h + 0.1, 0.4);
      } else {
        float hole = min(
          length(vec2(m - 0.4, e.y - 0.2) / vec2(0.27, 0.25)),
          min(
            length((e - vec2(0.0, -0.14)) / vec2(0.11, 0.16)),
            length((e - vec2(0.0, -0.62)) / vec2(0.33, 0.2 + 0.1 * gape))
          )
        );
        h = hole < 1.0 ? 0.44 : h < 0.07 ? 0.02 : 0.2 - 0.1 * smoothstep(1.0, 1.5, hole);
      }
    }
  } else if (k == 1) {
    // a clot: lumps under one skin. As it ripens it swells, its skin splits, and the light behind it shows
    float swell = b.x,
      sit = b.y > 1.5 ? 0.0 : b.y;
    vec2 d = q / r;
    d.y += sit * 0.28;
    d /= 1.0 + 0.34 * swell + 0.05 * swell * sin(T * 26.0 + s * 9.0);
    d.y *= 1.0 + 0.35 * sit * (1.0 - swell);
    for (int i = 0; i < 6; i++) {
      float j = float(i),
        w = j * 2.4 + s * 6.28;
      vec2 e = vec2(cos(w), sin(w)) * (0.36 + 0.12 * sin(T * (1.6 + 3.0 * swell) + j * 1.9 + s * 30.0));
      h = join(h, lump(d, e, 0.5 + 0.13 * h11(j + s * 40.0)), 0.22);
    }
    h = join(h, lump(d, vec2(0), 0.78), 0.25);
    h = min(h * 1.25, h * 0.9 + 0.12);
    if (sit > 0.5 && q.y < -r * 0.72 - 1.5 * vn(vec2(q.x * 0.6, s * 9.0))) return -1.0;
    vec2 z = d * 2.1 + s * 50.0;
    z += 1.2 * vec2(vn(z * 1.4), vn(z.yx * 1.4 + 5.0));
    float split = abs(vn(z) - 0.5) + 0.02;
    float w = 0.015 + 0.1 * swell;
    if (h > 0.4 && split < w * 0.7) h = split < w * 0.3 && swell > 0.7 ? 0.1 : 0.36 - 0.1 * swell;
  } else if (k == 2) {
    // what pours out of its mouth: a rope of slime with lumps going down it, and threads beside it
    vec2 d = b.xy - c;
    float L = max(length(d), 0.01);
    d /= L;
    float x = dot(q, d),
      y = dot(q, vec2(-d.y, d.x)),
      u = max(0.0, x / L);
    if (x < -r * 0.5 || x > L + r * 0.4) return -1.0;
    y += (vn(vec2(x * 0.03 - T * 3.0, s * 9.0)) - 0.5) * r * 1.1 * min(1.0, u * 4.0);
    float lumps = vn(vec2(x * 0.055 - T * 7.0, s * 13.0)),
      R = r * (0.25 + 0.45 * smoothstep(0.0, 0.3, u) + 0.75 * lumps * max(b.z, 0.0) * min(1.0, u * 5.0) + 0.4 * u * u);
    h = (1.0 - abs(y) / R) * 1.15;
    for (int i = 0; i < 3; i++) {
      float j = float(i) - 1.0,
        Y = y - r * (1.15 * j + 0.35 * sin(x * 0.03 - T * 5.0 + j * 3.0 + s * 9.0)),
        R2 = r * 0.2 * (0.3 + vn(vec2(x * 0.09 - T * 9.0, j * 7.0 + s * 5.0))) * max(b.z, 0.0);
      h = max(h, (1.0 - abs(Y) / max(R2, 0.2)) * 0.6);
    }
    h = min(h, (x + r * 0.5) / r + 0.05);
  } else if (k == 3) {
    // a wave of it running along the ground: steep in front, its lip hanging over
    float H = b.x,
      u = q.x * b.y / r,
      y = q.y / H;
    y += (vn(vec2(q.x * 0.12 - T * 4.0 * b.y, s * 7.0)) - 0.5) * 0.16;
    float top = u > 0.0 ? 1.0 - pow(max(0.0, u) / 0.95, 2.2) : exp(u * 1.15) * (0.86 + 0.14 * cos(u * 5.0 + T * 7.0));
    h = (top - y) * 0.75;
    h = max(h, lump(vec2(u, y), vec2(0.55, 0.86 + 0.05 * sin(T * 11.0)), 0.42) * 0.9);
    h -= 0.8 * smoothstep(0.46, 0.2, length(vec2((u - 0.78) * 1.1, (y - 0.42) * 1.15)));
    if (q.y < -2.0 - 3.0 * vn(vec2(q.x * 0.4, s * 8.0))) return -1.0;
  } else if (k == 4) {
    // a tile of it. Tiles fit together: everything goes by the place along the road, b.y, in halves of a tile. It hangs over the front edge in threads
    s = 0.37;
    float at = q.x / r;
    if (abs(at) > 1.02) return -1.0;
    float w = b.y + at,
      H = mix(b.x, b.w, at * 0.5 + 0.5);
    float top =
        H * 0.9 + min(H, 26.0) * (0.14 * sin(w * 1.1 - T * 5.0) + 0.42 * (vn(vec2(w * 1.25 - T * 2.2, 3.0)) - 0.5)),
      thread = pow(vn(vec2(w * 3.1, 8.0)), 2.0) * (17.0 + 5.0 * sin(T * 2.0 + w * 4.0)) + 2.5;
    h = min((top - q.y) / 9.0, (q.y + thread) / 5.0);
    if (H < 0.3) h = -1.0;
    h += 0.12 * (vn(vec2(w * 5.0 - T * 3.0, q.y * 0.2)) - 0.5);
    if (h > 0.4 && abs(fract((q.y + 4.0 * vn(vec2(w * 1.6 - T, 5.0))) * 0.075 - T * 0.5) - 0.5) < 0.035) h = 0.3;
  } else {
    // it shoots up out of the deep: a column that thins, with a heavy torn head
    float H = b.x,
      y = q.y / max(H, 1.0),
      X =
        q.x +
        (vn(vec2(q.y * 0.05 - T * 6.0, s * 9.0)) - 0.5) * r * 0.8 * min(y * 2.0, 1.0) +
        (vn(vec2(q.y * 0.22 - T * 9.0, s * 5.0 + sign(q.x) * 3.0)) - 0.5) * r * 0.55 * min(y * 3.0, 1.0);
    h = (1.0 - abs(X) / (r * (0.95 - 0.5 * min(y, 1.0) + 0.5 * exp(-max(q.y, 0.0) / 9.0)))) * 0.95;
    h = min(h, (1.0 - y) * H / r);
    for (int i = 0; i < 5; i++) {
      float j = float(i),
        t = fract(T * (1.1 + 0.3 * h11(j)) + h11(j * 3.0 + s * 9.0));
      vec2 e = vec2((h11(j * 5.0 + s * 3.0) - 0.5) * r * 3.4 * t, H * (0.84 + 0.32 * t - 0.5 * t * t));
      h = join(h, lump(q, e, r * (0.55 - 0.3 * t)), 0.15);
    }
    if (q.y < -3.0 - 3.0 * vn(vec2(q.x * 0.5, s * 8.0))) return -1.0;
    h *= b.y > 0.0 ? 1.0 : 0.0;
  }
  return h;
}
// It burns: over whatever it is, tongues of flame stand up out of its own outline, so fire never lies loose or ends in a straight line. In flight they stream off behind.
void paint() {
  float px = uView.w * 2.0 / uGrid,
    T = floor(uT * 20.0) / 20.0;
  vec2 g = floor(P / px),
    p = (g + 0.5) * px;
  int k = int(a.x + 0.5);
  if (k == 6) {
    // scratches in skin that is hot underneath: thin broken lines, dull red, each cooling in its own time. Never a flame
    float w = b.y * a.w + p.x - a.y,
      y = p.y - a.z,
      l = 0.0,
      cut = 0.0;
    for (int i = 0; i < 4; i++) {
      float j = float(i),
        at =
          -1.5 - 3.6 * j + 5.0 * (vn(vec2(w * 0.03, j * 9.0)) - 0.5) + 2.0 * (vn(vec2(w * 0.11, j * 5.0 + 2.0)) - 0.5),
        d = abs(y - at) / px;
      if (d > 1.6 || vn(vec2(w * 0.07, j * 17.0 + 3.0)) < 0.34) continue;
      cut = max(cut, min(1.0, b.x * 3.0));
      if (d < 0.6)
        l = max(l, smoothstep(0.1 + 0.45 * h11(j + 2.0), 0.9, b.x + 0.25 * (vn(vec2(w * 0.2, j * 5.0)) - 0.5)));
    }
    if (cut <= 0.0) discard;
    vec3 c = l > 0.02 ? mix(vec3(0.2, 0.014, 0.004), vec3(0.95, 0.22, 0.03), l * l) : vec3(0.012, 0.004, 0.004);
    o = vec4(c * cut, cut * 0.85);
    return;
  }
  float h = shape(p, px, T);
  vec4 f = blood(h, g, b.w, T);
  bool calm = k == 1 && b.y > 1.5; // a lump that is not danger: 2 can be shot apart, the same raw flesh as wherever a boss can be hurt (common/tender.glsl); 3 is only flesh, dark. Neither burns
  if (calm && f.a > 0.0) {
    float l = dot(f.rgb, vec3(0.4));
    f.rgb =
      b.y < 2.5
        ? flesh(cord(vec3((p - a.yz) * 0.17 + b.w * 9.0, 0.0), T), 0.35) * (0.2 + 0.75 * l)
        : l * vec3(0.45, 0.09, 0.1) + vec3(0.04, 0.004, 0.01);
  }
  float heat = k == 2 ? 1.0 + min(b.z, 0.0) : 1.0; // a thread that cools loses its flames first, then its light
  f.rgb *= mix(vec3(0.3, 0.16, 0.14), vec3(1), heat);
  if (f.a <= 0.0) {
    if (heat < 0.3) discard;
    if (calm) {
      // What can be shot has a dark line round it, like every target.
      if (
        b.y > 2.5 ||
        max(
          max(shape(p + vec2(px, 0), px, T), shape(p - vec2(px, 0), px, T)),
          max(shape(p + vec2(0, px), px, T), shape(p - vec2(0, px), px, T))
        ) <=
          0.0
      )
        discard;
      o = vec4(0.004, 0.002, 0.004, 0.95);
      return;
    }
    vec2 up = k == 0 ? -vec2(cos(b.x), sin(b.x)) * b.y + vec2(0, 0.55) : vec2(0, 1);
    float len = k == 0 ? a.w * 2.2 : k == 2 ? a.w * 1.1 : k == 4 ? 17.0 : k == 3 ? 15.0 : a.w * 0.9 + 6.0;
    len = clamp(len, 5.0, 24.0) * heat;
    vec2 n = (p - a.yz + vec2(k == 4 ? b.y * a.w : 0.0, 0)) / len; // along the road for tiles, so that they fit together
    float t = T * 2.4,
      tongue = vn(vec2(n.x * 3.6 + b.w * 31.0 * float(k != 4), n.y * 1.1 - t)),
      tip = vn(vec2(n.x * 5.0 + 9.0, n.y * 2.2 - t * 1.7));
    float lift = 1.15 * pow(clamp(tongue * 0.8 + tip * 0.45 - 0.18, 0.0, 1.0), 1.6),
      sway = (vn(vec2(n.y * 1.7 - t, b.w * 9.0 + n.x * 0.6)) - 0.5) * (k == 4 ? 0.0 : 0.5);
    if (k == 3) lift *= smoothstep(-2.3, -0.9, (p.x - a.y) * b.y / a.w); // it dies out along the back of the wave
    // How far the flame reaches over the outline here: look down it by as much as it stands up, and half as much for what is thin.
    vec2 d = (up * lift + vec2(sway * lift, 0)) * len;
    float h1 = max(shape(p - d, px, T), shape(p - d * 0.5, px, T) * 0.6);
    if (h1 <= 0.0) discard;
    float q = h1 * (k == 4 ? 9.0 : k == 3 ? b.x / 0.75 : a.w) / len + (bayer(g) - 0.5) * 0.16;
    vec3 c = q > 0.5 ? vec3(1.35, 0.62, 0.1) : q > 0.24 ? vec3(0.95, 0.2, 0.02) : vec3(0.55, 0.06, 0.008);
    float al = q > 0.5 ? 0.9 : q > 0.24 ? 0.75 : 0.55;
    o = vec4(c * al, al * 0.8);
    return;
  }
  o = vec4(f.rgb * f.a, f.a);
}
// It parts round him, so that he sees where he stands.
void main() {
  paint();
  if (texture(uH0, gl_FragCoord.xy / uRes).a > 0.5) o *= 0.2;
}
