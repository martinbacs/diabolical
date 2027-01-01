// uRect: place in the sheet. uAt: x, y, depth, scale. uOrigin: left, bottom, mirror, units per texel.
uniform vec4 uView, uRect, uAt, uOrigin;
uniform float uAngle;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1),
    t = mix(vec2(-3), uRect.zw + 3.0, q),
    l = (uOrigin.xy + t * uOrigin.w) * vec2(uOrigin.z, 1) * uAt.w;
  float c = cos(uAngle),
    s = sin(uAngle);
  vec2 p = uAt.xy + mat2(c, s, -s, c) * l;
  gl_Position = vec4((p - uView.xy) / uView.zw, 0, 1);
}
