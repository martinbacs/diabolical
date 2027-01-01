#include "../common/air.glsl"
// What shines and what stands in the way, spot by spot: rgb the light it sends out times how dense it is, a how dense it is.
// Light that arrived a moment ago is sent on again by smoke, bone and floor: that is how it gets round corners.
in vec2 uv;
out vec4 o;
uniform sampler2D uS0, uS1, uS2, uH0, uH2, uFlare, uAir;
uniform vec4 uView;
uniform vec3 uFire;
uniform float uGround, uBeat;
uniform vec4 uLP[8], uLC[8]; // the lamps of the picture, see shadow.glsl: what has haze round it shines here too
void main() {
  vec2 p = uAirBox.xy + (uv * 2.0 - 1.0) * uAirBox.zw,
    q = (p - uView.xy) / uView.zw * 0.5 + 0.5;
  vec3 was = min(around(uv), vec3(4.0)),
    L = vec3(0);
  float k = 0.0;
  float smoke = textureLod(uAir, uv, 0.0).x * 0.0055;
  L += was * 0.85 * smoke;
  k += smoke;
  if (p.y < uGround - 5.0) {
    k += 0.3;
    L += was * vec3(0.3, 0.27, 0.27) * 0.3;
  }
  if (min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)) > 0.0) {
    vec4 s = textureLod(uS0, q, 0.0);
    if (s.a > 0.5) {
      vec4 m = textureLod(uS2, q, 0.0);
      vec3 al = textureLod(uS1, q, 0.0).rgb;
      al *= al;
      float e = smoothstep(0.25, 0.8, m.x),
        d = mix(0.045, 0.22, e);
      L +=
        d *
        (was * al * 0.8 +
          e * mix(uFire, vec3(1.0, 0.42, 0.12), step(0.99, m.w) * step(1.01, s.w)) * (1.5 + 1.6 * uBeat));
      k += d;
    }
    vec4 h = textureLod(uH0, q, 0.0);
    if (h.a > 0.5) {
      float e = smoothstep(0.2, 0.7, textureLod(uH2, q, 0.0).x);
      L += 0.3 * (was * 0.12 + e * vec3(0.09, 0.8, 1.0) * 2.4);
      k += 0.3;
    }
  }
  for (int i = 0; i < 8; i++) {
    if (uLC[i].w <= 0.1) continue;
    vec2 d = p - uLP[i].xy;
    float r = 4.0 + uLP[i].w * 0.035,
      e = exp(-dot(d, d) / (r * r));
    L += uLC[i].rgb * e * 0.055;
    k += e * 0.01;
  }
  vec4 f = textureLod(uFlare, uv, 0.0);
  L += f.rgb * 0.3;
  k += f.a * 0.16;
  o = vec4(L, k);
}
