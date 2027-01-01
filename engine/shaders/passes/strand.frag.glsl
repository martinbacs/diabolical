#include "../common/noise.glsl"
// What nobody has looked at is not a thing but a wave: a handful of strings that swing highest where it is most likely to be. The look tightens them until they break into a body.
// Never fire and never the hero's cyan: nothing here can hurt.
in vec2 P;
flat in vec4 a, b, c;
out vec4 o;
uniform vec4 uView, uGaze;
uniform vec2 uRes;
uniform float uT, uGrid;
uniform sampler2D uH0;
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    uv = gl_FragCoord.xy / uRes,
    p = uView.xy + ((floor(uv * g) + 0.5) / g * 2.0 - 1.0) * uView.zw,
    d = p - a.xy;
  float px = 2.0 * uView.w / uGrid,
    s = sin(b.x),
    k = cos(b.x),
    t = uT;
  vec2 q = vec2(d.x * k + d.y * s, d.y * k - d.x * s);
  float u = q.x / a.z,
    focus = b.w,
    look = smoothstep(uGaze.w * 1.5, 0.0, length(p - uGaze.xy)),
    env = b.z < 0.5 ? exp(-4.2 * u * u) * smoothstep(1.0, 0.8, abs(u)) : 1.0,
    high = b.z < 0.5 ? a.w : mix(a.w, c.z, u * 0.5 + 0.5),
    K = 6.2832 / b.y;
  if (abs(u) > 1.0) env = 0.0;
  float sum = 0.0,
    hot = 0.0,
    hue = 0.0;
  for (int i = 0; i < 6; i++) {
    float n = float(i),
      f = K * (1.0 + 0.045 * n),
      slow = t * (5.0 + 0.55 * n),
      ph = f * (b.z < 0.5 ? q.x : q.x + a.z) + c.x - slow + n * 0.42 + c.w + look * 3.5,
      y = high * env * (1.0 - 0.13 * n) * (0.8 + 0.2 * sin(t * 0.8 + n * 1.9 + c.w)),
      v = y * sin(ph),
      m = y * f * cos(ph);
    // The first string is the plainest; the others are its echoes.
    float e = abs(q.y - v) / sqrt(1.0 + m * m),
      w = i == 0 ? px * 1.05 : px * 0.62,
      l = smoothstep(w, w * 0.35, e) * (i == 0 ? 1.0 : 0.5 - 0.05 * n);
    sum += l;
    hot += i == 0 ? l : 0.0;
    hue += l * (0.5 + 0.5 * sin(ph + n * 0.7));
  }
  hue /= max(sum, 0.01);
  float body = b.z < 0.5 ? env * smoothstep(high * 1.05, 0.0, abs(q.y)) * 0.13 : 0.0,
    dots = step(h21(floor(uv * g) + floor(t * 9.0) * 3.1), body);
  vec3 col = mix(vec3(0.16, 0.08, 0.75), vec3(0.62, 0.58, 0.85), smoothstep(0.15, 0.75, hue));
  col = mix(col, vec3(0.8, 0.22, 0.6), smoothstep(0.8, 1.0, hue) * 0.7);
  col = mix(col, vec3(1.0, 0.95, 0.88), clamp(hot * (0.25 + 0.6 * look) + focus * 0.7, 0.0, 1.0));
  vec3 r =
    col *
    (min(sum, 1.4) * (0.75 + 0.9 * focus + 0.5 * look) + dots * 0.4) *
    c.y *
    (b.z < 0.5
      ? 0.35 + 0.65 * smoothstep(0.0, 0.25, env)
      : 1.0) *
    (b.z < 0.5
      ? smoothstep(1.0, 0.6, abs(u))
      : 1.0);
  if (texture(uH0, uv).a > 0.5) r *= 0.25;
  o = vec4(r, 0.0);
}
