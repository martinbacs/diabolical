#include "../common/noise.glsl"
// Pieces of what was hit, in its own pixels. b0: where it came off and how fast. b1: when, how large in drawn pixels, 1 if it may be stone, -1 if all of it breaks, its own number 0..1.
// uMode 0: each one takes its colour from the last picture, at the spot where it came off, and keeps it in a row of its own. 1: it flies, falls and lies.
layout(location = 0) in vec4 b0;
layout(location = 1) in vec4 b1;
uniform sampler2D uPic, uFoe, uRow;
uniform vec4 uView;
uniform vec2 uGrid;
uniform float uT, uGround, uFrom, uPx;
uniform int uMode;
out vec4 vC;
void main() {
  vec2 p = b0.xy;
  if (uMode == 0) {
    vec2 u = (p - vec2(uFrom, 0.0) - uView.xy) / uView.zw * 0.5 + 0.5;
    float own = step(0.5, textureLod(uFoe, u, 0.0).a),
      in_ = step(0.0, min(min(u.x, u.y), min(1.0 - u.x, 1.0 - u.y)));
    vec3 c = textureLod(uPic, u, 0.0).rgb;
    /* Where his shot shone on it, it is still flesh. */
    if (b1.z == 0.0 && c.b > c.r * 1.15) c = mix(c, (lum(c) + 0.05) * vec3(1.4, 0.66, 0.48), 0.7);
    vC = vec4(c, max(own, b1.z) * in_);
    gl_Position = vec4((float(gl_VertexID) + 0.5) / 1024.0 * 2.0 - 1.0, 0.0, 0.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }
  float t = uT - b1.x,
    life = 0.9 + 1.1 * b1.w;
  vec4 c = texelFetch(uRow, ivec2(gl_VertexID, 0), 0);
  if (t < 0.0 || t > life || c.a < 0.5) {
    gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
    gl_PointSize = 1.0;
    vC = vec4(0);
    return;
  }
  // A whole creature stands a blink longer, already in pieces. Then it goes.
  float life2 = t;
  if (b1.z < 0.0) t = max(0.0, t - 0.07);
  // It falls until it lies on the floor, and slides a little there.
  float floor_ = uGround - 4.0 * b1.w,
    fall = p.y + b0.w * t - 190.0 * t * t;
  p.x += -uFrom + b0.z * (1.0 - exp(-t * 1.7)) / 1.7;
  p.y = max(fall, min(b0.y, floor_));
  vec2 cell = uView.zw * 2.0 / uGrid,
    s = vec2(b1.y * (life2 > life - 0.25 ? 0.5 : 1.0));
  p = (floor(p / cell) + 0.5) * cell;
  // Its own colour, hot from the blow for a blink. Lying there it goes dark like the floor.
  vec3 k = c.rgb / (1.0 + 1.2 * lum(c.rgb));
  k = k * (1.1 + 1.5 * exp(-life2 * 16.0)) + 0.015;
  vC = vec4(k * mix(1.0, 0.4, smoothstep(0.35, 1.0, life2 / life)), 1.0);
  gl_Position = vec4((p - uView.xy) / uView.zw, 0.0, 1.0);
  gl_PointSize = max(1.0, s.x * uPx);
}
