// First half of seeing a flat scene from the side: for every pixel of the world, how far along its line of sight something is met.
// Every carving knows how deep each of its points lies, so the picture is a landscape of heights that a ray can be walked across.
// Drawn at the world's own coarse resolution, because the walk is what costs. orbit.glsl then fetches the surfaces.
out vec4 o;
uniform sampler2D uA;
uniform vec4 uFrom, uView, uOrbit;
/* uOrbit: sideways, up, how far away the camera stands, roll */
uniform vec3 uPivot, uDeep;
/* nearest, farthest, thickness */
uniform vec2 uGrid;
uniform float uRelief2;
vec2 src(vec2 p, float q) {
  return (p - uOrbit.xy * q - uFrom.xy) / uFrom.zw * 0.5 + 0.5;
}
void main() {
  vec2 p = uView.xy + (gl_FragCoord.xy / uGrid * 2.0 - 1.0) * uView.zw - uPivot.xy;
  float cr = cos(uOrbit.w),
    sr = sin(uOrbit.w);
  p = mat2(cr, -sr, sr, cr) * p + uPivot.xy;
  float D = uOrbit.z,
    qa = uDeep.x / (D - uDeep.x),
    qb = uDeep.y / (D - uDeep.y),
    last = qa,
    met = 0.0,
    at = 0.0;
  for (int i = 0; i <= 72; i++) {
    float q = mix(qa, qb, float(i) / 72.0),
      z = D * q / (1.0 + q);
    vec2 u = src(p, q);
    vec4 a = textureLod(uA, u, 0.0);
    float h = a.z * uRelief2 - uPivot.z;
    if (a.a > 0.9 && h >= z && h - z < uDeep.z && u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) {
      met = 1.0;
      at = q;
      break;
    }
    last = q;
  }
  if (met > 0.0)
    for (int k = 0; k < 5; k++) {
      float m = (at + last) * 0.5,
        zm = D * m / (1.0 + m);
      vec4 b = textureLod(uA, src(p, m), 0.0);
      if (b.a > 0.9 && b.z * uRelief2 - uPivot.z >= zm) at = m;
      else last = m;
    }
  o = vec4(at, met, 0.0, 1.0);
}
