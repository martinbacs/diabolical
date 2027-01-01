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
      L = 0.7 + 0.5 * b.y;
    if (b.z < 0.5) {
      vec2 e =
        d +
        (vec2(vn(d * 1.5 + s * 31.0 + T * 0.7), vn(d * 1.5 + s * 57.0 + 9.0 - T * 0.7)) - 0.5) *
          (r > px * 14.0
            ? 0.7
            : 0.45);
      // Lumps that are being pulled apart: a broad lopsided front, and behind it what has nearly let go.
      h = lump(e, vec2(0.12, 0.0), 0.86);
      for (int i = 0; i < 4; i++) {
        float j = float(i),
          w = h11(j + s * 50.0) - 0.5;
        h = join(h, lump(e, vec2(0.3 - 0.52 * j * L * 0.8, w * (1.35 - 0.18 * j)), 0.62 - 0.1 * j), 0.2);
      }
      for (int i = 0; i < 3; i++) {
        float j = float(i),
          t = fract(T * 1.7 + j * 0.37 + s * 7.0);
        h = max(
          h,
          min(
            lump(d, vec2(-1.3 - 1.7 * t * b.y - 0.3 * j, (h11(j + s * 70.0) - 0.5) * 1.5), 0.3 * (1.0 - t) + 0.05),
            0.17
          )
        );
      }
      h *= 0.8 * min(thin, 1.6);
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
    // what pours out of its mouth: it bursts forth level and falls in a bow, a torn sheet between thick cords with lumps going down them
    vec2 d = b.xy - c;
    float L = max(length(d), 0.01),
      fall = b.z > 0.9 && d.y < -8.0 ? 1.0 : 0.0,
      u;
    vec2 way;
    if (fall > 0.5) {
      // The further down, the steeper.
      u = clamp(q.y / d.y, 0.0, 1.0);
      float out_ = pow(u + 0.02, 0.6);
      way = normalize(vec2(d.x * 0.6 * out_ / (u + 0.02), d.y));
      vec2 at = vec2(d.x * out_, d.y * u);
      q = vec2(u * L + dot(q - at, way), dot(q - at, vec2(-way.y, way.x)));
    } else {
      d /= L;
      q = vec2(dot(q, d), dot(q, vec2(-d.y, d.x)));
      u = clamp(q.x / L, 0.0, 1.0);
    }
    float x = q.x,
      y = q.y;
    if (x < -r * 0.5 || x > L + r * 0.4) return -1.0;
    if (fall > 0.5) y /= sqrt(clamp(u * 7.0 + 0.05 * sin(T * 30.0), 0.02, 1.0)); // it narrows into the mouth it comes from
    y += (vn(vec2(x * 0.03 - T * 3.0, s * 9.0)) - 0.5) * r * 0.9 * min(1.0, u * 4.0);
    float lumps = vn(vec2(x * 0.055 - T * 7.0, s * 13.0)),
      R = r * (0.3 + 0.4 * smoothstep(0.0, 0.3, u) + 0.7 * lumps * max(b.z, 0.0) * min(1.0, u * 5.0) + 0.35 * u * u);
    h = (1.0 - abs(y) / R) * 1.15;
    for (int i = 0; i < 3; i++) {
      float j = float(i) - 1.0,
        Y = y - r * (0.95 * j + 0.3 * sin(x * 0.05 - T * 5.0 + j * 3.0 + s * 9.0)) * (0.5 + 0.7 * u),
        R2 = r * 0.5 * (0.2 + vn(vec2(x * 0.11 - T * 9.0, j * 7.0 + s * 5.0))) * max(b.z, 0.0);
      h = join(h, (1.0 - abs(Y) / max(R2, 0.2)) * 0.7, 0.12);
    }
    h -= max(b.z, 0.0) * 0.9 * smoothstep(0.62, 0.8, vn(vec2(x * 0.07 - T * 8.0, y * 0.35 + s * 4.0))) * u; // holes torn in it
    h = min(h, min((x + r * 0.5) / r + 0.05, (L + r * 0.4 - x) / r + 0.4 * vn(vec2(y * 0.5, T * 9.0))));
  } else if (k == 3) {
    // a wave of it running along the ground: a heap of lumps that rolls over itself, its front undercut, its lip breaking into clods
    float H = b.x,
      u = q.x * b.y / r,
      y = q.y / H,
      roll = T * 5.5;
    vec2 e =
      vec2(u, y) +
      (vec2(vn(vec2(u * 1.6 + roll, y * 2.0 + s * 7.0)), vn(vec2(u * 2.0 + roll, y * 1.6 + 5.0))) - 0.5) * 0.26;
    // One swell, highest at its crest, and hollow in front from its foot to its lip.
    float top = e.x > 0.6 ? 1.0 - pow((e.x - 0.6) / 0.95, 2.0) : exp((e.x - 0.6) * 0.8),
      hollow = (e.y - 0.38) * 1.9;
    h = min((top - e.y) * 0.8, (0.78 + (e.y > 0.38 ? 0.5 : 0.26) * min(hollow * hollow, 1.0) - e.x) * 0.9);
    for (int i = 0; i < 4; i++) {
      float j = float(i),
        t = fract(T * 1.6 + j * 0.27 + s * 3.0);
      h = max(
        h,
        lump(vec2(u, y * H / r), vec2(1.15 + 0.9 * t, (0.8 + 0.5 * t - 1.5 * t * t) * H / r), 0.15 * (1.0 - t) + 0.04) *
          0.3
      );
    }
    h = min(h, (q.y + 2.0 + 2.5 * vn(vec2(q.x * 0.25, s * 8.0))) / 7.0) - 0.9 * smoothstep(-1.3, -2.5, u);
  } else if (k == 4 || k == 8) {
    // a tile of it. Tiles fit together: everything goes by the place along the road, b.y, in halves of a tile. It hangs over the front edge in threads
    s = 0.37;
    float at = q.x / r;
    if (abs(at) > 1.02) return -1.0;
    float w = b.y + at,
      H = mix(b.x, b.w, at * 0.5 + 0.5);
    float top =
        H * 0.9 + min(H, 26.0) * (0.14 * sin(w * 1.1 - T * 5.0) + 0.42 * (vn(vec2(w * 1.25 - T * 2.2, 3.0)) - 0.5)),
      thread = pow(vn(vec2(w * 3.1, 8.0)), 2.0) * (17.0 + 5.0 * sin(T * 2.0 + w * 4.0)) + 2.5;
    if (k == 8) thread = 1.5 + 3.0 * vn(vec2(w * 0.9, 4.0)); // on flat ground it ends in lobes, not in threads
    thread *= smoothstep(0.0, 4.0, H);
    h = min((top - q.y) / 9.0, (q.y + thread) / 5.0);
    if (H < 0.3) h = -1.0;
    h += 0.12 * (vn(vec2(w * 5.0 - T * 3.0, q.y * 0.2)) - 0.5);
    if (h > 0.4 && abs(fract((q.y + 4.0 * vn(vec2(w * 1.6 - T, 5.0))) * 0.075 - T * 0.5) - 0.5) < 0.035) h = 0.3;
  } else if (k == 7) {
    // where a clot has burst. It bursts in a crown, sinks into a low heap and crusts over from its edge. b.x: how much of its time has gone, b.y: how high it can burn him
    float t = b.x,
      wide = r * (0.55 + 0.45 * smoothstep(0.0, 0.14, t)),
      u = q.x / wide,
      H = b.y * (1.0 - 0.62 * t) * (0.7 + 0.5 * vn(vec2(q.x * 0.22 + s * 40.0, 2.0)));
    u += (vn(vec2(q.y * 0.3 + s * 9.0, 1.0)) - 0.5) * 0.3;
    float top = H * (1.0 - pow(abs(u), 2.6)) + 1.2 * sin(q.x * 0.5 + s * 30.0 + T * 3.0) * (1.0 - t),
      foot = 1.0 + 4.0 * sqrt(max(0.0, 1.0 - u * u)) * (0.6 + 0.7 * vn(vec2(q.x * 0.3, s * 20.0)));
    h = min(min((top - q.y) / 7.0, (q.y + foot) / 5.0), (1.0 - abs(u)) * 1.8);
    for (int i = 0; i < 7; i++) {
      float j = float(i) - 3.0,
        v = t * (2.4 + h11(j + s * 20.0));
      vec2 e = vec2(j * r * 0.42 * (0.35 + v), b.y * (0.4 + (3.9 - 0.35 * abs(j)) * v - 4.6 * v * v));
      if (e.y > 0.0) h = join(h, lump(q, e, 3.4 * (1.0 - 0.6 * v) * (0.7 + 0.6 * h11(j * 3.0 + s))) * 0.6, 0.12);
    }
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
  vec4 f = vec4(0);
  if (h >= 0.0) {
    // Its relief, from how the depth changes, and the crust that goes with it wherever it goes.
    float e = px * 1.5;
    vec2 slope = vec2(shape(p - vec2(e, 0), px, T) - h, shape(p - vec2(0, e), px, T) - h) / e,
      w = (p - a.yz) / px;
    float wide = a.w / px,
      cold = 0.55;
    if (k == 0) {
      w = rot(b.x) * w;
      cold = b.z > 0.5 ? 0.0 : 0.8;
    } else if (k == 2) {
      w = rot(atan(b.y - a.z, b.x - a.y)) * w - vec2(T * 130.0, 0);
      cold = 0.3;
    } else if (k == 3) {
      w = vec2(w.x * 0.7 - T * 40.0 * b.y, w.y);
      cold = 0.5;
    } else if (k == 4 || k == 8) {
      w = vec2(b.y * a.w / px + w.x - T * 6.0, w.y);
      wide = 24.0;
      cold = k == 8 ? 0.75 : 0.5;
    } else if (k == 5) w.y -= T * 90.0;
    else if (k == 7) cold = 0.25 + 0.7 * b.x;
    f = blood(h, slope * min(a.w, 14.0), w, b.w, T, cold * smoothstep(3.0, 9.0, wide));
  }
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
    float len = k == 0 ? a.w * 2.2 : k == 2 ? a.w * 1.1 : k == 4 || k == 8 ? 15.0 : k == 3 ? 15.0 : a.w * 0.9 + 6.0;
    if (k == 7) len = 13.0 * (1.0 - 0.6 * b.x);
    len = clamp(len, 4.0, 24.0) * heat;
    vec2 n = (p - a.yz + vec2(k == 4 || k == 8 ? b.y * a.w : 0.0, 0)) / len; // along the road for tiles, so that they fit together
    float t = T * 2.4,
      tongue = vn(vec2(n.x * 3.6 + b.w * 31.0 * float(k != 4 && k != 8), n.y * 1.1 - t)),
      tip = vn(vec2(n.x * 5.0 + 9.0, n.y * 2.2 - t * 1.7));
    float lift = 1.15 * pow(clamp(tongue * 0.8 + tip * 0.45 - 0.18, 0.0, 1.0), 1.6),
      sway = (vn(vec2(n.y * 1.7 - t, b.w * 9.0 + n.x * 0.6)) - 0.5) * (k == 4 || k == 8 ? 0.0 : 0.5);
    if (k == 3) lift *= smoothstep(-2.3, -0.9, (p.x - a.y) * b.y / a.w); // it dies out along the back of the wave
    // How far the flame reaches over the outline here: look down it by as much as it stands up, and half as much for what is thin.
    vec2 d = (up * lift + vec2(sway * lift, 0)) * len;
    float h1 = max(shape(p - d, px, T), shape(p - d * 0.5, px, T) * 0.6);
    if (h1 <= 0.0) discard;
    float q = h1 * (k == 4 || k == 8 || k == 7 ? 9.0 : k == 3 ? b.x / 0.75 : a.w) / len + (bayer(g) - 0.5) * 0.16;
    q = clamp(q, 0.0, 1.0);
    vec3 c = mix(vec3(0.34, 0.03, 0.006), vec3(0.95, 0.2, 0.02), smoothstep(0.08, 0.42, q));
    c = mix(c, vec3(1.3, 0.58, 0.1), smoothstep(0.5, 0.95, q));
    float al = 0.28 + 0.55 * smoothstep(0.05, 0.7, q);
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
