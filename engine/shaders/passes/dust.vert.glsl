#include "../common/noise.glsl"
// Embers, ash and spores. b0/b1 carry bursts from the game (b1.w: 1 cold ones, where the hero's own shots land, 2 the giant's blood, 3 dust); without them particles are computed from their number.
layout(location = 0) in vec4 b0;
layout(location = 1) in vec4 b1;
uniform vec4 uView;
uniform float uT, uSize, uLines, uFrom;
uniform int uMode;
uniform vec3 uCols[4];
uniform vec2 uCam;
uniform vec3 uBlood;
uniform float uAsh, uSparks;
uniform vec3 uAshCol;
out vec4 vC;
void main() {
  float i = float(gl_VertexID);
  vec2 p;
  float s, a;
  vec3 c;
  if (uMode == 0) {
    vec4 h = vec4(h11(i + 1.0), h11(i * 1.31 + 7.0), h11(i * 2.17 + 3.0), h11(i * 3.7 + 11.0));
    vec2 W = uView.zw * 2.0 + vec2(40, 30);
    float dz = 0.35 + h.z * 1.2;
    bool ash = h.w < 0.45;
    p = h.xy * W + (ash ? vec2(-3.0, -4.0) : vec2(2.5, 9.0)) * uT * dz;
    p +=
      vec2(sin(uT * 0.6 * dz + i) + 0.6 * sin(uT * 1.7 * dz + i * 2.0), cos(uT * 0.5 * dz + i * 2.0)) *
      vec2(8.0, 4.0) *
      dz;
    p -= uCam * dz * 0.7;
    p = mod(p, W) - W * 0.5 + uView.xy;
    s = mix(0.5, 1.5, h.w * h.w) * dz;
    a = ash ? 0.25 : max(0.0, 0.45 + 0.55 * sin(uT * (2.0 + h.w * 3.0) + i));
    c = uCols[int(h.w * 3.999)] * (ash ? 0.35 : 1.3);
    c = mix(c, uAshCol * (0.3 + lum(c)), uAsh);
  } else {
    float t = uT - b1.x;
    p = b0.xy - vec2(uFrom, 0) + b0.zw * (1.0 - exp(-t * 2.6)) / 2.6 - vec2(0, 30.0 * t * t);
    s = b1.y * (1.0 - t / 1.4);
    a = t >= 0.0 && t < 1.4 && h11(i * 1.7 + 5.0) <= uSparks ? 1.0 : 0.0;
    c =
      b1.w > 2.5
        ? vec3(0.3, 0.29, 0.31) * (0.25 + 0.5 * fract(b1.y * 7.0))
        : b1.w > 1.5
          ? uBlood * (0.12 + 1.9 * step(0.5, fract(b1.y * 7.0)))
          : b1.w > 0.5
            ? mix(vec3(0.08, 0.6, 0.85), vec3(0.55, 0.95, 1.0), fract(b1.y * 7.0)) * 0.7
            : uCols[int(b1.z)] * 1.4;
  }
  vC = vec4(c * a, a);
  gl_Position = vec4((p - uView.xy) / uView.zw, 0, 1);
  gl_PointSize = max(1.0, s * uSize * uLines / (uView.w * 2.0) * 2.0);
  if (a <= 0.0) {
    gl_Position = vec4(9, 9, 9, 1);
    gl_PointSize = 1.0;
  }
}
