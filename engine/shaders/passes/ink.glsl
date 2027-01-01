// The second half of drawing a 3D creature in the hero's hand (engine/renderer/Ink.ts). It comes in with one point per cell of his grid; here it gets what a drawn figure has:
// no lone cells, a few clear tones instead of a smooth run, and parts that stand clear of each other. uC: colour, and how far away (0: nothing there). uI.g: leave this alone, it burns.
uniform sampler2D uC, uI;
uniform vec4 uInk;
/* how many tones, how strictly, how dark it gets behind a nearer part, how far its edges follow the light */
uniform float uRamps;
/* 0..1: each material keeps to a few colours of its own, as in a drawn figure */
out vec4 o;
// Four steps of one material, from its shadow to where the light lies on it.
vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float v) {
  return v < 0.25
    ? a
    : v < 0.5
      ? b
      : v < 0.75
        ? c
        : d;
}
/* v: how bright it is round here, so that no lone cell falls out of its step. */
vec3 plain(vec3 c, float v, float m) {
  if (m > 1.5 && m < 2.5)
    return ramp(vec3(0.15, 0.11, 0.13), vec3(0.34, 0.28, 0.3), vec3(0.56, 0.5, 0.49), vec3(0.82, 0.76, 0.71), v * 1.12);
  if (m != 5.0 && c.r > 1.45 * c.g && c.r > 1.45 * c.b && v > 0.2)
    return c.g < c.r * 0.33 && c.r < 0.6
      ? vec3(0.34, 0.05, 0.07)
      : ramp(vec3(0.16, 0.06, 0.07), vec3(0.34, 0.12, 0.13), vec3(0.52, 0.19, 0.19), vec3(0.68, 0.31, 0.29), v * 1.3);
  return ramp(
    vec3(0.04, 0.035, 0.05),
    vec3(0.13, 0.11, 0.135),
    vec3(0.26, 0.225, 0.26),
    vec3(0.45, 0.41, 0.45),
    v * 1.9
  );
}
vec3 eye(vec3 c) {
  return sqrt(min(c, vec3(1.0)));
}
vec4 at(ivec2 p) {
  return texelFetch(uC, clamp(p, ivec2(0), textureSize(uC, 0) - 1), 0);
}
float far(vec4 a, vec4 b) {
  vec3 d = eye(a.rgb) - eye(b.rgb);
  return dot(d, d) + (a.a > 0.0 && b.a > 0.0 ? 0.0 : 0.5);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = at(p);
  o = a;
  if (a.a <= 0.0) return;
  float keep = texelFetch(uI, p, 0).g;
  vec4 n[9];
  for (int i = 0; i < 9; i++) n[i] = at(p + ivec2(i % 3 - 1, i / 3 - 1));
  // A cell that fits none of those around it takes the colour of the one that fits them best.
  if (keep < 0.5) {
    float mine = 0.0,
      best = 1e9;
    int w = 4;
    for (int i = 0; i < 9; i++) mine += far(a, n[i]);
    for (int i = 0; i < 9; i++)
      if (i != 4 && n[i].a > 0.0) {
        float s = 0.0;
        for (int j = 0; j < 9; j++) s += far(n[i], n[j]);
        if (s < best) {
          best = s;
          w = i;
        }
      }
    if (mine > best * 1.5 + 0.012) o.rgb = n[w].rgb;
    vec3 c = eye(o.rgb);
    float v = max(c.r, max(c.g, c.b)),
      t = pow(max(floor(pow(v, 0.6) * uInk.x + 0.5), 0.5) / uInk.x, 1.667);
    /* more steps in the dark, where most of it is */
    c *= mix(1.0, t / max(v, 0.001), uInk.y);
    if (uRamps > 0.0) {
      float sum = 0.0,
        k = 0.0;
      for (int i = 0; i < 9; i++) {
        vec3 e = eye(n[i].rgb);
        float q = max(e.r, max(e.g, e.b)),
          w = step(0.001, n[i].a) * step(abs(q - v), 0.16);
        sum += q * w;
        k += w;
      }
      c = mix(c, plain(c, k > 0.0 ? sum / k : v, floor(texelFetch(uI, p, 0).r * 8.0 + 0.5)), uRamps);
    }
    o.rgb = c * c;
  }
  // No line is drawn round it. Where it meets what lies behind, the side towards the light catches its own colour's light and the side away from it sinks into the dark; where one part stands in front of another, what is behind darkens.
  if (keep < 0.5) {
    float up = (n[7].a <= 0.0 ? 1.0 : 0.0) + (n[3].a <= 0.0 ? 1.0 : 0.0),
      low = (n[1].a <= 0.0 ? 1.0 : 0.0) + (n[5].a <= 0.0 ? 1.0 : 0.0),
      part = 0.0;
    for (int i = 1; i < 9; i += 2) if (n[i].a > 0.0 && n[i].a < a.a - 9.0) part = 1.0;
    o.rgb *= 1.0 - uInk.z * part;
    if (low > up) o.rgb *= 1.0 - 0.6 * uInk.w;
    else if (up > low) o.rgb *= 1.0 + 0.8 * uInk.w;
  }
}
