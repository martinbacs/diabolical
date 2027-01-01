#include "../common/noise.glsl"
// Shows one buffer on its own, for the laboratory.
in vec2 uv;
out vec4 o;
uniform sampler2D uW, uS, uH, uSA, uHA, uWA, uL, uRaw, uG;
uniform int uMode;
void main() {
  vec4 a = texture(uW, uv);
  float A = texture(uWA, uv).a;
  if (texture(uSA, uv).a > 0.5) {
    a = texture(uS, uv);
    A = 1.0;
  }
  if (texture(uHA, uv).a > 0.5) {
    a = texture(uH, uv);
    A = 1.0;
  }
  vec3 c = vec3(0);
  if (uMode == 1) c = a.rgb * A;
  else if (uMode == 2) c = vec3(a.xy, sqrt(max(0.0, 1.0 - dot(a.xy, a.xy)))) * 0.5 * A + 0.5 * A;
  else if (uMode == 3) c = vec3(exp(min(0.0, a.z - 60.0) * 0.0035)) * A;
  else if (uMode == 4) c = vec3(a.y) * A;
  else if (uMode == 5) c = vec3(a.a) * A;
  else if (uMode == 6) c = vec3(a.x) * vec3(1.0, 0.45, 0.2) * A;
  else if (uMode == 7) {
    vec4 l = texture(uL, uv);
    c = pow(l.rgb + l.a * 0.35, vec3(1.0 / 2.2));
  } else if (uMode == 8) c = pow(clamp(texture(uRaw, uv).rgb, 0.0, 1.0), vec3(1.0 / 2.2));
  else c = pow(1.0 - exp(-texture(uG, uv).rgb), vec3(1.0 / 2.2));
  o = vec4(c, 1);
}
