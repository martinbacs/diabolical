// Puts an inked creature into the picture, every cell whole. uNear>0: once more over the hero, but only what is nearer than he is, and over him only every other cell, so that it never hides him.
uniform sampler2D uC, uI;
uniform vec2 uRes, uAway;
uniform vec4 uZ;
uniform vec3 uHim;
uniform float uNear;
out vec4 o;
void main() {
  vec2 s = vec2(textureSize(uC, 0)),
    uv = gl_FragCoord.xy / uRes;
  ivec2 p = ivec2(uv * s);
  vec4 c = texelFetch(uC, p, 0);
  float d = c.a - 1.5;
  gl_FragDepth = d > 0.0 ? clamp(0.5 + 0.5 * (uZ.x + uZ.y * d) / (uZ.z + uZ.w * d), 0.0, 1.0) : 0.0;
  if (c.a <= 0.0) {
    if (uNear > 0.0 || max(c.r, max(c.g, c.b)) < 0.002) discard;
    o = vec4(c.rgb, 0.0);
    return;
  }
  if (uNear > 0.0) {
    vec2 h = (uv * 2.0 - 1.0 - uHim.xy) * uHim.z / uAway;
    if (c.a > uNear || length(h * vec2(1.25, 0.8)) < 17.0 && texelFetch(uI, p, 0).b < 0.5 && ((p.x + p.y) & 1) == 1)
      discard;
  }
  o = vec4(c.rgb, 1.0);
}
