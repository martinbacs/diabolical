#include "kit.glsl"
// The lava bat that lives in the giant's arm, seen from the side: head towards +x, back up. Drawn very small, so each piece has a few broad parts: coal-black hide, pale bone, and lava that shows where the hide has split.
// Wings start at the shoulder and run one unit along +x, their skin hangs towards -y.
// 0 body, 1 head, 2 jaw, 3 upper wing, 4 outer wing.
uniform int uPiece;
const float HIDE = SINEW,
  LAVA = FIRE,
  WEB = MEMB;
vec2 body(vec3 p) {
  // all chest and no belly: a keel like a blade, ribs that stand out, a long thorn for a tail
  float d = ell(p - vec3(0.34, 0.04, 0), vec3(0.42, 0.3, 0.27));
  d = smin(d, cone(p, vec3(0.3, -0.06, 0), vec3(-0.5, 0.0, 0), 0.24, 0.1), 0.1);
  d = smin(d, cone(p, vec3(0.6, 0.12, 0), vec3(0.95, 0.2, 0), 0.19, 0.14), 0.08);
  for (int i = 0; i < 3; i++) {
    float x = 0.34 - 0.24 * float(i);
    d = smax(d, -cone(p, vec3(x, 0.1, -0.3), vec3(x - 0.14, -0.3, -0.2), 0.05, 0.04), 0.03);
  }
  vec2 r = vec2(d, HIDE);
  // the crack in its chest
  r = U(r, vec2(cone(p, vec3(0.56, -0.1, -0.22), vec3(0.08, -0.14, -0.2), 0.08, 0.03), LAVA));
  float t = smin(
    cone(p, vec3(-0.45, 0, 0), vec3(-0.95, 0.06, 0), 0.1, 0.06),
    cone(p, vec3(-0.95, 0.06, 0), vec3(-1.5, 0.3, 0), 0.06, 0.012),
    0.05
  );
  r = SU(r, vec2(t, HIDE), 0.05);
  // its feet trail behind, folded like hooks
  float f = smin(
    cone(p, vec3(-0.25, -0.14, -0.1), vec3(-0.66, -0.34, -0.1), 0.09, 0.05),
    cone(p, vec3(-0.66, -0.34, -0.1), vec3(-0.9, -0.16, -0.1), 0.05, 0.012),
    0.03
  );
  return SU(r, vec2(f, BONE), 0.02);
}
vec2 head(vec3 p) {
  // a long skull without eyes, its crest swept back into two blades
  float d = smin(
    ell(p - vec3(0.1, 0.06, 0), vec3(0.34, 0.24, 0.24)),
    cone(p, vec3(0.2, 0.04, 0), vec3(0.66, -0.06, 0), 0.2, 0.11),
    0.08
  );
  d = smin(d, cone(p, vec3(0.0, 0.2, -0.12), vec3(-0.86, 0.56, -0.16), 0.13, 0.012), 0.06);
  d = smin(d, cone(p, vec3(-0.08, 0.06, -0.12), vec3(-0.66, 0.1, -0.2), 0.1, 0.012), 0.05);
  float h = cone(p, vec3(0.66, -0.1, -0.02), vec3(0.76, -0.5, -0.02), 0.06, 0.01);
  h = min(h, cone(p, vec3(0.42, -0.1, -0.1), vec3(0.46, -0.34, -0.1), 0.05, 0.01));
  d = smin(d, h, 0.02);
  vec2 r = vec2(d, BONE);
  // a slit that burns where an eye would be
  return U(r, vec2(cone(p, vec3(0.42, 0.06, -0.18), vec3(0.12, 0.2, -0.24), 0.07, 0.045), LAVA));
}
vec2 jaw(vec3 p) {
  float d = smin(
    cone(p, vec3(0), vec3(0.5, -0.1, 0), 0.11, 0.08),
    cone(p, vec3(0.5, -0.1, 0), vec3(0.86, 0.06, 0), 0.08, 0.012),
    0.04
  );
  vec2 r = vec2(d, BONE);
  return U(r, vec2(ell(p - vec3(0.2, 0.06, 0), vec3(0.3, 0.07, 0.1)), LAVA));
}
// Skin between two fingers, hollowed out at its lower edge. Torn, and the tears glow.
vec2 web(vec3 p, float d, float edge) {
  d = smax(d, abs(p.z) - 0.03, 0.02);
  return vec2(d, edge > -0.1 ? LAVA : WEB);
}
vec2 wing(vec3 p) {
  // from the shoulder to the wrist
  float a = smin(
    cone(p, vec3(0), vec3(0.42, 0.2, 0), 0.1, 0.07),
    cone(p, vec3(0.42, 0.2, 0), vec3(1, 0, 0), 0.07, 0.06),
    0.03
  );
  float top = p.y - (p.x < 0.42 ? p.x * 0.476 : 0.2 - (p.x - 0.42) * 0.345),
    low = length((p.xy - vec2(0.44, -1.12)) * vec2(1.0, 0.9)) - 0.52;
  float e = max(-low, -p.y - 0.95 + 0.3 * p.x);
  float d = max(max(top, e), max(-p.x - 0.1, p.x - 1.02));
  vec2 r = web(p, d, e);
  r = U(r, vec2(a, HIDE));
  return SU(r, vec2(cone(p, vec3(1, 0, 0), vec3(1.16, 0.26, 0), 0.06, 0.01), BONE), 0.02);
}
vec2 tip(vec3 p) {
  // three long fingers from the wrist, and skin between them
  vec2 A = vec2(1.0, -0.1),
    B = vec2(0.66, -0.86),
    C = vec2(-0.04, -0.98);
  float a = smin(
    cone(p, vec3(0), vec3(0.55, 0.1, 0), 0.06, 0.045),
    cone(p, vec3(0.55, 0.1, 0), vec3(A, 0), 0.045, 0.01),
    0.02
  );
  float f = min(cone(p, vec3(0), vec3(B, 0), 0.05, 0.012), cone(p, vec3(0), vec3(C, 0), 0.05, 0.012));
  vec2 q = p.xy;
  float e = max(0.44 - length(q - vec2(1.12, -0.74)), 0.4 - length(q - vec2(0.33, -1.24)));
  // inside the fan
  float out1 = q.y - (q.x < 0.55 ? 0.182 * q.x : 0.1 - (q.x - 0.55) * 0.444),
    out2 = -q.x - 0.04 * -q.y - 0.04,
    far = max(dot(q - B, normalize(vec2(0.76, -0.34))), dot(q - B, normalize(vec2(-0.12, -0.7))));
  float d = max(max(out1, out2), max(e, far));
  vec2 r = web(p, d, max(e, far));
  r = U(r, vec2(f, HIDE));
  return U(r, vec2(a, p.x > 0.72 ? BONE : HIDE));
}
vec2 map(vec3 p) {
  return uPiece == 0
    ? body(p)
    : uPiece == 1
      ? head(p)
      : uPiece == 2
        ? jaw(p)
        : uPiece == 3
          ? wing(p)
          : tip(p);
}
// Calm colours: one tone to a part, darker only where it folds. Cold lava is dark red, and only what is about to be spat is bright.
void skin(vec3 p, vec3 n, float m, float ao, float cav, out vec3 a, out float g, out float e) {
  float d = smoothstep(0.7, 0.2, ao);
  e = 0.0;
  if (m == BONE) {
    a = mix(hex(0x9a8a72), hex(0x38211c), d);
    g = 0.7;
  } else if (m == LAVA) {
    a = hex(0x6a1604);
    e = 0.9;
    g = 0.4;
  } else if (m == WEB) {
    a = mix(hex(0x0c0608), hex(0x040203), d);
    g = 0.06;
  } else {
    a = mix(hex(0x241c22), hex(0x080507), d);
    g = 0.5;
  }
  a *= 1.0 - 0.4 * max(0.0, cav);
}
#include "bake.glsl"
