#include "../common/lit.glsl"
// The heart is beaten and drinks. All light in its chest runs to it through its vessels, from the walls inwards, until only the flesh itself glows, lit from within, with the skull dark inside it.
// Then it beats once. The beat leaves it as light and blood, out through the vessels and round the ribs of the whole chest, and throws him with it. Later it beats and beats, and is only seen while it does.
// uAt: the heart. uK: how dark, how bright inside, how far the last beat has come (under 0: none), 1 when nothing may move. uM: how hard its vessels run inwards, how strong that beat is, units of the stage per unit there, how much light it gives the room.
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    d = p - uAt;
  float r = length(d),
    Z = max(uM.z, 0.05),
    R = r / Z;
  vec2 n = d / max(r, 1.0);
  Spot s = spot(uv);
  vec3 c = texture(uC, uv).rgb;
  float flesh = step(0.5, s.boss) * step(s.boss, 1.5),
    rope = step(1.5, s.boss),
    I = uK.y;
  // The dark comes in from the walls.
  float far = mix(620.0, 30.0, uK.x),
    shut =
      uK.x <= 0.0
        ? 0.0
        : smoothstep(far - 90.0, far + 40.0, R + 30.0 * (vn(n * 3.0 + R * 0.01) - 0.5)) * min(1.0, uK.x * 4.0);
  float keep = mix(1.0, s.he > 0.5 ? 0.62 : 0.045, max(shut, uK.x * uK.x));
  // Lit through: thin flesh lets most of it out, bone and folds stay dark. Under the skin its own small vessels.
  float thin = pow(1.0 - s.n.z, 1.3),
    folds = smoothstep(0.15, 0.75, s.ao),
    web = pow(1.0 - abs(2.0 * vn(p / Z * 0.09 + 3.0 * vn(p / Z * 0.05)) - 1.0), 5.0);
  vec3 in_ =
    mix(uHot * vec3(1.0, 0.45, 0.4), mix(uHot, PALE, 0.4), clamp(I * exp(-R / 34.0), 0.0, 1.0)) *
    flesh *
    I *
    ((0.05 + thin * folds * 0.9 + 0.75 * web * folds) * mix(0.25, 1.0, s.al.r * 3.0) +
      0.5 * smoothstep(0.45, 0.1, s.ao) * exp(-R / 40.0)) *
    exp(-R / 80.0) *
    1.5;
  // Gulps on their way in.
  float gulp = pow(0.5 + 0.5 * sin(R * 0.055 + uT * 17.0), 9.0),
    round_ = 0.25 + 0.75 * s.n.z;
  vec3 run = uHot * rope * uM.x * round_ * (0.05 + 1.5 * gulp) * (0.35 + 2.0 * s.al.r);
  // The beat on its way out, as light inside the vessels and on every rib it passes. It has no edge of its own: only what it falls on shows it.
  float e = uK.z - R + 46.0 * (vn(p / Z * 0.03) - 0.5),
    front = uK.z < 0.0 ? 0.0 : smoothstep(-60.0, 20.0, e) * exp(-max(e, 0.0) / (60.0 + 0.1 * uK.z)),
    lam = 0.15 + 0.85 * max(0.0, dot(s.n, normalize(vec3(-n, 0.45))));
  vec3 beat =
    mix(uHot, PALE, 0.3 * exp(-max(e, 0.0) / 26.0)) *
    front *
    uM.y *
    (s.al * lam * (0.1 + 0.9 * s.ao) * 15.0 * (1.0 - s.sky) * (1.0 - 0.8 * flesh) +
      rope * round_ * (0.3 + 1.2 * s.al.r)) *
    (s.he > 0.5
      ? 0.25
      : 1.0);
  // What light it gives the room, with him in its way.
  float T = 1.0,
    j = h21(floor(p / 0.7));
  if (s.he < 0.5 && uM.w > 0.01)
    for (int k = 0; k < 18; k++) {
      float q = r * (float(k) + j) / 18.0;
      if (q > r - 3.0) break;
      T *= 1.0 - 0.5 * step(0.5, textureLod(uH0, at(uAt + n * q), 0.0).a);
    }
  vec3 room =
    s.al *
    mix(uHot, PALE, 0.35 * exp(-R / 90.0)) *
    lamp(s, p, vec3(uAt, 60.0 * Z), 260.0 * Z) *
    T *
    uM.w *
    11.0 *
    (1.0 - 0.55 * flesh) *
    (s.he > 0.5
      ? 0.35
      : 1.0);
  vec3 air = uHot * T * (uM.w * 0.07 + I * 0.03) * exp(-R / 95.0) * (0.5 + vn(p * 0.03 + vec2(0.0, uT * 0.4)));
  o = vec4(
    c * mix(keep, max(keep, 0.5), flesh * step(0.5, s.em) * min(1.0, I)) +
      in_ +
      run +
      beat +
      room +
      air * (s.he > 0.5 ? 0.3 : 1.0),
    1.0
  );
}
