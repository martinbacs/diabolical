#include "../common/noise.glsl"
// Easier on the eyes: fine clutter becomes clean patches, more the further away it is, and strong colour is kept for what can hurt or be hurt.
// Runs on the lit picture before shots, fire and sparks are drawn, so those are never touched. The hero, what is keen and what burns as danger stay as they are.
// uK: x how much clutter is smoothed, y how much of that also near him, z how much colour is held back, w how far the distance steps back.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uW2, uS0, uS2, uH0;
uniform vec4 uK;
uniform vec2 uRes, uGrid;
void main() {
  vec4 c = texture(uC, uv);
  ivec2 I = ivec2(gl_FragCoord.xy);
  o = c;
  if (texelFetch(uH0, I, 0).a > 0.5) return;
  vec4 w = texelFetch(uW0, I, 0),
    w2 = texelFetch(uW2, I, 0),
    s = texelFetch(uS0, I, 0),
    s2 = texelFetch(uS2, I, 0);
  bool body = s.a > 0.5 && !(w.z > 10.0 && w.a > 0.5 && !(s.a > 1.5 && s.z > max(88.0, w.z)));
  float kind = w.a > 0.5 ? w2.z * 8.0 : 0.0;
  float told = body
    ? max(smoothstep(1.0, 1.25, s.a), smoothstep(0.35, 0.7, s2.x))
    : abs(kind - 5.0) < 0.5
      ? smoothstep(0.15, 0.4, w2.x)
      : abs(kind - 7.0) < 0.5
        ? 0.8
        : 0.0;
  if (!body) told = max(told, smoothstep(1.0, 1.25, w.a));
  float deep = body ? 0.5 * smoothstep(0.0, -60.0, s.z) : w.a < 0.5 ? 1.0 : smoothstep(-15.0, -140.0, w.z),
    k = uK.x * mix(uK.y, 1.0, deep) * (1.0 - told);
  // Of four patches around the point, the one with the least going on in it: grit goes, edges stay.
  if (k > 0.01) {
    vec2 at = (floor(uv * uGrid) + 0.5) / uGrid,
      px = 1.0 / uGrid;
    float most = 1e9,
      r = 1.0 + uK.w * deep;
    vec3 best = c.rgb;
    for (int q = 0; q < 4; q++) {
      vec2 d = (vec2(q & 1, q >> 1) * 2.0 - 1.0) * px * r;
      vec3 m = vec3(0);
      float a = 0.0,
        b = 0.0;
      for (int i = 0; i < 16; i++) {
        vec3 t = texture(uC, at + d * vec2(i & 3, i >> 2)).rgb;
        t /= 1.0 + lum(t);
        m += t;
        float l = sqrt(lum(t));
        a += l;
        b += l * l;
      }
      float v = b / 16.0 - a * a / 256.0;
      if (v < most) {
        most = v;
        best = m / 16.0;
      }
    }
    best /= max(0.05, 1.0 - lum(best));
    c.rgb = mix(c.rgb, best, k);
  }
  // The distance steps back: dimmer, and its lightest spots most of all.
  {
    float f = uK.w * deep * (1.0 - told),
      l = lum(c.rgb);
    c.rgb *= mix(1.0, 0.72 / (1.0 + 2.2 * l), f);
  }
  // Neon turns to dried blood. It gets darker, never paler.
  if (uK.z > 0.0) {
    float l = lum(c.rgb),
      hi = max(c.r, max(c.g, c.b)),
      lo = min(c.r, min(c.g, c.b)),
      h = uK.z * (1.0 - told) * (body ? 0.2 : 1.0), /* a creature's hand glows before it strikes */
      loud = smoothstep(0.03, 0.4, hi - lo);
    vec3 q = mix(vec3(l), c.rgb, 0.9);
    q.b = mix(q.b, min(q.b, q.r * 0.22 + l * 0.3), step(c.b, c.r));
    q *= mix(1.0, 0.4, loud) / (1.0 + 0.8 * l);
    c.rgb = mix(c.rgb, q, h);
  }
  o = c;
}
