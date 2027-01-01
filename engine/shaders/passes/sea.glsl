// A sea of waves up to the horizon, drawn as single lines, each hiding what lies behind it. Where its waves add up it stands in towers; where they cancel it lies flat.
// uSwells: where, how high, how broad, how far along it is to being decided (0..1). uShore: from, to, how much of the sea is there, the time of its last breath (0 none).
uniform sampler2D uW0, uH0;
uniform vec4 uView, uSwells[5], uShore, uGaze;
uniform vec3 uEye, uRight, uUp, uBack;
uniform vec2 uRes;
uniform float uT, uGrid, uLens, uFar, uUnit;
out vec4 o;
float height(float x, float z) {
  float back = clamp(-z * 0.0022, 0.0, 1.6),
    h =
      (0.7 + 7.0 * back) *
      (sin(x * 0.052 + uT * 1.1 + z * 0.021) +
        0.7 * sin(x * 0.031 - uT * 0.8 - z * 0.034) +
        0.4 * sin(x * 0.113 + uT * 1.9 + z * 0.05)) *
      uShore.z;
  for (int i = 0; i < 5; i++) {
    vec4 s = uSwells[i];
    if (s.y < 0.3) continue;
    float d = x - s.x,
      r = sqrt(d * d + z * z * 0.35),
      e = exp(-r * r / (s.z * s.z));
    h += s.y * e * (0.74 + 0.26 * cos(r * 0.34 - uT * 7.0)) + s.y * 0.1 * exp(-r * 0.011) * cos(r * 0.17 - uT * 6.0);
  }
  return h - 3.0;
}
void main() {
  vec2 g = vec2(floor(uGrid * uRes.x / uRes.y), uGrid),
    uv = (floor(gl_FragCoord.xy / uRes * g) + 0.5) / g,
    P = uView.xy + (uv * 2.0 - 1.0) * uView.zw;
  float px = 2.0 * uView.w / uGrid,
    k = uLens / 108.0;
  vec3 dir = -uBack + uRight * P.x * k + uUp * (P.y - 108.0) * k;
  float solid = texture(uW0, uv).z,
    hero = texture(uH0, uv).a;
  vec4 c = vec4(0);
  for (int i = 0; i < 34; i++) {
    float f = float(i),
      z = i < 5 ? 72.0 - f * 18.0 : -14.0 * pow(1.135, f - 5.0) * (f - 4.0) * 0.62,
      t = (z - uEye.z) / dir.z;
    if (t < 4.0) continue;
    vec3 w = uEye + dir * t;
    float deep = (uFar - t) * uUnit,
      at = deep < 0.0 ? -170.0 * log(1.0 - deep / 170.0) : min(deep, 95.0);
    if (solid > at + 1.5) break;
    if (hero > 0.5 && z <= 0.0) break;
    float room = 60.0 + max(0.0, -z) * 1.1,
      edge =
        smoothstep(uShore.x - room * step(z, -20.0), uShore.x + 30.0, w.x) *
        smoothstep(uShore.y + room * step(z, -20.0), uShore.y - 30.0, w.x);
    if (edge < 0.02) continue;
    float unit = px * t * k,
      h = height(w.x, z),
      h2 = height(w.x + unit, z),
      slope = (h2 - h) / unit,
      d = (w.y - h) / unit / sqrt(1.0 + slope * slope * 0.8);
    if (d < 0.75) {
      float line = smoothstep(0.9, 0.25, abs(d)),
        tall = clamp((h + 3.0) / 62.0, 0.0, 1.0),
        hot = 0.0,
        look = 0.0;
      for (int j = 0; j < 5; j++) {
        vec4 s = uSwells[j];
        float n = exp(-(w.x - s.x) * (w.x - s.x) / (s.z * s.z * 1.6)) * exp(-z * z / 9000.0);
        hot = max(hot, s.w * n);
      }
      look = smoothstep(uGaze.w, 0.0, length(vec3(w.x, w.y, z * 0.5) - vec3(uGaze.xy, 0.0)));
      float far = exp(z * 0.0021);
      vec3 v = mix(vec3(0.12, 0.07, 0.42), vec3(0.5, 0.45, 0.85), far * (0.35 + 0.65 * tall));
      v = mix(v, vec3(0.75, 0.25, 0.6), 0.45 * tall * (0.5 + 0.5 * sin(w.x * 0.05 + f)));
      v = mix(v, vec3(1.0, 0.96, 0.9), clamp(tall * tall * 0.7 + hot + look * 0.6, 0.0, 1.0));
      vec3 water = vec3(0.007, 0.005, 0.02) + v * 0.036 * exp(min(0.0, d) * 0.09) * (0.4 + tall + look);
      float a = hero > 0.5 ? line * 0.8 : 1.0;
      c = vec4(mix(water, v * (0.28 + 0.5 * far + 1.1 * tall + hot + 0.6 * look), line) * edge * a, edge * a);
      break;
    }
  }
  o = c;
}
