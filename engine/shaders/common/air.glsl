// The air of one hall: a grid that lies still on the stage while the picture moves over it. uAirBox: its middle and half its size, in stage units.
// Under LIVING (comp.glsl) the smoke lies in the same texture, to the right of the light: Direct3D allows a shader 16 textures, and that one has 15.
// uGlow holds the light that arrives at each spot, from four sides in four tiles. uAir: x smoke, y heat, z what is left of his cold light.
#ifdef LIVING
#define PART 0.5
#else
#define PART 1.0
#endif
uniform sampler2D uGlow;
uniform vec4 uAirBox;
vec2 inAir(vec2 p) {
  return (p - uAirBox.xy) / uAirBox.zw * 0.5 + 0.5;
}
/**
 * Where side k looks: up right, up left, down left, down right.
 */
vec2 side(int k) {
  return vec2(k == 0 || k == 3 ? 1.0 : -1.0, k < 2 ? 1.0 : -1.0) * 0.7071;
}
vec3 beam(vec2 q, int k) {
  vec2 t = 0.5 / (vec2(textureSize(uGlow, 0)) * vec2(PART, 1.0));
  return textureLod(
    uGlow,
    (vec2(k == 1 || k == 3 ? 0.5 : 0.0, k > 1 ? 0.5 : 0.0) + clamp(q * 0.5, t, 0.5 - t)) * vec2(PART, 1.0),
    0.0
  ).rgb;
}
/**
 * All light that reaches a spot, whatever it stands on.
 */
vec3 around(vec2 q) {
  return (beam(q, 0) + beam(q, 1) + beam(q, 2) + beam(q, 3)) * 0.25;
}
/**
 * What a surface that faces n gets of it.
 */
vec3 upon(vec3 n, vec2 q) {
  vec3 s = vec3(0);
  for (int k = 0; k < 4; k++) s += beam(q, k) * (0.3 * n.z + 1.1 * max(0.0, dot(n.xy, side(k))));
  return s * 0.5;
}
