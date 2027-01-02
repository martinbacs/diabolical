// Something lies under the cloth. Where its face is hollow the points slide off to the rim of the hollow and sink a little, and that is all there is to see: nothing is drawn, nothing shines.
uniform vec4 uMask; /* where its nose is, half its height, how much it has pressed itself up against the cloth */
// a: a hollow's middle and how wide and high it is. Its edge is torn by a slow noise.
void hollow(vec2 q, vec4 a, float turn, inout vec2 to, inout float deep) {
  vec2 d = q - a.xy,
    e = vec2(d.x * cos(turn) + d.y * sin(turn), d.y * cos(turn) - d.x * sin(turn)) / a.zw;
  float r = length(e) * (1.0 + 0.3 * (vn(q * 5.0 + a.xy * 9.0 + uT * 0.12) - 0.5)) + 0.001;
  if (r > 1.45) return;
  // Inside, everything goes to the rim; just outside it crowds together a little.
  float want = r < 1.0 ? mix(r, 1.06, 0.9) : 1.06 + (r - 1.0) * 0.87;
  to += d * (want / r - 1.0);
  deep = max(deep, 1.0 - smoothstep(0.5, 1.3, r));
}
// Returns how far the point slides. mine: how much of this ground belongs to the face.
vec2 sunken(vec2 home, out float deep, out float mine) {
  deep = mine = 0.0;
  if (uMask.w <= 0.0) return vec2(0.0);
  vec2 q = (home - uMask.xy) / uMask.z * vec2(1.0, 0.72), /* seen from a slant */
    to = vec2(0.0);
  mine = uMask.w * smoothstep(1.55, 0.95, length(q * vec2(1.2, 1.0)));
  if (mine <= 0.0) return to;
  vec2 m = vec2(abs(q.x), q.y);
  // Two sockets that hang outwards under a heavy brow, a nose that is gone, and a mouth far too long.
  vec2 t = vec2(0.0);
  hollow(m, vec4(0.32, -0.22, 0.24, 0.13), 0.38, t, deep);
  // Above the brow two long notches run up and out, where something grows out of the bone.
  hollow(m, vec4(0.5 + 0.35 * (m.y + 0.9) * (m.y + 0.9), -0.86, 0.065, 0.34), 0.42, t, deep);
  hollow(m, vec4(0.07, 0.1, 0.07, 0.13), -0.3, t, deep);
  to = vec2(t.x * (q.x < 0.0 ? -1.0 : 1.0), t.y);
  float jaw = 0.5 + 0.5 * uMask.w;
  hollow(q, vec4(0.03 * sin(uT * 0.5), 0.34 + 0.25 * jaw, 0.2, 0.34 * jaw), 0.08, to, deep);
  deep *= mine;
  return to * mine * uMask.z / vec2(1.0, 0.72);
}
