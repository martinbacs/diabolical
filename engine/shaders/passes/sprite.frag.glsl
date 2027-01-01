// Shape comes from the sprite grid; the surface inside each pixel keeps some of the finer detail in the sheet.
uniform sampler2D uS;
uniform vec4 uView, uRect, uAt, uOrigin;
uniform vec2 uRes;
uniform float uGrid, uInner, uWide, uGlow, uAngle;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec2 texelAt(vec2 uv) {
  vec2 p = uView.xy + (uv * 2.0 - 1.0) * uView.zw - uAt.xy;
  if (uAngle != 0.0) {
    float c = cos(uAngle),
      s = sin(uAngle);
    p = mat2(c, -s, s, c) * p;
  }
  p = p / uAt.w * vec2(uOrigin.z, 1);
  return floor((p - uOrigin.xy) / uOrigin.w);
}
bool inside(vec2 t) {
  return all(greaterThanEqual(t, vec2(0))) && all(lessThan(t, uRect.zw));
}
vec4 at(vec2 t, float k) {
  return texelFetch(uS, ivec2(uRect.xy + t + vec2(k * uWide, 0)), 0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes,
    g = vec2(uGrid * uRes.x / uRes.y, uGrid),
    c = (floor(uv * g) + 0.5) / g,
    s = texelAt(c);
  if (!inside(s)) discard;
  vec4 a = at(s, 0.0);
  if (a.b < 0.002) discard;
  vec2 k = texelAt(mix(c, uv, uInner));
  if (!inside(k)) k = s;
  vec4 b = at(k, 0.0);
  if (b.b < 0.002) {
    k = s;
    b = a;
  }
  vec3 col = at(k, 1.0).rgb,
    m = at(k, 2.0).rgb;
  float z = uAt.z + (a.b * 255.0 / 8.0 - 16.0) * uAt.w;
  gl_FragDepth = clamp(0.5 - z / 1200.0, 0.0, 1.0);
  vec2 n = (b.rg * 2.0 - 1.0) * vec2(uOrigin.z, 1);
  if (uAngle != 0.0) {
    float c0 = cos(uAngle),
      s0 = sin(uAngle);
    n = mat2(c0, s0, -s0, c0) * n;
  }
  o0 = vec4(n, z, 1);
  o1 = vec4(col, m.r);
  o2 = vec4(clamp(m.g * uGlow, 0.0, 1.0), m.b, 0.0, 0.0);
}
