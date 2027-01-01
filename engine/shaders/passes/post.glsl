#include "../common/noise.glsl"
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uB, uP;
uniform vec2 uRes;
uniform float uWhite;
uniform float uT, uGlow, uCA, uGrain, uVig, uDist, uDSpeed, uDNoise, uPOn, uCrt;
uniform vec3 uTint;
void main() {
  vec2 u = uv,
    q = uv - 0.5;
  if (uDist > 0.0) {
    vec2 a = vec2(uRes.x / uRes.y, 1.0);
    vec2 f =
      vec2(fbm(uv * a * 3.0 + vec2(uT * uDSpeed * 0.13, 0)), fbm(uv * a * 3.0 + vec2(4.0, uT * uDSpeed * 0.11))) - 0.47;
    f =
      f * uDNoise * 2.0 +
      vec2(sin(uv.y * 9.0 + uT * uDSpeed * 0.9), cos(uv.x * 8.0 - uT * uDSpeed * 0.7)) * 0.12 * (1.0 - uDNoise);
    float pulse = 0.6 + 0.4 * sin(uT * uDSpeed * 0.8);
    u += f * 0.13 * uDist * pulse;
    u += q * dot(q, q) * uDist * 0.35 * sin(uT * uDSpeed * 0.4 + dot(q, q) * 9.0);
  }
  vec2 ca = q * (0.35 + dot(q, q) * 3.0) * uCA * 0.022;
  vec3 c;
  c.r = texture(uC, u - ca).r;
  c.g = texture(uC, u).g;
  c.b = texture(uC, u + ca).b;
  vec4 p = texture(uP, u);
  vec3 pc = pow(max(p.rgb, 0.0), vec3(1.0 / 2.2)) * uPOn;
  c = c * (1.0 - p.a * uPOn) + min(pc, 1.2) * (p.a > 0.0 ? 1.0 : 1.0);
  vec3 b = vec3(texture(uB, u - ca * 2.0).r, texture(uB, u).g, texture(uB, u + ca * 2.0).b);
  b = 1.0 - exp(-b * uGlow * 0.55);
  b = pow(b, vec3(0.75));
  c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(b, 1.0) * 0.9);
  float v = dot(q * vec2(1.05, 0.95), q * vec2(1.05, 0.95)) * 2.0;
  c = mix(c, c * uTint, smoothstep(0.2, 1.1, v) * uVig);
  c += (h21(gl_FragCoord.xy + fract(uT) * 311.0) - 0.5) * uGrain * 0.16;
  c += (h21(gl_FragCoord.yx + 7.0) - 0.5) / 255.0;
  if (uCrt > 0.0) {
    float l = 0.5 + 0.5 * cos(uv.y * uRes.y * 2.0944);
    vec3 m = 0.75 + 0.25 * cos(gl_FragCoord.x * 2.0944 + vec3(0, 2.09, 4.19));
    c = mix(c, c * (0.62 + 0.5 * l) * m * 1.25, uCrt);
  }
  o = vec4(c, 1);
  o.rgb = mix(o.rgb, vec3(0.93, 0.985, 1.0), uWhite);
}
