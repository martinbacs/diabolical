// The picture itself, broken into slabs of stone. Until they come loose they lie exactly where the picture was. Made by engine/renderer/shards.ts.
// aP: a corner, from the middle of its slab, z 0 at the front and -1 at the back; how far from the slab's edge. aC: that middle, a seed, its size. aN: which way the face looks, and 0 front, 1 side, 2 back.
layout(location = 0) in vec4 aP;
layout(location = 1) in vec4 aC;
layout(location = 2) in vec4 aN;
// uK: how far the cracks have come, how far the slabs heave, seconds since it burst (0: not yet), how thick they are. uHole: where it breaks first. uCam: moved by, gone in by, rolled by.
uniform vec4 uK, uCam;
uniform vec2 uHole, uHalf;
out vec2 vAt;
out vec3 vN, vP;
out vec4 vI;
float h(float n) {
  return fract(sin(n * 91.7 + 3.1) * 4375.5);
}
vec3 turn(vec3 v, vec3 a, float g) {
  float c = cos(g);
  return v * c + cross(a, v) * sin(g) + a * dot(a, v) * (1.0 - c);
}
void main() {
  float s = aC.z,
    d0 = length(aC.xy);
  vec2 dir = aC.xy / max(d0, 1.0);
  float c = clamp((uK.x - d0 * (0.8 + 0.4 * h(s))) / 26.0, 0.0, 1.0),
    u = max(0.0, uK.z - d0 * 0.0016);
  if (uK.z > 0.0) c = 1.0;
  vec3 l = vec3(aP.xy * (1.0 - c * (0.012 + 0.03 * h(s + 0.3))), aP.z * uK.w * (0.6 + 0.9 * h(s + 0.5))),
    a = normalize(vec3(-dir.y, dir.x, h(s + 0.7) - 0.5) + 1e-4);
  float g = c * uK.y * 0.16 * (h(s + 0.9) - 0.5) + u * (1.1 + 3.6 * h(s + 0.2)) * (h(s + 0.4) > 0.3 ? 1.0 : -1.0);
  l = turn(l, a, g);
  vec3 p = vec3(aC.xy + uHole, 0) + l;
  p.z += c * uK.y * (h(s + 0.6) - 0.62) * 26.0;
  p.xy += dir * u * (110.0 + 230.0 * h(s + 0.1));
  p.z += u * (150.0 + 430.0 * h(s + 0.8));
  p.y -= 70.0 * u * u;
  vec2 q = p.xy - vec2(0, 108) - uCam.xy;
  float cr = cos(uCam.w),
    sr = sin(uCam.w);
  q = mat2(cr, sr, -sr, cr) * q;
  float w = 420.0 - p.z - uCam.z;
  gl_Position = vec4(q * 420.0 / uHalf, w * 1.02 - 24.0, w);
  vAt = aC.xy + uHole + aP.xy;
  vN = turn(aN.xyz, a, g);
  vP = p;
  vI = vec4(aP.w, aN.w, c, u);
}
