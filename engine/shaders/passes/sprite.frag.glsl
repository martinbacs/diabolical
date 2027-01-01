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
    fine = mix(c, uv, uInner);
  // One cell of the picture covers several texels of the sheet. All of them together make the cell, so that small forms get a clean tone instead of whichever speck lies in the middle.
  float deep = 0.0,
    seen = 0.0,
    wide = 1.0 + step(1.4, 2.0 * uView.w / uGrid / (uAt.w * uOrigin.w));
  for (int i = 0; i < 9; i++) {
    vec2 t = texelAt(c + (vec2(i % 3, i / 3) - 1.0) / 3.0 / g);
    float d = inside(t) ? at(t, 0.0).b : 0.0;
    seen += step(0.002, d);
    deep = max(deep, d);
  }
  if (seen < 4.0) discard;
  vec4 b = vec4(0);
  vec3 col = vec3(0),
    m = vec3(0);
  float sum = 0.0,
    lit = 0.0;
  for (int i = 0; i < 9; i++) {
    vec2 t = texelAt(mix(c, fine, step(wide, 1.5)) + (vec2(i % 3, i / 3) - 1.0) / 3.0 / g);
    if (!inside(t)) continue;
    vec4 q = at(t, 0.0);
    if (q.b < 0.002 || q.b < deep - 0.09) continue;
    vec3 e = at(t, 2.0).rgb,
      v = at(t, 1.0).rgb;
    float w = i == 4 ? 2.0 : 1.0;
    b += q * w;
    col += v * v * w;
    m += e * w;
    lit += step(0.25, e.g) * w;
    sum += w;
  }
  if (sum < 0.5) discard;
  b /= sum;
  col = sqrt(col / sum);
  m /= sum;
  m.g *= step(0.42, lit / sum) * sum / max(lit, 1.0); // a light is on in a cell or it is off
  float z = uAt.z + (deep * 255.0 / 8.0 - 16.0) * uAt.w;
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
