// Something outside lays itself over the window. Only what is far behind the hall is covered, so pillars and people stand in front of it.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uW0, uS0, uH0;
uniform vec4 uView;
uniform vec2 uWin;
uniform vec3 uK, uEdge;
uniform float uT; // uK: how far it has closed, how far it is turned, how hard it squeezes
#include "../common/noise.glsl"
float bone(vec2 p, vec2 a, vec2 b, float r, float q) {
  vec2 pa = p - a,
    ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1.0), 0.0, 1.0);
  return length(pa - ba * h) - mix(r, q, h);
}
void main() {
  vec4 c = texture(uC, uv);
  vec4 W = texture(uW0, uv);
  float front = max(texture(uS0, uv).a, texture(uH0, uv).a),
    far = smoothstep(-120.0, -190.0, W.z);
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  p = floor(p / 0.6) * 0.6 - uWin;
  float cr = cos(uK.y),
    sr = sin(uK.y);
  p = mat2(cr, -sr, sr, cr) * p;
  float D = 1e3,
    g = uK.z * 2.0;
  for (int i = 0; i < 5; i++) {
    float f = float(i),
      late = clamp(uK.x * 1.7 - (i < 4 ? f * 0.17 : 0.7), 0.0, 1.0),
      up = late * late * (3.0 - 2.0 * late),
      w = sin(uT * 0.9 + f * 1.7) * 1.2;
    vec2 A, B, C, E;
    if (i < 4) {
      float Y = 62.0 - f * 34.0;
      A = vec2(118.0, Y - 6.0);
      B = vec2(mix(125.0, 24.0 - 4.0 * f - g, up), Y + 11.0 + w);
      C = vec2(mix(118.0, -46.0 + 7.0 * abs(f - 1.0) - g, up), Y - 4.0 + w);
      E = C + vec2(-31.0, -27.0);
    } else {
      A = vec2(-125.0, -92.0);
      B = vec2(mix(-130.0, -66.0 + g, up), -62.0);
      C = vec2(mix(-125.0, -30.0 + g, up), -28.0 + w);
      E = C + vec2(30.0, 30.0);
    }
    float d = min(bone(p, A, B, 14.5, 15.0), min(bone(p, B, C, 14.5, 12.0), bone(p, C, E, 11.0, 0.4)));
    d = min(d, min(length(p - B) - 18.0, length(p - C) - 12.8));
    D = min(D, d);
  }
  float skin = fbm(p * vec2(0.05, 0.13)),
    cover = smoothstep(0.8, -0.8, D),
    rim = exp(min(0.0, D) / 2.4) * (0.4 + 0.8 * skin) * (1.0 - 0.7 * uK.x);
  vec3 dark = c.rgb * (0.05 + 0.05 * skin) + uEdge * rim * 0.16;
  float near = exp(-max(D, 0.0) * 0.06) * uK.x * 0.5; // and its shadow lies round it
  o = vec4(mix(c.rgb, mix(c.rgb * (1.0 - near), dark, cover), far * (1.0 - front)), c.a);
}
