#include "../common/noise.glsl"
#include "../common/living.glsl"
#include "../common/mouths.glsl"
// A place that scrolls: two sideways-repeating sculptures at different speeds, behind a ledge that can have gaps.
in vec2 uv;
uniform sampler2D uFA, uFB, uFC, uMA, uMB, uMC, uLA, uLB, uLC;
uniform vec4 uView, uFBox, uMBox, uLBox;
uniform vec2 uRes, uSeg[8];
uniform float uX, uT, uGrid, uInner, uGround, uBreath;
uniform int uSegs;
// What stirs in the two places behind the road, see game/zone/haunt.ts: x, y, radius, how much. The first three are heads far away that turn, the others faces in the columns that open their mouths.
uniform vec4 uStir[6];
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec2 br(vec2 p, float k) {
  vec2 f = vec2(vn(p * 0.018 + vec2(0, uT * 0.13)), vn(p * 0.018 + vec2(5.0, -uT * 0.11))) - 0.5;
  return p + f * 9.0 * uBreath * k + vec2(sin(p.y * 0.045 + uT * 0.5), cos(p.x * 0.04 - uT * 0.42)) * 0.9 * uBreath * k;
}
// s: the pixel cell, c: the finer point inside it, both in stage units and already scrolled.
bool layer(sampler2D A, sampler2D B, sampler2D C, vec4 box, vec2 s, vec2 c, float scale, float z) {
  vec2 q = (s / scale - box.xy) / box.zw * 0.5 + 0.5,
    k = (c / scale - box.xy) / box.zw * 0.5 + 0.5;
  if (q.y <= 0.0 || q.y >= 1.0) return false;
  q.x = fract(q.x);
  k.x = fract(k.x);
  vec4 a = textureLod(A, q, 0.0);
  if (a.a < 0.5) return false;
  vec4 b = textureLod(A, k, 0.0);
  if (b.a < 0.9) {
    b = a;
    k = q;
  }
  o0 = vec4(b.xy / b.a, a.z / a.a + z, 1);
  vec2 l = (k * 2.0 - 1.0) * box.zw,
    t = texel(l, scale),
    kt = t / box.zw * 0.5 + 0.5;
  if (textureLod(A, kt, 0.0).a < 0.9) kt = k;
  o1 = textureLod(B, kt, 0.0);
  o2 = textureLod(C, k, 0.0);
  living(t, o0, o1, o2);
  return true;
}
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    c = (floor(uv * g) + 0.5) / g,
    S = uView.xy + (c * 2.0 - 1.0) * uView.zw,
    P = uView.xy + (mix(c, uv, uInner) * 2.0 - 1.0) * uView.zw;
  float px = uView.w * 2.0 / uGrid;
  o0 = vec4(0, 0, -900, 0);
  o1 = vec4(0);
  o2 = vec4(0);
  float edge = -1.0,
    side = 0.0,
    rag =
      vn(vec2(S.y * 0.16, 7.0)) * 7.0 + vn(vec2(S.y * 0.6, 2.0)) * 2.0 - 3.0 * smoothstep(uGround - 14.0, uGround, S.y);
  for (int i = 0; i < uSegs; i++) {
    float a = S.x - uSeg[i].x,
      b = uSeg[i].y - S.x,
      d = min(a, b) - rag;
    if (d > edge) {
      edge = d;
      side = a < b ? -1.0 : 1.0;
    }
  }
  vec2 o = vec2(floor(uX / px + 0.5) * px, -uGround);
  vec2 fs = S + o,
    fc = br(P, 0.25 * smoothstep(uGround - 12.0, uGround - 40.0, P.y)) + o;
  float eye = 0.0,
    deep = edge > 0.0 ? gape(fs, fc, 34.0, uT, eye) : 0.0;
  if (edge > 0.0 && layer(uLA, uLB, uLC, uLBox, fs, fc, 34.0, 26.0)) {
    if (deep > 0.0) throat(eye, S.y, o0, o1, o2);
    float k = smoothstep(7.0, 0.0, edge);
    o0.xy = mix(o0.xy, vec2(side * 0.9, o0.y * 0.4), k);
    o2.y *= 1.0 - 0.45 * k;
    return;
  }
  // Beyond an edge there is only the dark.
  o = vec2(floor(uX * 0.52 / px + 0.5) * px, -26.0);
  vec2 a = br(S, 0.7) + o,
    b = br(P, 0.7) + o,
    d;
  for (int i = 3; i < 6; i++) {
    // a silent scream: the mouth grows, and the rest of the face gives way to it
    d = (a - uStir[i].xy) / uStir[i].z;
    float k = max(0.0, 1.0 - dot(d, d)) * uStir[i].w;
    a -= (a - uStir[i].xy) * 0.62 * k;
    b -= (b - uStir[i].xy) * 0.62 * k;
  }
  if (layer(uMA, uMB, uMC, uMBox, a, b, 40.0, -95.0)) return;
  o = vec2(floor(uX * 0.19 / px + 0.5) * px, -50.0);
  a = br(S, 1.0) + o;
  b = br(P, 1.0) + o;
  float turn = 0.0;
  for (int i = 0; i < 3; i++) {
    // a head turns as if it were round: its middle moves, its edge stays
    d = (a - uStir[i].xy) / uStir[i].z;
    float k = max(0.0, 1.0 - dot(d, d));
    k *= k * uStir[i].w;
    vec2 m = vec2(0.36, 0.1 * abs(uStir[i].w)) * uStir[i].z * k;
    a -= m;
    b -= m;
    turn += k;
  }
  if (layer(uFA, uFB, uFC, uFBox, a, b, 29.0, -300.0)) {
    o0.x += turn * 0.35;
    return;
  }
  if (S.y < 40.0) {
    o0 = vec4(0, 0.2, -60.0, 1);
    o1 = vec4(0.03, 0.02, 0.04, 0.1);
    o2 = vec4(0, 0.1, 0, 0.5);
  }
}
