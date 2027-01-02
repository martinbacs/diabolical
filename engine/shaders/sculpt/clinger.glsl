#include "kit.glsl"
// What lives in the skin of the giant's arm, seen from behind as it climbs: head towards +x, its back towards us. Drawn very small, so each has a few broad parts: dark hide, and pale bone where it bites into the wall.
// Limbs start at the origin and run one unit along +x; their hollow side is -y.
// The reaper: 0 body, 1 thigh, 2 blade, 3 leg. The spine: 4 link, 5 head, 6 tail. The hanged one: 7 body, 8 head, 9 upper arm, 10 lower arm with its hooks.
uniform int uPiece;
const float HIDE = SINEW,
  EMBER = FIRE;
float cut(float d, float e, float k) {
  return smax(d, -e, k);
}
vec2 reaper(vec3 p) {
  // two narrow halves of a shell, parted down the middle
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float d = ell(q - vec3(-0.12, 0.15, 0.05), vec3(0.72, 0.25, 0.3));
  d = smin(d, cone(q, vec3(-0.5, 0.15, 0.05), vec3(-1.12, 0.34, 0.1), 0.15, 0.015), 0.1);
  d = smin(d, ell(q - vec3(0.48, 0.14, 0.05), vec3(0.3, 0.28, 0.24)), 0.1);
  vec2 r = vec2(d, HIDE);
  r = U(r, vec2(ell(p - vec3(-0.1, 0, -0.02), vec3(0.6, 0.075, 0.2)), EMBER));
  // a low wedge of bone for a head
  float h = cone(q, vec3(0.62, 0.07, -0.06), vec3(1.02, 0.03, 0), 0.15, 0.07);
  h = smin(h, cone(q, vec3(0.62, 0.14, -0.06), vec3(0.3, 0.38, -0.12), 0.1, 0.015), 0.06);
  return U(r, vec2(h, BONE));
}
vec2 thigh(vec3 p) {
  float d = smin(
    cone(p, vec3(0), vec3(0.45, 0.05, 0), 0.1, 0.15),
    cone(p, vec3(0.45, 0.05, 0), vec3(1, 0, 0), 0.15, 0.085),
    0.05
  );
  vec2 r = vec2(d, HIDE);
  return SU(r, vec2(cone(p, vec3(0.94, 0.02, -0.04), vec3(1.2, 0.2, -0.05), 0.11, 0.01), BONE), 0.03);
}
vec2 blade(vec3 p) {
  // a scythe: thick at the back, thin along its hollow edge
  float c = length(p.xy - vec2(0.36, -0.62)) - 0.72,
    i = length(p.xy - vec2(0.3, -0.86)) - 0.8;
  float d = smax(c, -i, 0.02);
  d = max(d, -p.x - 0.06);
  d = smax(d, abs(p.z) - 0.1, 0.06);
  vec2 r = vec2(d * 0.8, BONE);
  return SU(r, vec2(cone(p, vec3(-0.02, 0, 0), vec3(0.34, 0.09, 0), 0.11, 0.05), HIDE), 0.03);
}
vec2 leg(vec3 p) {
  float d = smin(
    cone(p, vec3(0), vec3(0.48, 0.16, 0), 0.085, 0.075),
    cone(p, vec3(0.48, 0.16, 0), vec3(0.74, 0.09, 0), 0.08, 0.05),
    0.04
  );
  return SU(vec2(d, HIDE), vec2(cone(p, vec3(0.7, 0.1, 0), vec3(1, -0.06, 0), 0.06, 0.012), BONE), 0.02);
}
vec2 link(vec3 p) {
  // one joint of a back: a knob, and a rib to each side that is a leg
  vec3 q = vec3(p.x, abs(p.y), p.z);
  vec2 r = vec2(ell(q - vec3(0, 0, 0), vec3(0.36, 0.27, 0.26)), HIDE);
  float s = cone(q, vec3(0.2, 0, -0.2), vec3(-0.34, 0, -0.3), 0.14, 0.05);
  r = U(r, vec2(s, BONE));
  float l = smin(
    cone(q, vec3(0, 0.2, 0), vec3(0.16, 0.62, -0.1), 0.1, 0.085),
    cone(q, vec3(0.16, 0.62, -0.1), vec3(-0.12, 1.08, 0), 0.085, 0.012),
    0.04
  );
  return SU(r, vec2(l, q.y > 0.5 ? BONE : HIDE), 0.05);
}
vec2 skull(vec3 p) {
  // long and eyeless, split into two sickles
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float d = ell(q - vec3(0.2, 0.0, 0), vec3(0.58, 0.34, 0.28));
  d = smin(d, cone(q, vec3(0.1, 0.24, 0), vec3(-0.5, 0.52, 0), 0.14, 0.015), 0.08);
  d = cut(d, cone(q, vec3(0.66, 0, -0.2), vec3(0.16, 0, -0.34), 0.11, 0.05), 0.03);
  float j = smin(
    cone(q, vec3(0.5, 0.24, 0), vec3(0.94, 0.46, 0), 0.13, 0.11),
    cone(q, vec3(0.94, 0.46, 0), vec3(1.36, 0.08, 0), 0.11, 0.012),
    0.05
  );
  vec2 r = U(vec2(d, BONE), vec2(j, BONE));
  return U(r, vec2(ell(p - vec3(0.58, 0, 0.0), vec3(0.24, 0.13, 0.12)), EMBER));
}
vec2 tail(vec3 p) {
  vec2 r = vec2(cone(p, vec3(0.3, 0, 0), vec3(-0.5, 0, 0), 0.2, 0.1), HIDE);
  return SU(r, vec2(cone(p, vec3(-0.4, 0, 0), vec3(-1.3, 0, 0), 0.11, 0.01), BONE), 0.05);
}
vec2 hanged(vec3 p) {
  // a starved back: wide at the shoulders, no wider than its own spine at the waist
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float d = ell(q - vec3(0.38, 0.2, 0.06), vec3(0.36, 0.24, 0.24));
  d = smin(d, cone(q, vec3(0.3, 0.08, 0.06), vec3(-0.5, 0.0, 0.06), 0.2, 0.1), 0.1);
  d = smin(d, ell(q - vec3(-0.76, 0.09, 0.06), vec3(0.17, 0.14, 0.16)), 0.06);
  d = smin(d, length(q - vec3(0.56, 0.44, 0.04)) - 0.14, 0.1);
  for (int i = 0; i < 3; i++) {
    float x = 0.28 - 0.25 * float(i);
    d = cut(d, cone(q, vec3(x, 0.1, -0.2), vec3(x - 0.16, 0.5, -0.16), 0.045, 0.04), 0.03);
  }
  vec2 r = vec2(d, HIDE);
  for (int i = 0; i < 5; i++) {
    float x = 0.6 - 0.3 * float(i);
    r = U(r, vec2(cone(p, vec3(x, 0, -0.14), vec3(x - 0.17, 0, -0.34), 0.1, 0.03), BONE));
  }
  return r;
}
vec2 hangedHead(vec3 p) {
  // no face, only a long jaw of bone that has split to the neck and hangs open like a pair of tongs
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float d = ell(q - vec3(0.14, 0, 0), vec3(0.34, 0.25, 0.26));
  float j = smin(
    cone(q, vec3(0.24, 0.14, 0), vec3(0.7, 0.24, 0.02), 0.13, 0.1),
    cone(q, vec3(0.7, 0.24, 0.02), vec3(1.18, 0.05, 0.02), 0.1, 0.015),
    0.06
  );
  vec2 r = vec2(smin(d, j, 0.05), BONE);
  return U(r, vec2(ell(p - vec3(0.5, 0, 0.1), vec3(0.3, 0.1, 0.06)), EMBER));
}
vec2 upper(vec3 p) {
  return vec2(
    smin(
      cone(p, vec3(0), vec3(0.4, 0.03, 0), 0.11, 0.115),
      cone(p, vec3(0.4, 0.03, 0), vec3(1, 0, 0), 0.11, 0.075),
      0.05
    ),
    HIDE
  );
}
vec2 lower(vec3 p) {
  vec2 r = vec2(cone(p, vec3(0), vec3(0.74, 0.02, 0), 0.095, 0.06), HIDE);
  for (int i = 0; i < 3; i++) {
    float f = float(i) - 1.0;
    float h = smin(
      cone(p, vec3(0.7, 0.02, 0), vec3(0.96, 0.2 * f + 0.02, -0.05), 0.06, 0.05),
      cone(p, vec3(0.96, 0.2 * f + 0.02, -0.05), vec3(1.2, 0.17 * f - 0.05, 0), 0.05, 0.01),
      0.03
    );
    r = SU(r, vec2(h, BONE), 0.02);
  }
  return r;
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? reaper(p)
    : uPiece == 1
      ? thigh(p)
      : uPiece == 2
        ? blade(p)
        : uPiece == 3
          ? leg(p)
          : uPiece == 4
            ? link(p)
            : uPiece == 5
              ? skull(p)
              : uPiece == 6
                ? tail(p)
                : uPiece == 7
                  ? hanged(p)
                  : uPiece == 8
                    ? hangedHead(p)
                    : uPiece == 9
                      ? upper(p)
                      : lower(p);
}
// Calm colours: one tone to a part, darker only where it folds.
void skin(vec3 p, vec3 n, float m, float ao, float cav, out vec3 a, out float g, out float e) {
  float d = smoothstep(0.7, 0.2, ao);
  e = 0.0;
  if (m == BONE) {
    a = mix(hex(0x9a8a72), hex(0x38211c), d);
    g = 0.7;
  } else if (m == EMBER) {
    a = vec3(0.2, 0.01, 0.0);
    e = 0.55;
    g = 0.4;
  } else {
    a = mix(hex(0x2b2229), hex(0x080507), d);
    g = 0.85;
  }
  a *= 1.0 - 0.4 * max(0.0, cav);
}
#include "bake.glsl"
