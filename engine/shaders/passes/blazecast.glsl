#include "../common/noise.glsl"
// What burns in a place lights the place: a hot hand, the fires, and the heart between the ribs. This works out how much light of up to four fires gets where,
// as coarse as the drawn pixels are, so that a shadow has the same hard edge as everything else. blaze.glsl lays it on the surfaces.
// On the wall a shadow falls flat across the picture: bones, arms and the hero throw it outwards from the fire. On the creature itself its own height decides.
// uBig: 1 where the creature is a part of the place, as in act 2's heart: then it stands in the world's own picture, marked by a little over 1, and throws its shadow on the walls behind.
// uAt: where, how far in front, how far it reaches. uHue: its light, and how wide it is itself. uThin: 1 where bones stop only a part of it.
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform sampler2D uW0, uS0, uS2, uH0, uGlow;
uniform vec4 uView, uAt[4], uHue[4], uAirBox;
uniform vec2 uHero;
uniform float uThin[4], uT, uBig;
vec2 at(vec2 p) {
  return (p - uView.xy) / uView.zw * 0.5 + 0.5;
}
void main() {
  o0 = o1 = vec4(0);
  vec4 s = textureLod(uS0, uv, 0.0);
  float he = step(0.5, textureLod(uH0, uv, 0.0).a),
    be = step(0.5, s.a) * (1.0 - he);
  if (be * (s.a - 1.0) > 0.9) return;
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  vec4 A = he > 0.5 ? textureLod(uH0, uv, 0.0) : be > 0.5 ? s : textureLod(uW0, uv, 0.0);
  float big = uBig * (1.0 - he) * (1.0 - be) * step(1.004, A.a);
  if (big * A.a > 1.5) return;
  vec3 n = vec3(A.xy, 0.0);
  n.z = sqrt(max(0.05, 1.0 - min(0.95, dot(n.xy, n.xy))));
  // The wall is far away. It is lit as if it were near, or no light would ever reach it.
  float z = he > 0.5 ? 24.0 : be + big > 0.5 ? A.z : max(A.z * 0.25, -85.0),
    j = h21(gl_FragCoord.xy),
    smoke = 0.3;
  if (uAirBox.z > 0.0) {
    vec2 q = (p - uAirBox.xy) / uAirBox.zw * 0.5 + 0.5;
    smoke = textureLod(uGlow, vec2(0.5 + 0.5 * clamp(q.x, 0.002, 0.998), q.y), 0.0).x;
  }
  float dust = 0.35 + 0.5 * vn(p * 0.03 + vec2(uT * 0.1, -uT * 0.25)) + 0.9 * min(smoke, 1.0);
  vec3 lit = vec3(0),
    air = vec3(0);
  for (int i = 0; i < 4; i++) {
    vec3 L = uHue[i].rgb;
    vec2 d = p - uAt[i].xy;
    float r = length(d),
      R = uAt[i].w,
      end = max(0.0, 1.0 - r / R),
      skip = uHue[i].w;
    /* Where hardly any of it gets, nobody misses it. */
    if (dot(L, vec3(1)) * end < 0.03) continue;
    end *= min(1.0, end * 2.0);
    d /= max(r, 1.0);
    float T = 1.0,
      N = clamp(ceil(r / 9.0), 6.0, 24.0);
    /* He is only looked for where he can stand in the way. */
    vec2 w = uHero - uAt[i].xy;
    bool him = he < 0.5 && length(w - d * clamp(dot(w, d), 0.0, r)) < 30.0;
    for (int k = 0; k < 24; k++) {
      float f = pow((float(k) + j) / N, 1.35),
        q = r * f;
      if (q > r - 2.0) break;
      vec2 u = at(uAt[i].xy + d * q);
      if (min(min(u.x, u.y), min(1.0 - u.x, 1.0 - u.y)) < 0.0) continue;
      vec4 h = textureLod(uS0, u, 0.0);
      if (uBig > 0.5 && be + big + he < 0.5)
        T *= 1.0 - 0.5 * step(1.004, textureLod(uW0, u, 0.0).a) * smoothstep(skip * 0.7, skip, q);
      if (be > 0.5) {
        if (h.a > 0.5) {
          float ray = mix(uAt[i].z, z + 2.0, f);
          T *=
            1.0 -
            0.5 *
              smoothstep(2.0, 7.0, h.z - ray) *
              smoothstep(skip * 0.5, skip, q) *
              (1.0 - smoothstep(50.0, 80.0, h.z - ray));
        }
      } else if (h.a > 0.5) {
        vec4 e = textureLod(uS2, u, 0.0);
        T *=
          1.0 -
          mix(0.62, 0.3, uThin[i]) * smoothstep(0.18, 0.5, e.y) * step(e.x, 0.25) * smoothstep(skip * 0.6, skip, q);
      }
      if (him) T *= 1.0 - 0.75 * step(0.5, textureLod(uH0, u, 0.0).a) * smoothstep(4.0, 10.0, q);
      if (T < 0.02) break;
    }
    vec3 to = uAt[i].xyz - vec3(p, z);
    float dd = length(to);
    to /= dd;
    // Close round what burns the wall stays dark, so that it stands out.
    float lam =
        be + big > 0.5
          ? max(0.0, dot(n, to))
          : max(0.0, 0.15 + 0.95 * dot(n, normalize(vec3(to.xy, to.z * 0.6)))),
      bare = smoothstep(skip * mix(0.9, 0.5, be), skip * mix(3.4, 1.7, be), r) * (1.0 - 0.15 * be) + 0.15 * be;
    // In steps, like every other light here.
    lam = mix(lam, floor(lam * 5.0 + 0.5) / 5.0, 0.5);
    lit += L * lam * T * end * bare / (1.0 + dd * dd * 5.0 / (R * R));
    air += L * T * end * end * bare * dust;
  }
  // However much burns, it never gets brighter than what burns.
  o0 = vec4(lit / (1.0 + 1.3 * lum(lit)), 1.0);
  o1 = vec4(air, 1.0);
}
