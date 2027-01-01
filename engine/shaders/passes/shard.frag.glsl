// A slab of the broken picture. Its front still carries what was painted by light on it; its sides are raw stone, lit by what is behind the wall.
in vec2 vAt;
in vec3 vN, vP;
in vec4 vI;
out vec4 o;
uniform sampler2D uPic;
uniform vec2 uHole, uHalf;
uniform vec3 uGlow;
uniform float uPower;
#include "../common/noise.glsl"
void main() {
  vec2 at = (vAt - vec2(0, 108)) / uHalf * 0.5 + 0.5;
  vec3 n = normalize(vN),
    L = normalize(vec3(uHole, -90.0) - vP);
  float loose = clamp(vI.w * 3.0, 0.0, 1.0),
    c = vI.z,
    lit = max(dot(n, L), 0.0);
  vec2 q = floor(vAt / 0.6) * 0.6;
  float grit = fbm(q * 0.09 + vI.y * 7.0);
  if (vI.y < 0.5) {
    vec2 k = clamp(at, 0.002, 0.998);
    vec3 pic = texture(uPic, k).rgb;
    float off = clamp(max(abs(at.x - 0.5), abs(at.y - 0.5)) * 2.0 - 1.0, 0.0, 1.0);
    pic = mix(pic, vec3(0.012, 0.014, 0.016) * (1.0 + grit), smoothstep(0.0, 0.05, off));
    float vein = smoothstep(0.36, 0.72, vn(vAt * 0.045 + 3.0)),
      rim = exp(-vI.x * (1.7 - 0.9 * vein)) * c * (0.12 + 1.1 * vein * vein);
    pic *= mix(1.0, 0.5 + 0.5 * abs(n.z), loose);
    o = vec4(pic + uGlow * uPower * (rim * (0.3 + 0.6 * grit) + lit * loose * 0.07 * (0.3 + grit)), 1);
  } else
    o = vec4(
      (vec3(0.016, 0.017, 0.02) + uGlow * uPower * (vI.y < 1.5 ? 0.05 + 0.42 * lit : 0.03 + 0.2 * lit)) *
        (0.35 + 1.2 * grit),
      1
    );
}
