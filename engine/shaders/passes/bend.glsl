// A great blow runs through the picture like a ring through water. Works on the light itself, before glow and pixels,
// so what is bent glows and is drawn in pixels like everything else. Weak around the hero, so he can still be steered.
in vec2 uv;
out vec4 o;
uniform sampler2D uC;
uniform vec4 uView, uWave[4];
uniform vec2 uHero;
uniform int uWaves;
void main() {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw,
    push = vec2(0);
  float crest = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uWaves) break;
    vec4 w = uWave[i];
    vec2 d = p - w.xy;
    float r = length(d),
      s = r - w.z,
      W = 9.0 + 0.05 * w.z,
      e = s > 0.0 ? exp(-s * s / (W * W)) : exp(s / (W * 3.2));
    float a = s / W * 2.3;
    push += d / max(r, 1.0) * cos(a) * e * w.w;
    crest += -sin(a) * e * w.w;
  }
  vec2 h = p - uHero;
  float calm = 1.0 - 0.8 * exp(-dot(h, h) / 1500.0);
  push *= calm;
  crest *= calm;
  vec2 k = push / uView.zw * 0.5;
  vec4 c = texture(uC, uv - k);
  c.r = texture(uC, uv - k * 0.93).r;
  c.b = texture(uC, uv - k * 1.07).b;
  c.rgb *= max(0.35, 1.0 + crest * 0.06);
  o = c;
}
