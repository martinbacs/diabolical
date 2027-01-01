// What the Saint has torn out of his hall (game/bosses/Tearing.ts, TEARS: the same numbers in the same order). p: on the stage. z, n: how deep the bones lie there and which way they look.
uniform float uTears[10];
int part(vec2 p, float z, vec3 n) {
  p +=
    15.0 * (vec2(vn(p * 0.09 + 7.0), vn(p * 0.09 + 31.0)) - 0.5) + 7.0 * (vec2(vn(p * 0.31), vn(p * 0.31 + 9.0)) - 0.5); // it never breaks along a line
  float x = abs(p.x);
  int s = p.x > 0.0 ? 1 : 0;
  if (p.y < 52.0 || p.y < 92.0 && n.y > 0.55) return -1; // the floor stays
  if (z > -125.0) return x > 148.0 ? -1 : p.y > 150.0 ? 2 + s : p.y > 94.0 ? s : 4 + s;
  if (p.y > 172.0) return 8 + s;
  return z > -330.0 && x < 92.0 && x > 30.0
    ? 6 + s
    : -1;
}
/**
 * True where the bones are gone. They come off in clumps, from the middle of the piece outwards, and leave splinters.
 */
bool gone(vec2 p, float z, vec3 n) {
  int i = part(p, z, n);
  if (i < 0 || uTears[i] <= 0.0) return false;
  float q = vn(p * 0.07 + 3.0) * 0.6 + 0.4 * vn(p * 0.21);
  return q < uTears[i] * 1.1 - 0.42 * smoothstep(64.0, 50.0, p.y) - 0.3 * smoothstep(0.62, 0.75, vn(p * 0.045 + 40.0));
}
