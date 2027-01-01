// Second half: puts what sweep.glsl met into the picture, with its material and the direction it faces. Runs for room, creature and hero
// before anything is lit, so what stood behind something is really there, and the light falls on the new view.
in vec2 uv;
uniform sampler2D uA, uB, uC, uMet;
uniform vec4 uFrom, uView, uOrbit;
uniform vec3 uPivot;
uniform vec2 uRes, uGrid;
uniform float uInner, uRelief2;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
vec2 src(vec2 p, float q) {
  return (p - uOrbit.xy * q - uFrom.xy) / uFrom.zw * 0.5 + 0.5;
}
void main() {
  o0 = vec4(0, 0, -900, 0);
  o1 = o2 = vec4(0);
  vec2 cell = floor(uv * uGrid);
  vec4 m = texelFetch(uMet, ivec2(cell), 0);
  if (m.y > 0.5) {
    vec2 c = (cell + 0.5) / uGrid,
      p = uView.xy + (c * 2.0 - 1.0) * uView.zw - uPivot.xy,
      d = (uv - c) * 2.0 * uView.zw * uInner;
    float cr = cos(uOrbit.w),
      sr = sin(uOrbit.w);
    mat2 M = mat2(cr, -sr, sr, cr);
    p = M * p + uPivot.xy;
    d = M * d;
    float q = m.x;
    ivec2 s = ivec2(clamp(src(p, q), 0.0, 0.999) * uRes),
      t = ivec2(clamp(src(p + d, q), 0.0, 0.999) * uRes);
    vec4 b = texelFetch(uA, s, 0),
      e = texelFetch(uA, t, 0);
    if (e.a < 0.9 || abs(e.z - b.z) > 12.0) {
      e = b;
      t = s;
    }
    if (e.a > 0.5) {
      e.xy = e.xy * M;
      o0 = vec4(e.xy / e.a, b.z / max(b.a, 0.5), 1);
      o1 = texelFetch(uB, t, 0);
      o2 = texelFetch(uC, t, 0);
      // the sides of things were never carved, so they lie in shadow
      float side = exp(-max(0.0, b.z * uRelief2 - uPivot.z - uOrbit.z * q / (1.0 + q) - 3.0) / 22.0);
      o1.rgb *= 0.25 + 0.75 * side;
      o2.y *= side;
    }
  }
}
