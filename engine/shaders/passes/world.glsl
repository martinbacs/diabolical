#include "../common/noise.glsl"
#include "../common/living.glsl"
#include "../common/stripped.glsl"
#include "../common/mouths.glsl"
// Places the baked architecture on stage, slowly breathing.
in vec2 uv;
uniform sampler2D uNA, uNB, uNC, uLA, uLB, uLC;
uniform vec4 uView, uNBox, uLBox;
uniform vec2 uCam, uRes;
uniform float uT, uGrid, uInner, uGround, uNScale, uLScale, uBreath;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec2 br(vec2 p, float k) {
  vec2 f = vec2(vn(p * 0.018 + vec2(0, uT * 0.13)), vn(p * 0.018 + vec2(5.0, -uT * 0.11))) - 0.5;
  return p + f * 9.0 * uBreath * k + vec2(sin(p.y * 0.045 + uT * 0.5), cos(p.x * 0.04 - uT * 0.42)) * 0.9 * uBreath * k;
}
void main() {
  vec2 g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    c = (floor(uv * g) + 0.5) / g;
  vec2 Ps = uView.xy + (c * 2.0 - 1.0) * uView.zw,
    Pc = uView.xy + (mix(c, uv, uInner) * 2.0 - 1.0) * uView.zw;
  o0 = vec4(0, 0, -900, 0);
  o1 = vec4(0);
  o2 = vec4(0);
  // ledge, tiled sideways
  {
    vec2 fs = Ps + uCam - vec2(0, uGround),
      fc = br(Pc, 0.25 * smoothstep(uGround - 12.0, uGround - 40.0, Pc.y)) + uCam - vec2(0, uGround);
    float eye = 0.0,
      deep = gape(fs, fc, uLScale, uT, eye);
    vec2 l = fs / uLScale;
    float W = uLBox.z * 2.0;
    vec2 q = (l - uLBox.xy) / uLBox.zw * 0.5 + 0.5;
    q.x = fract(q.x);
    vec2 lc = fc / uLScale;
    vec2 k = (lc - uLBox.xy) / uLBox.zw * 0.5 + 0.5;
    k.x = fract(k.x);
    if (q.y > 0.0 && q.y < 1.0) {
      vec4 a = textureLod(uLA, q, 0.0);
      if (a.a > 0.5) {
        vec4 b = textureLod(uLA, k, 0.0);
        if (b.a < 0.9) {
          b = a;
          k = q;
        }
        o0 = vec4(b.xy / b.a, a.z / a.a + 26.0, 1);
        vec2 l = (k * 2.0 - 1.0) * uLBox.zw,
          t = texel(l, uLScale),
          kt = t / uLBox.zw * 0.5 + 0.5;
        if (textureLod(uLA, kt, 0.0).a < 0.9) kt = k;
        o1 = textureLod(uLB, kt, 0.0);
        o2 = textureLod(uLC, k, 0.0);
        living(t, o0, o1, o2);
        if (deep > 0.0) throat(eye, Ps.y, o0, o1, o2);
        return;
      }
    }
  }
  vec2 q = (br(Ps, 1.0) + uCam * 0.22 - vec2(0, 8.0)) / uNScale;
  vec2 u = vec2(q.x, q.y) / uNBox.zw * 0.5 + vec2(0.5, 0.0);
  float z0 = texture(uNA, u).z;
  u += vec2(uCam.x * 0.0009, 0.0) * (1.0 - clamp(-z0 / 700.0, 0.0, 1.0)) * 0.5;
  vec2 qk = (br(Pc, 1.0) + uCam * 0.22 - vec2(0, 8.0)) / uNScale;
  vec2 k = qk / uNBox.zw * 0.5 + vec2(0.5, 0.0);
  k += vec2(uCam.x * 0.0009, 0.0) * (1.0 - clamp(-z0 / 700.0, 0.0, 1.0)) * 0.5;
  vec4 a = texture(uNA, u);
  // Where he has torn the bones out there is only night.
  if (uTears[0] > 0.0 && a.a > 0.5 && gone(Ps, a.z / a.a, vec3(a.xy / a.a, 0))) {
    o0 = vec4(0, 0, -880, 1);
    return;
  }
  if (a.a > 0.5 && u.y > 0.0 && u.y < 1.0 && u.x > 0.0 && u.x < 1.0) {
    vec4 b = texture(uNA, k);
    if (b.a < 0.95) {
      b = a;
      k = u;
    }
    o0 = vec4(b.xy / b.a, a.z / a.a, 1);
    vec2 l = k * uNBox.zw * 2.0,
      t = texel(l, uNScale),
      kt = t / uNBox.zw * 0.5;
    if (texture(uNA, kt).a < 0.95) kt = k;
    o1 = texture(uNB, kt);
    o2 = texture(uNC, k);
    living(t, o0, o1, o2);
  }
}
