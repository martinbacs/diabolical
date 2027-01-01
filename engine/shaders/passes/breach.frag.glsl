// A stone of the wall. Its front carries what the hall looked like there; once it is loose it turns dark against the light behind, which only catches its edges. Alpha: 1 is the wall, 0.9 a stone that flies.
in vec2 vAt;
in vec3 vN, vP;
in vec4 vI;
out vec4 o;
uniform sampler2D uPic, uH0;
uniform vec2 uHole, uHalf;
uniform vec3 uGlow;
uniform float uHim;
#include "../common/noise.glsl"
void main() {
  vec2 at = (vAt - vec2(0, 108)) / uHalf * 0.5 + 0.5;
  vec3 n = normalize(vN),
    L = normalize(vec3(uHole, -420.0) - vP);
  float loose = smoothstep(0.0, 0.5, vI.w),
    lit = max(dot(n, L), 0.0),
    grit = fbm(floor(vAt / 0.6) * 0.054 + vI.y * 7.0);
  vec3 stone = vec3(0.0065, 0.0045, 0.006) * (0.4 + 1.2 * grit);
  if (vI.y < 0.5) {
    vec3 c = texture(uPic, clamp(at, 0.002, 0.998)).rgb;
    /* He is not painted on the wall. */
    c = mix(c, stone, uHim * step(0.5, texture(uH0, at).a));
    float off = clamp(max(abs(at.x - 0.5), abs(at.y - 0.5)) * 2.0 - 1.0, 0.0, 1.0),
      to = max(0.0, dot(normalize(uHole - vP.xy + 1e-3), normalize(n.xy + 1e-3)));
    c = mix(c, stone, smoothstep(0.0, 0.05, off));
    c = mix(c, c * 0.12 + stone * 0.6, loose);
    /* the light comes round the edge that faces it */
    c += uGlow * exp(-vI.x * 1.5) * smoothstep(0.0, 0.25, vI.w) * (0.05 + 0.9 * to) * (0.3 + grit);
    o = vec4(c, mix(1.0, 0.9, smoothstep(0.0, 0.12, vI.w)));
  } else o = vec4(stone + uGlow * (0.01 + 0.24 * lit * lit) * (0.1 + 1.3 * grit) * vI.z, 0.9);
  /* far out it is only dust in the light */
  o.rgb = mix(o.rgb, uGlow * vec3(0.07, 0.02, 0.02), 0.6 * smoothstep(150.0, 1500.0, -vP.z));
}
